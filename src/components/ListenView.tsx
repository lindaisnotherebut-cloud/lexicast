import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Episode, VocabItem } from '../types';
import { createCoverCanvas } from '../textures/pbrMaterials';
import { formatTime, splitHighlightSegments } from '../utils/textHighlight';
import {
  IconArrowLeft,
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconEye,
  IconEyeOff,
  IconList,
  IconPause,
  IconPlay,
  IconRewind,
  IconStar,
  IconVolume,
} from './Icons';

interface ListenViewProps {
  episode: Episode;
  episodeIndex: number;
  starred: Set<number>;
  onToggleStar: (vocabId: number) => void;
  onBack: () => void;
}

const HOLD_SEC = 10;
const RATES = [1.0, 1.25, 1.5, 0.75];

/**
 * LexiCast v2.3 At-Home Listen View (Nordic Label Minimalism):
 * - Balanced 1:1 visual proportion between the left vinyl-on-solid-walnut-shelf
 *   (268px jacket + sliding LP resting in the machined groove of a 2K PBR-lit Danish
 *   oiled walnut floating ledge) and the right crisp Helvetica flashcard.
 */
export const ListenView: React.FC<ListenViewProps> = ({
  episode,
  episodeIndex,
  starred,
  onToggleStar,
  onBack,
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);

  const [mode] = useState<'sim' | 'audio'>(episode.audioUrl ? 'audio' : 'sim');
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

  const activeCard: VocabItem | null = useMemo(() => {
    if (!episode.vocab.length) return null;
    for (let i = episode.vocab.length - 1; i >= 0; i--) {
      const v = episode.vocab[i];
      if (time >= v.time && time <= v.time + HOLD_SEC) return v;
    }
    return null;
  }, [episode.vocab, time]);

  useEffect(() => {
    setRevealed(!blind);
  }, [activeCard?.id, blind]);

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

  const speakWord = (word: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-GB';
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        jumpStep(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        jumpStep(-1);
      } else if (e.key === 'Escape') {
        if (drawerOpen) setDrawerOpen(false);
        else onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const activeAudioSrc = episode.audioUrl || '';
  const pct = dur > 0 ? Math.min(100, (time / dur) * 100) : 0;
  const drawerItems =
    drawerFilter === 'star'
      ? episode.vocab.filter((v) => starred.has(v.id))
      : episode.vocab;

  return (
    <div className="home-listen-view">
      <audio
        ref={audioRef}
        src={activeAudioSrc || undefined}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (d && Number.isFinite(d)) setDur(Math.round(d));
        }}
        onTimeUpdate={(e) => {
          if (mode === 'audio') setTime(e.currentTarget.currentTime);
        }}
        onEnded={() => setPlaying(false)}
      />

      {/* Quiet Icon-Only Top Bar */}
      <header className="home-listen-top">
        <button
          type="button"
          className="icon-ghost-btn"
          onClick={onBack}
          aria-label="返回"
        >
          <IconArrowLeft size={18} />
        </button>

        <div className="listen-top-right">
          <button
            type="button"
            className={`icon-ghost-btn ${blind ? 'is-on' : ''}`}
            onClick={() => setBlind((b) => !b)}
            aria-label={blind ? '关闭自测' : '自测模式'}
          >
            {blind ? <IconEyeOff size={17} /> : <IconEye size={17} />}
          </button>
          <button
            type="button"
            className="icon-ghost-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="词表"
          >
            <IconList size={17} />
          </button>
        </div>
      </header>

      {/* Main Balanced Two-Column Stage */}
      <main className="home-listen-stage">
        <section className="home-shelf-col">
          <div className="home-vinyl-unit">
            <div className={`home-lp-disc ${playing ? 'is-spinning' : ''}`}>
              <div className="home-lp-label">
                <span className="hl-spindle" />
              </div>
            </div>

            <div
              className="home-jacket"
              onClick={() => setPlaying((p) => !p)}
              role="button"
              tabIndex={0}
              aria-label={playing ? '暂停' : '播放'}
            >
              <img src={coverDataUrl} alt={episode.title} draggable={false} />
            </div>
          </div>

          <img
            className="home-walnut-shelf-img"
            src="./textures/nordic_shelf.png"
            alt=""
            draggable={false}
          />
        </section>

        {/* RIGHT: Proportionally Balanced Nordic Flashcard */}
        <section className="home-flashcard-panel">
          <div className="home-fc-card">
            <div className="home-fc-body">
              {activeCard ? (
                <div key={activeCard.id} className="flashcard home-flashcard-inner">
                  <div className="fc-meta">{activeCard.pos}</div>
                  <h1 className="fc-word home-fc-word">{activeCard.word}</h1>

                  <div className="fc-meaning-wrap">
                    {revealed ? (
                      <p className="fc-meaning">{activeCard.meaning}</p>
                    ) : (
                      <button
                        type="button"
                        className="icon-circle-btn"
                        onClick={() => setRevealed(true)}
                        aria-label="显示释义"
                      >
                        <IconEye size={16} />
                      </button>
                    )}
                  </div>

                  <div className="fc-context home-fc-context">
                    {activeCard.prev && <p className="fc-prev">{activeCard.prev}</p>}
                    <p className="fc-target">
                      {splitHighlightSegments(activeCard.target, activeCard.word).map((seg, i) =>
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

                  <div className="fc-actions home-fc-actions">
                    <button
                      type="button"
                      className="icon-circle-btn"
                      onClick={() => seek(Math.max(0, activeCard.time - 3))}
                      aria-label="回听 3 秒"
                    >
                      <IconRewind size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-circle-btn"
                      onClick={() => speakWord(activeCard.word)}
                      aria-label="朗读"
                    >
                      <IconVolume size={16} />
                    </button>
                    <button
                      type="button"
                      className={`icon-circle-btn ${starred.has(activeCard.id) ? 'is-starred' : ''}`}
                      onClick={() => onToggleStar(activeCard.id)}
                      aria-label={starred.has(activeCard.id) ? '取消收藏' : '收藏'}
                    >
                      <IconStar size={16} filled={starred.has(activeCard.id)} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="home-fc-idle">
                  {episode.vocab.length > 0 && (
                    <button
                      type="button"
                      className="icon-circle-btn"
                      onClick={() => jumpStep(1)}
                      aria-label="下一个词汇"
                    >
                      <IconChevronRight size={18} />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Minimalist Scrubber & Icon Transport */}
            <footer className="home-fc-dock">
              <div className="rail-wrap">
                {hoverTip && <div className="rail-tip">{hoverTip}</div>}
                <div className="rail-bg">
                  <div className="rail-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="rail-dots">
                  {episode.vocab.map((v) => {
                    const left = dur > 0 ? (v.time / dur) * 100 : 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        className="v-dot"
                        style={{ left: `${left}%` }}
                        onMouseEnter={() => setHoverTip(v.word)}
                        onMouseLeave={() => setHoverTip(null)}
                        onClick={() => seek(v.time)}
                        aria-label={v.word}
                      />
                    );
                  })}
                </div>
                <input
                  type="range"
                  className="swiss-scrubber"
                  min={0}
                  max={dur || 1}
                  step={0.5}
                  value={time}
                  onChange={(e) => seek(Number(e.target.value))}
                />
              </div>

              <div className="home-dock-row">
                <div className="home-dock-left">
                  <button
                    type="button"
                    className="play-circle"
                    onClick={() => setPlaying((p) => !p)}
                    aria-label={playing ? '暂停' : '播放'}
                  >
                    {playing ? <IconPause size={15} /> : <IconPlay size={15} />}
                  </button>
                  <button
                    type="button"
                    className="icon-circle-btn"
                    onClick={() => jumpStep(-1)}
                    aria-label="上一词"
                  >
                    <IconChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-circle-btn"
                    onClick={() => jumpStep(1)}
                    aria-label="下一词"
                  >
                    <IconChevronRight size={16} />
                  </button>
                </div>

                <div className="time-right">
                  <span>
                    {formatTime(time)} / {formatTime(dur)}
                  </span>
                  <button
                    type="button"
                    className="rate-pill"
                    onClick={() => setRateIdx((r) => (r + 1) % RATES.length)}
                  >
                    {RATES[rateIdx]}×
                  </button>
                </div>
              </div>
            </footer>
          </div>
        </section>
      </main>

      {/* Quiet Slide-out Vocabulary Drawer */}
      {drawerOpen && (
        <>
          <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />
          <aside className="drawer-panel">
            <div className="drawer-head">
              <div className="drawer-tabs">
                <button
                  type="button"
                  className={`icon-ghost-btn ${drawerFilter === 'all' ? 'is-on' : ''}`}
                  onClick={() => setDrawerFilter('all')}
                  aria-label="全部词汇"
                >
                  <IconList size={16} />
                </button>
                <button
                  type="button"
                  className={`icon-ghost-btn ${drawerFilter === 'star' ? 'is-on' : ''}`}
                  onClick={() => setDrawerFilter('star')}
                  aria-label="已收藏词汇"
                >
                  <IconStar size={16} filled={drawerFilter === 'star'} />
                </button>
              </div>
              <button
                type="button"
                className="icon-ghost-btn"
                onClick={() => setDrawerOpen(false)}
                aria-label="关闭"
              >
                <IconClose size={17} />
              </button>
            </div>
            <div className="drawer-list">
              {drawerItems.length === 0 ? (
                <div className="drawer-empty">—</div>
              ) : (
                drawerItems.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className="drawer-row"
                    onClick={() => {
                      seek(v.time);
                      setDrawerOpen(false);
                    }}
                  >
                    <span className="dr-word">{v.word}</span>
                    <span className="dr-meaning">{v.meaning}</span>
                  </button>
                ))
              )}
            </div>
          </aside>
        </>
      )}
    </div>
  );
};
