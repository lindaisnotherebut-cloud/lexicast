import React from 'react';
import { Episode } from '../types';
import { IconChevronLeft, IconChevronRight, IconPlay } from './Icons';

interface ArchiveDossierProps {
  episode: Episode;
  starredCount: number;
  onStart: () => void;
  onPrev: () => void;
  onNext: () => void;
}

/**
 * LexiCast v2.5 Archival Card:
 * Portrait proportion aligned 1:1 with the reference layout, inset hairline frame,
 * pure Helvetica typography, and minimalist icon-only controls.
 */
export const ArchiveDossier: React.FC<ArchiveDossierProps> = ({
  episode,
  starredCount,
  onStart,
  onPrev,
  onNext,
}) => {
  const previewWords = episode.vocab.slice(0, 4);
  const totalVocab = episode.vocab.length;
  const pct = totalVocab > 0 ? Math.max(12, Math.min(100, Math.round((starredCount / totalVocab) * 100))) : 0;

  return (
    <aside className="dossier-card" aria-label={episode.title}>
      <div className="dossier-top">
        <h2 className="dossier-title">{episode.title}</h2>
        <p className="dossier-source">In Our Time</p>
      </div>

      <div className="dossier-rule" />

      {totalVocab > 0 ? (
        <ul className="dossier-preview-list">
          {previewWords.map((v) => (
            <li key={v.id} className="dossier-preview-item">
              <span className="dp-word">{v.word}</span>
              <span className="dp-meaning">{v.meaning}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="dossier-quiet-space" />
      )}

      <div className="dossier-bottom">
        <div className="dossier-rail-track">
          <div className="dossier-rail-fill" style={{ width: `${pct}%` }} />
        </div>

        <div className="dossier-transport">
          <button
            type="button"
            className={`dossier-circle-play ${episode.ready ? '' : 'is-disabled'}`}
            onClick={onStart}
            disabled={!episode.ready}
            aria-label="播放"
          >
            <IconPlay size={15} />
          </button>

          <div className="dossier-nav-icons">
            <button type="button" className="icon-square-btn" onClick={onPrev} aria-label="上一张">
              <IconChevronLeft size={16} />
            </button>
            <button type="button" className="icon-square-btn" onClick={onNext} aria-label="下一张">
              <IconChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
