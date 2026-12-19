import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Episode, VocabItem } from '../types';
import { createCoverCanvas } from '../textures/pbrMaterials';
import { formatTime, splitHighlightSegments } from '../utils/textHighlight';

interface ListenViewProps {
  episode: Episode;
  episodeIndex: number;
  starred: Set<number>;
  onToggleStar: (vocabId: number) => void;
  onBack: () => void;
}

const HOLD_SEC = 10;
const RATES = [1.0, 1.25, 1.5, 0.75];

export const ListenView: React.FC<ListenViewProps> = ({
  episode,
  episodeIndex,
  starred,
  onToggleStar,
  onBack,
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<'sim' | 'audio'>(episode.audioUrl ? 'audio' : 'sim');
  const [localAudioUrl, setLocalAudioUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(episode.vocab[0]?.time ?? 0);
  const [dur, setDur] = useState(episode.duration);
  const [rateIdx, setRateIdx] = useState(0);
  const [blind, setBlind] = useState(false);
  const [revealed, setRevealed] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFilter, setDrawerFilter] = useState<'all' | 'star'>('all');
  const [hoverTip, setHoverTip] = useState<string | null>(null);

  const coverDataUrl = useMemo(
    () => episode.coverUrl || createCoverCanvas(episode.artStyle, episodeIndex).toDataURL('image/png'),
    [episode.artStyle, episode.coverUrl, episodeIndex]
  );

  // Active flashcard matching current playback timestamp
  const activeCard: VocabItem | null = useMemo(() => {
    for (let i = episode.vocab.length - 1; i >= 0; i--) {
      const v = episode.vocab[i];
      if (time >= v.time && time <= v.time + HOLD_SEC) return v;
    }
    return null;
  }, [episode.vocab, time]);

  useEffect(() => {
    setRevealed(!blind);
  }, [activeCard?.id, blind]);

  // Simulation timer when no MP3 is bound
  useEffect(() => {
    if (!playing || mode !== 'sim') return;
    const timer = window.setInterval(() => {
      setTime((prev) => {
        const next = prev + 0.25 * RATES[rateIdx];
        if (next >= dur) {
          setPlaying(false);
          return dur;
        }
        return next;
      });
    }, 250);
    return () => window.clearInterval(timer);
  }, [playing, mode, rateIdx, dur]);

  // Real audio sync
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (mode === 'audio') {
      el.playbackRate = RATES[rateIdx];
      if (playing) el.play().catch(() => setPlaying(false));
      else el.pause();
    } else {
      el.pause();
    }
  }, [playing, mode, rateIdx]);

  // Cleanup local ObjectURL on unmount
  useEffect(() => {
    return () => {
      if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
    };
  }, [localAudioUrl]);

  const seek = (sec: number) => {
    const clamped = Math.max(0, Math.min(dur || 1, sec));
    setTime(clamped);
    if (mode === 'audio' && audioRef.current && audioRef.current.readyState >= 1) {
      audioRef.current.currentTime = clamped;
    }
  };

  const jumpStep = (dir: 1 | -1) => {
    const list = episode.vocab;
    if (!list.length) return;
    if (dir > 0) {
      const next = list.find((v) => v.time > time + 0.5) || list[0];
      seek(next.time);
    } else {
      const prevs = list.filter((v) => v.time < time - 1.5);
      const prev = prevs.length ? prevs[prevs.length - 1] : list[list.length - 1];
      seek(prev.time);
    }
  };

  const handleLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
    const url = URL.createObjectURL(f);
    setLocalAudioUrl(url);
    setMode('audio');
    setPlaying(false);
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.load();
    }
    e.target.value = '';
  };

  const speakWord = (word: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-GB';
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        jumpStep(1);
      } else if (e.key === 'ArrowLeft') {
        jumpStep(-1);
      } else if (e.key === 'Escape') {
        if (drawerOpen) setDrawerOpen(false);
        else onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const filteredVocab = episode.vocab.filter((v) => drawerFilter === 'all' || starred.has(v.id));
  const pct = dur > 0 ? Math.min(100, (time / dur) * 100) : 0;

  return (
    <section className="listen-view">
      <audio
        ref={audioRef}
        src={localAudioUrl || episode.audioUrl || undefined}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (d && isFinite(d)) {
            setDur(d);
            e.currentTarget.currentTime = time;
          }
        }}
        onTimeUpdate={(e) => {
          if (mode === 'audio') setTime(e.currentTarget.currentTime);
        }}
        onEnded={() => setPlaying(false)}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        style={{ display: 'none' }}
        onChange={handleLocalFile}
      />

      <header className="listen-top">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← 唱片槽
        </button>
        <div className="listen-top-right">
          <button
            type="button"
            className={`btn-ghost ${blind ? 'is-on' : ''}`}
            onClick={() => setBlind((b) => !b)}
          >
            自测
          </button>
          <button type="button" className="btn-ghost" onClick={() => setDrawerOpen(true)}>
            词表 ({episode.vocab.length})
          </button>
        </div>
      </header>

      <main className="listen-center">
        {activeCard && (
          <article key={activeCard.id} className="flashcard">
            <div className="fc-meta">
              {activeCard.ts} / {activeCard.pos}
            </div>
            <h1 className="fc-word">{activeCard.word}</h1>

            <div className="fc-meaning-wrap">
              {revealed ? (
                <p className="fc-meaning">{activeCard.meaning}</p>
              ) : (
                <button type="button" className="fc-reveal" onClick={() => setRevealed(true)}>
                  显示释义
                </button>
              )}
            </div>

            <div className="fc-context">
              <p className="fc-prev">{activeCard.prev}</p>
              <p className="fc-target">
                {splitHighlightSegments(activeCard.target, activeCard.word, activeCard.surface).map(
                  (seg, i) =>
                    seg.hit ? (
                      <span key={i} className="word-pop">
                        {seg.text}
                      </span>
                    ) : (
                      <React.Fragment key={i}>{seg.text}</React.Fragment>
                    )
                )}
              </p>
            </div>

            <div className="fc-actions">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  seek(Math.max(0, activeCard.time - 3));
                  setPlaying(true);
                }}
              >
                回听 3 秒
              </button>
              <button type="button" className="btn-ghost" onClick={() => speakWord(activeCard.word)}>
                朗读
              </button>
              <button
                type="button"
                className="btn-ghost"
                style={{ color: starred.has(activeCard.id) ? 'var(--signal)' : undefined }}
                onClick={() => onToggleStar(activeCard.id)}
              >
                {starred.has(activeCard.id) ? '已收藏' : '收藏'}
              </button>
            </div>
          </article>
        )}
      </main>

      <footer className="listen-dock">
        <div className="dock-inner">
          <div className="rail-wrap">
            {hoverTip && <span className="rail-tip">{hoverTip}</span>}
            <div className="rail-bg">
              <div className="rail-fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="rail-dots">
              {episode.vocab.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="v-dot"
                  style={{ left: `${Math.min(100, (v.time / (dur || 1)) * 100)}%` }}
                  onMouseEnter={() => setHoverTip(`${v.ts} ${v.word}`)}
                  onMouseLeave={() => setHoverTip(null)}
                  onClick={() => seek(v.time)}
                  aria-label={`${v.ts} ${v.word}`}
                />
              ))}
            </div>
            <input
              type="range"
              className="swiss-scrubber"
              min={0}
              max={dur || 1}
              step={0.5}
              value={time}
              onChange={(e) => seek(parseFloat(e.target.value))}
              aria-label="播放进度"
            />
          </div>

          <div className="dock-controls">
            <button
              type="button"
              className="mini-sleeve-btn"
              onClick={() => fileInputRef.current?.click()}
              title="点击挂载本地 MP3 音频"
            >
              <img src={coverDataUrl} alt={episode.title} className="mini-sleeve-img" />
              <div>
                <div className="mini-sleeve-title">{episode.title}</div>
                <div className="mini-sleeve-sub">
                  {mode === 'audio' ? '真声已同步' : '挂载本地 MP3'}
                </div>
              </div>
            </button>

            <div className="transport-center">
              <button type="button" className="icon-btn" onClick={() => jumpStep(-1)} aria-label="上一词">
                ◀
              </button>
              <button
                type="button"
                className="play-circle"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? '暂停' : '播放'}
              >
                {playing ? '❚❚' : '▶'}
              </button>
              <button type="button" className="icon-btn" onClick={() => jumpStep(1)} aria-label="下一词">
                ▶
              </button>
            </div>

            <div className="time-right">
              <span>
                {formatTime(time)} / {formatTime(dur)}
              </span>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setRateIdx((i) => (i + 1) % RATES.length)}
              >
                {RATES[rateIdx]}x
              </button>
            </div>
          </div>
        </div>
      </footer>

      {drawerOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />
          <aside className="drawer-panel">
            <div className="drawer-head">
              <div className="drawer-tabs">
                <button
                  type="button"
                  className={`btn-ghost ${drawerFilter === 'all' ? 'is-on' : ''}`}
                  onClick={() => setDrawerFilter('all')}
                >
                  全部
                </button>
                <button
                  type="button"
                  className={`btn-ghost ${drawerFilter === 'star' ? 'is-on' : ''}`}
                  onClick={() => setDrawerFilter('star')}
                >
                  已收藏 ({starred.size})
                </button>
              </div>
              <button type="button" className="btn-ghost" onClick={() => setDrawerOpen(false)}>
                关闭
              </button>
            </div>
            <div className="drawer-list">
              {filteredVocab.length === 0 ? (
                <div className="drawer-empty">暂无词条</div>
              ) : (
                filteredVocab.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className="drawer-row"
                    onClick={() => {
                      seek(v.time);
                      setDrawerOpen(false);
                    }}
                  >
                    <div>
                      <span className="dr-word">{v.word}</span>
                      <span className="dr-meaning">{v.meaning}</span>
                    </div>
                    <span className="dr-ts">{v.ts}</span>
                  </button>
                ))
              )}
            </div>
          </aside>
        </>
      )}
    </section>
  );
};
