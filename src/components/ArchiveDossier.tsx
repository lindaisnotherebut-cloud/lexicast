import React from 'react';
import { Episode } from '../types';
import { formatTime } from '../utils/textHighlight';

interface ArchiveDossierProps {
  episode: Episode;
  starredCount: number;
  onStart: () => void;
  onPrev: () => void;
  onNext: () => void;
}

/**
 * Editorial Archival Dossier Card positioned cleanly in the right whitespace
 * beside the 3D walnut crate — balances visual weight while surfacing
 * high-value selection cues (3 preview C1/C2 words, duration, mastery progress).
 */
export const ArchiveDossier: React.FC<ArchiveDossierProps> = ({
  episode,
  starredCount,
  onStart,
  onPrev,
  onNext,
}) => {
  const previewWords = episode.vocab.slice(0, 3);
  const totalVocab = episode.vocab.length;
  const pct = totalVocab > 0 ? Math.min(100, Math.round((starredCount / totalVocab) * 100)) : 0;

  return (
    <aside className="dossier-card" aria-label="当前播客档案">
      <div className="dossier-top">
        <span className="dossier-cat">{episode.category}</span>
        <span className="dossier-meta">
          {formatTime(episode.duration)} · {episode.ready ? `${totalVocab} 词` : '待灌录'}
        </span>
      </div>

      <div className="dossier-title-row">
        <span className="dossier-no">{episode.no}</span>
        <h2 className="dossier-title">{episode.title}</h2>
      </div>

      {episode.source && <p className="dossier-source">{episode.source}</p>}

      <div className="dossier-divider" />

      {episode.ready ? (
        <>
          <div className="dossier-section-label">PREVIEW VOCABULARY</div>
          <ul className="dossier-preview-list">
            {previewWords.map((v) => (
              <li key={v.id} className="dossier-preview-item">
                <span className="dp-word">{v.word}</span>
                <span className="dp-meaning">{v.meaning}</span>
              </li>
            ))}
          </ul>

          <div className="dossier-progress">
            <div className="dossier-progress-head">
              <span>收藏进度</span>
              <span>
                {starredCount} / {totalVocab}
              </span>
            </div>
            <div className="dossier-progress-track">
              <div className="dossier-progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </>
      ) : (
        <p className="dossier-pending">
          尚未灌录词库。将音频分析后的 JSON 写入 <code>public/data/episodes.json</code> 即可自动收录入箱。
        </p>
      )}

      <div className="dossier-actions">
        <button
          type="button"
          className={`dossier-play-btn ${episode.ready ? '' : 'is-disabled'}`}
          onClick={onStart}
          disabled={!episode.ready}
        >
          {episode.ready ? '▶ 开始精听' : '尚未灌录'}
        </button>

        <div className="dossier-step-group">
          <button type="button" className="step-btn" onClick={onPrev} aria-label="上一张">
            ←
          </button>
          <button type="button" className="step-btn" onClick={onNext} aria-label="下一张">
            →
          </button>
        </div>
      </div>
    </aside>
  );
};
