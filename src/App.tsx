import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Episode } from './types';
import { RecordCrateScene } from './components/RecordCrateScene';
import { ArchiveDossier } from './components/ArchiveDossier';
import { ListenView } from './components/ListenView';
import { CommandSearch } from './components/CommandSearch';
import { playCardstockTick } from './utils/audioTick';

export const App: React.FC = () => {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [listeningIdx, setListeningIdx] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [starsByEp, setStarsByEp] = useState<Record<string, number[]>>({});
  const wheelLock = useRef(0);

  useEffect(() => {
    fetch('./data/episodes.json')
      .then((r) => r.json())
      .then((data: Episode[]) => {
        setEpisodes(data);
        const loaded: Record<string, number[]> = {};
        data.forEach((ep) => {
          try {
            loaded[ep.id] = JSON.parse(localStorage.getItem(`lexicast_star_${ep.id}`) || '[]');
          } catch {
            loaded[ep.id] = [];
          }
        });
        setStarsByEp(loaded);
      })
      .catch(console.error);
  }, []);

  const selectIdx = useCallback(
    (next: number) => {
      if (!episodes.length) return;
      const clamped = Math.max(0, Math.min(episodes.length - 1, next));
      if (clamped !== activeIdx) {
        setActiveIdx(clamped);
        playCardstockTick(460, 0.015);
      }
    },
    [activeIdx, episodes.length]
  );

  const openEpisode = useCallback(
    (idx: number) => {
      const ep = episodes[idx];
      if (!ep || !ep.ready) return;
      playCardstockTick(680, 0.02);
      setActiveIdx(idx);
      setListeningIdx(idx);
    },
    [episodes]
  );

  const toggleStar = (epId: string, vocabId: number) => {
    setStarsByEp((prev) => {
      const cur = new Set(prev[epId] || []);
      if (cur.has(vocabId)) cur.delete(vocabId);
      else cur.add(vocabId);
      const arr = Array.from(cur);
      try {
        localStorage.setItem(`lexicast_star_${epId}`, JSON.stringify(arr));
      } catch {}
      return { ...prev, [epId]: arr };
    });
  };

  // Keyboard navigation + ⌘K search in Browse view
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
        return;
      }
      if (listeningIdx !== null || searchOpen) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') selectIdx(activeIdx + 1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') selectIdx(activeIdx - 1);
      else if (e.key === 'Enter') openEpisode(activeIdx);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIdx, listeningIdx, searchOpen, selectIdx, openEpisode]);

  // Smooth crate-digging wheel scroll
  const handleWheel = (e: React.WheelEvent) => {
    if (listeningIdx !== null || searchOpen) return;
    const now = Date.now();
    if (now - wheelLock.current < 160) return;
    if (Math.abs(e.deltaY) < 12) return;
    wheelLock.current = now;
    selectIdx(activeIdx + (e.deltaY > 0 ? 1 : -1));
  };

  if (!episodes.length) {
    return <div className="loading-stage">LEXICAST</div>;
  }

  if (listeningIdx !== null) {
    const ep = episodes[listeningIdx];
    return (
      <ListenView
        episode={ep}
        episodeIndex={listeningIdx}
        starred={new Set(starsByEp[ep.id] || [])}
        onToggleStar={(vid) => toggleStar(ep.id, vid)}
        onBack={() => setListeningIdx(null)}
      />
    );
  }

  const currentEp = episodes[activeIdx];

  return (
    <div className="browse-shell" onWheel={handleWheel}>
      <header className="hud-header">
        <span className="brand-mark">LEXICAST</span>
        <nav className="hud-nav">
          <button type="button" className="nav-btn" onClick={() => setSearchOpen(true)}>
            SEARCH ⌘K
          </button>
        </nav>
      </header>

      <main className="stage-split">
        <div className="canvas-col">
          <RecordCrateScene
            episodes={episodes}
            activeIdx={activeIdx}
            onSelectIdx={selectIdx}
            onOpenEpisode={openEpisode}
          />
        </div>

        <div className="dossier-col">
          <ArchiveDossier
            episode={currentEp}
            starredCount={(starsByEp[currentEp.id] || []).length}
            onStart={() => openEpisode(activeIdx)}
            onPrev={() => selectIdx(activeIdx - 1)}
            onNext={() => selectIdx(activeIdx + 1)}
          />
        </div>
      </main>

      <footer className="hud-footer">
        <span className="readout-index">{currentEp.no}</span>
        <h1 className="readout-title">{currentEp.title}</h1>
      </footer>

      <CommandSearch
        open={searchOpen}
        episodes={episodes}
        onClose={() => setSearchOpen(false)}
        onPick={(i) => selectIdx(i)}
      />
    </div>
  );
};
