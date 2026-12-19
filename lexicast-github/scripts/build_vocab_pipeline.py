#!/usr/bin/env python3
"""
LexiCast Top-60 Vocabulary Pipeline (Citizen Kane Standard)
===========================================================
Strictly reproduces the `01 Citizen Kane` flashcard standard across all 60 BBC
*In Our Time* episodes in `public/data/episodes.json`:

  1. Downloads each episode's verified BBC HTTPS MP3 from `episodes.json`
  2. Transcribes with `faster-whisper` to get exact second-level sentence timestamps
  3. Calls Gemini API (gemini-2.5-flash) to extract 40-55 C1/C2/GRE/academic
     vocabulary items with verbatim `prev` + `target` sentences, exact `time`/`ts`,
     `pos`, and idiomatic Chinese `meaning`
  4. Writes back into `public/data/episodes.json` after EVERY episode (safe resume!)

Usage (Windows / macOS / Google Colab T4 GPU):
  pip install faster-whisper google-genai requests
  export GEMINI_API_KEY="your_api_key_here"
  python scripts/build_vocab_pipeline.py --limit 10   # test first 10 (Listeners' Top 10)
  python scripts/build_vocab_pipeline.py              # process all remaining episodes
"""

import argparse
import json
import os
import re
import tempfile
from pathlib import Path
from typing import Any, Dict, List

import requests
from faster_whisper import WhisperModel
from google import genai

ROOT = Path(__file__).resolve().parent.parent
EPISODES_JSON = ROOT / "public" / "data" / "episodes.json"
UA = "Mozilla/5.0 (compatible; LexiCast-Pipeline/1.0)"

PROMPT_TEMPLATE = """You are curating high-level English vocabulary flashcards for LexiCast (BBC Radio 4 *In Our Time* podcast), strictly following the `01 Citizen Kane` benchmark.

Given the timestamped transcript sentences below (format: `[idx | seconds | mm:ss] sentence`), select **35 to 55** high-value C1/C2/GRE/IELTS/academic English words or idioms that appear verbatim in the transcript.

STRICT RULES:
1. Every `word` MUST appear verbatim (or exact lemma/inflected form) inside `target`.
2. `time` (integer seconds) and `ts` ("MM:SS") MUST match the exact sentence timestamp from the transcript.
3. `target` MUST be the exact verbatim sentence from the transcript; `prev` MUST be the exact preceding sentence for context.
4. `pos` uses concise abbreviations: `n.`, `v.`, `adj.`, `adv.`, `phr.`.
5. `meaning` MUST be concise, idiomatic Chinese tailored to the exact context (e.g. "备受赞誉的、广受好评的").
6. Avoid basic A1-B2 words and proper nouns unless academically indispensable; spread selections evenly across the full episode timeline.

Return ONLY a valid JSON array of objects with keys:
`[{"id": 1, "time": 20, "ts": "00:20", "word": "acclaimed", "pos": "adj.", "meaning": "备受赞誉的、广受好评的", "speaker": "Melvyn Bragg / Guest", "prev": "...", "target": "..."}]`

Episode Title: {title}
Transcript:
{transcript}
"""


def fmt_ts(sec: float) -> str:
    s = max(0, int(round(sec)))
    return f"{s // 60:02d}:{s % 60:02d}"


def download_audio(url: str, dest: Path) -> None:
    resp = requests.get(url, headers={"User-Agent": UA}, stream=True, timeout=60)
    resp.raise_for_status()
    with dest.open("wb") as f:
        for chunk in resp.iter_content(chunk_size=1024 * 256):
            if chunk:
                f.write(chunk)


def transcribe_sentences(model: WhisperModel, audio_path: Path) -> List[Dict[str, Any]]:
    segments, _ = model.transcribe(
        str(audio_path),
        language="en",
        vad_filter=True,
        beam_size=3,
    )
    rows = []
    for idx, seg in enumerate(segments, 1):
        text = re.sub(r"\s+", " ", seg.text).strip()
        if not text:
            continue
        rows.append({
            "idx": idx,
            "time": int(round(seg.start)),
            "ts": fmt_ts(seg.start),
            "text": text,
        })
    return rows


def extract_vocab_with_gemini(
    client: genai.Client, title: str, sentences: List[Dict[str, Any]], model_name: str
) -> List[Dict[str, Any]]:
    transcript_block = "\n".join(
        f"[{r['idx']} | {r['time']} | {r['ts']}] {r['text']}" for r in sentences
    )
    prompt = PROMPT_TEMPLATE.format(title=title, transcript=transcript_block)
    resp = client.models.generate_content(
        model=model_name,
        contents=prompt,
        config={"response_mime_type": "application/json", "temperature": 0.2},
    )
    raw = json.loads(resp.text)
    cleaned = []
    for i, item in enumerate(raw, 1):
        if not item.get("word") or not item.get("target"):
            continue
        t = int(item.get("time", 0))
        cleaned.append({
            "id": i,
            "time": t,
            "ts": item.get("ts") or fmt_ts(t),
            "word": str(item["word"]).strip(),
            "pos": str(item.get("pos", "n.")).strip(),
            "meaning": str(item.get("meaning", "")).strip(),
            "speaker": str(item.get("speaker", "In Our Time")).strip(),
            "prev": str(item.get("prev", "")).strip(),
            "target": str(item["target"]).strip(),
        })
    cleaned.sort(key=lambda x: x["time"])
    for i, item in enumerate(cleaned, 1):
        item["id"] = i
    return cleaned


def main() -> None:
    parser = argparse.ArgumentParser(description="Build Citizen Kane-standard vocab for LexiCast episodes.")
    parser.add_argument("--whisper-model", default="small.en", help="faster-whisper model (tiny.en / small.en / medium.en)")
    parser.add_argument("--device", default="auto", help="auto / cuda / cpu")
    parser.add_argument("--gemini-model", default="gemini-2.5-flash", help="Gemini model for C1/C2 extraction")
    parser.add_argument("--limit", type=int, default=0, help="Process at most N pending episodes (0 = all)")
    args = parser.parse_args()

    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise SystemExit("ERROR: Set GEMINI_API_KEY environment variable first.")

    episodes = json.loads(EPISODES_JSON.read_text(encoding="utf-8"))
    pending = [ep for ep in episodes if ep.get("audioUrl") and len(ep.get("vocab", [])) == 0]
    if args.limit > 0:
        pending = pending[: args.limit]

    print(f"Loaded {len(episodes)} episodes; {len(pending)} pending vocab generation.")
    if not pending:
        return

    compute_type = "float16" if args.device == "cuda" else "int8"
    whisper = WhisperModel(args.whisper_model, device=args.device, compute_type=compute_type)
    client = genai.Client(api_key=api_key)

    with tempfile.TemporaryDirectory() as tmpdir:
        for pos, ep in enumerate(pending, 1):
            print(f"\n[{pos}/{len(pending)}] #{ep['no']} {ep['title']} ...")
            mp3_path = Path(tmpdir) / f"{ep['id']}.mp3"
            download_audio(ep["audioUrl"], mp3_path)
            sentences = transcribe_sentences(whisper, mp3_path)
            print(f"  Transcribed {len(sentences)} timestamped segments.")
            vocab = extract_vocab_with_gemini(client, ep["title"], sentences, args.gemini_model)
            ep["vocab"] = vocab
            ep["ready"] = True
            EPISODES_JSON.write_text(
                json.dumps(episodes, ensure_ascii=False, indent=2), encoding="utf-8"
            )
            print(f"  Saved {len(vocab)} vocab cards -> {EPISODES_JSON.name}")
            mp3_path.unlink(missing_ok=True)

    print("\nAll requested episodes completed!")


if __name__ == "__main__":
    main()
