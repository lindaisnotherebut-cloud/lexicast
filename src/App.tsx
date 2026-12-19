import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Episode } from './types';
import { BabelCrateScene } from './components/BabelCrateScene';
import { ArchiveDossier } from './components/ArchiveDossier';
import { ListenView } from './components/ListenView';
import { CommandSearch } from './components/CommandSearch';
import { IconSearch } from './components/Icons';

export const App: React.FC = () => {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [view, setView] = useState<'browse' | 'listen'>('browse');
  const [searchOpen, setSearchOpen] = useState(false);
  const [starredMap, setStarredMap] = useState<Record<string, number[]>>({});
  const wheelLock = useRef(0);

  useEffect(() => {
    fetch('./data/episodes.json')
      .then((r) => r.json())
      .then((list: Episode[]) => {
        setEpisodes(list);
        const loaded: Record<string, number[]> = {};
        list.forEach((ep) => {
          try {
            loaded[ep.id] = JSON.parse(localStorage.getItem(`lexicast_star_${ep.id}`) || '[]');
          } catch {
            loaded[ep.id] = [];
          }
        });
        setStarredMap(loaded);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((s) => !s);
        return;
      }
      if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
        return;
      }
      if (view !== 'browse' || searchOpen || !episodes.length) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        setActiveIdx((i) => Math.min(episodes.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && episodes[activeIdx]?.ready) {
        setView('listen');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, searchOpen, episodes, activeIdx]);

  const handleWheel = (e: React.WheelEvent) => {
    if (view !== 'browse' || searchOpen || !episodes.length) return;
    const now = Date.now();
    if (now - wheelLock.current < 160) return;
    if (Math.abs(e.deltaY) < 18) return;
    wheelLock.current = now;
    if (e.deltaY > 0) setActiveIdx((i) => Math.min(episodes.length - 1, i + 1));
    else setActiveIdx((i) => Math.max(0, i - 1));
  };

  const toggleStar = (epId: string, vocabId: number) => {
    setStarredMap((prev) => {
      const cur = new Set(prev[epId] || []);
      if (cur.has(vocabId)) cur.delete(vocabId);
      else cur.add(vocabId);
      const arr = Array.from(cur);
      try {
        localStorage.setItem(`lexicast_star_${epId}`, JSON.stringify(arr));
      } catch {
        // ignore storage quota
      }
      return { ...prev, [epId]: arr };
    });
  };

  const handlePreview = useCallback((idx: number) => {
    setActiveIdx(idx);
  }, []);

  if (!episodes.length) {
    return <div className="loading-stage">LEXICAST</div>;
  }

  const activeEp = episodes[activeIdx];
  const starredSet = new Set(starredMap[activeEp.id] || []);

  if (view === 'listen') {
    return (
      <ListenView
        episode={activeEp}
        episodeIndex={activeIdx}
        starred={starredSet}
        onToggleStar={(vid) => toggleStar(activeEp.id, vid)}
        onBack={() => setView('browse')}
      />
    );
  }

  return (
    <div className={`browse-shell ${searchOpen ? 'is-search' : ''}`} onWheel={handleWheel}>
      <header className="hud-header">
        <div className="brand-mark">LEXICAST</div>
        <nav className="hud-nav">
          <button
            type="button"
            className="icon-ghost-btn"
            onClick={() => setSearchOpen(true)}
            aria-label="搜索"
          >
            <IconSearch size={17} />
          </button>
        </nav>
      </header>

      <main className="stage-split">
        <div className="canvas-col">
          <BabelCrateScene
            episodes={episodes}
            activeIdx={activeIdx}
            searchMode={searchOpen}
            onSelectIdx={(i) => setActiveIdx(i)}
            onOpenEpisode={(i) => {
              setActiveIdx(i);
              if (episodes[i]?.ready) setView('listen');
            }}
          />
        </div>

        <div className="dossier-col">
          <ArchiveDossier
            episode={activeEp}
            starredCount={starredSet.size}
            onStart={() => activeEp.ready && setView('listen')}
            onPrev={() => setActiveIdx((i) => Math.max(0, i - 1))}
            onNext={() => setActiveIdx((i) => Math.min(episodes.length - 1, i + 1))}
          />
        </div>
      </main>

      <CommandSearch
        open={searchOpen}
        episodes={episodes}
        activeIdx={activeIdx}
        onClose={() => setSearchOpen(false)}
        onPreview={handlePreview}
        onPick={(i: number) => {
          setActiveIdx(i);
          if (episodes[i]?.ready) setView('listen');
        }}
      />
    </div>
  );
};

export default App;
