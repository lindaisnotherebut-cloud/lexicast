import React, { useMemo, useState } from 'react';
import { Episode } from '../types';
import { createCoverCanvas } from '../textures/pbrMaterials';

interface BabelCrateSceneProps {
  episodes: Episode[];
  activeIdx: number;
  searchMode?: boolean;
  onSelectIdx: (idx: number) => void;
  onOpenEpisode: (idx: number) => void;
}

/**
 * LexiCast v2.5 Browse & Search Stage:
 * - Calibrated 1:1 proportions with both reference layouts
 * - Search Mode: mirrored front-left crate, perspective-corrected upright popped vinyl,
 *   forward-leaning front sleeve, and true contact-shadow flat-on-table paper card.
 */
export const BabelCrateScene: React.FC<BabelCrateSceneProps> = ({
  episodes,
  activeIdx,
  searchMode = false,
  onSelectIdx,
  onOpenEpisode,
}) => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const visibleIndices = useMemo(() => {
    const arr: number[] = [];
    for (let offset = -1; offset <= 5; offset++) {
      const idx = activeIdx + offset;
      if (idx >= 0 && idx < episodes.length) arr.push(idx);
    }
    return arr;
  }, [activeIdx, episodes.length]);

  const coverMap = useMemo(() => {
    const map: Record<string, string> = {};
    visibleIndices.forEach((idx) => {
      const ep = episodes[idx];
      if (!ep) return;
      map[ep.id] = ep.coverUrl || createCoverCanvas(ep.artStyle, idx).toDataURL('image/png');
    });
    return map;
  }, [episodes, visibleIndices]);

  const categories = useMemo(() => {
    const wanted = ['CINEMA', 'SCIENCE', 'PHILOSOPHY'];
    const res: [string, number][] = [];
    wanted.forEach((cat) => {
      const idx = episodes.findIndex((e) => e.category.toUpperCase() === cat);
      if (idx >= 0) res.push([cat, idx]);
    });
    if (res.length < 3) {
      const seen = new Set(res.map((r) => r[0]));
      episodes.forEach((ep, i) => {
        if (res.length < 3 && !seen.has(ep.category)) {
          seen.add(ep.category);
          res.push([ep.category, i]);
        }
      });
    }
    return res;
  }, [episodes]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    setParallax({ x: nx, y: ny });
  };

  const activeEp = episodes[activeIdx];

  return (
    <div
      className={`babel-scene ${searchMode ? 'is-search' : ''}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })}
    >
      {/* Ultra-subtle perspective record-bins bokeh (quiet gallery surface) */}
      <div
        className="babel-backdrop"
        style={{
          backgroundImage: 'url(./textures/record_bins_bg.jpg)',
          transform: `translate3d(${-parallax.x * 6}px, ${-parallax.y * 4}px, 0) scale(1.04)`,
        }}
      />

      {/* Foreground Interactive Photographic Walnut Crate Sandwich */}
      <div
        className="babel-crate-rig"
        style={{
          transform: searchMode
            ? undefined
            : `translate3d(${parallax.x * 5}px, ${parallax.y * 3}px, 0)`,
        }}
      >
        <img
          className="crate-back-img"
          src={searchMode ? './textures/search_crate_back.png' : './textures/crate_back.png'}
          alt=""
          draggable={false}
        />

        <div className="crate-cavity">
          {!searchMode &&
            categories.map(([cat, firstIdx], cIdx) => (
              <button
                key={cat}
                type="button"
                className={`babel-tab tab-${cIdx}`}
                onClick={() => onSelectIdx(firstIdx)}
                aria-label={cat}
              >
                {cat}
              </button>
            ))}

          {[...visibleIndices].reverse().map((idx) => {
            const ep = episodes[idx];
            const offset = idx - activeIdx;
            const isHero = offset === 0;
            const isFlipped = offset === -1;

            let tx = 0;
            let ty = 0;
            let sc = 1;
            let rotX = 0;
            let rotZ = 0;
            let opacity = 1;

            if (searchMode) {
              // Perspective-corrected lifted match: bottom edge parallel to front walnut rim, zero skew conflict
              if (isHero) {
                tx = 4;
                ty = -70;
                sc = 1.04;
                rotX = -4;
                rotZ = 0;
              } else if (isFlipped) {
                tx = -24;
                ty = 24;
                sc = 1.01;
                rotX = 36;
                rotZ = -2;
              } else {
                tx = offset * 10;
                ty = -offset * 7.5;
                sc = Math.max(0.84, 1 - offset * 0.028);
                opacity = Math.max(0.84, 1 - offset * 0.04);
              }
            } else {
              if (isHero) {
                tx = 0;
                ty = activeIdx > 0 ? -10 : 0;
                sc = 1;
              } else if (isFlipped) {
                tx = 6;
                ty = 18;
                sc = 1.01;
                rotX = 18;
              } else {
                tx = -offset * 9.5;
                ty = -offset * 7.8;
                sc = Math.max(0.84, 1 - offset * 0.028);
                opacity = Math.max(0.88, 1 - offset * 0.03);
              }
            }

            return (
              <div
                key={ep.id}
                className={`babel-sleeve ${isHero ? 'is-hero' : ''} ${isFlipped ? 'is-flipped' : ''}`}
                style={{
                  zIndex: searchMode && isHero ? 19 : isFlipped ? 18 : 14 - offset,
                  opacity,
                  transform: `translate3d(${tx}px, ${ty}px, 0) scale(${sc}) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`,
                }}
                onClick={() => {
                  if (isHero) onOpenEpisode(idx);
                  else onSelectIdx(idx);
                }}
              >
                <img src={coverMap[ep.id]} alt={ep.title} draggable={false} />
              </div>
            );
          })}
        </div>

        <img
          className="crate-front-mask"
          src={
            searchMode
              ? './textures/search_crate_front_lip.png'
              : './textures/crate_front_mask.png'
          }
          alt=""
          draggable={false}
        />
      </div>

      {/* True flat-on-table archival paper card (grounded with tight contact shadow + 2px paper edge) */}
      {searchMode && activeEp && (
        <div className="search-table-card-stage">
          <button
            type="button"
            className="search-table-card"
            onClick={() => onOpenEpisode(activeIdx)}
            aria-label={activeEp.title}
          >
            <span className="stc-title">{activeEp.title}</span>
            <span className="stc-cat">{activeEp.category}</span>
          </button>
        </div>
      )}
    </div>
  );
};
