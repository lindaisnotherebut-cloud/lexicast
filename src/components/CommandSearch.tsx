import React, { useEffect, useRef, useState } from 'react';
import { Episode } from '../types';

interface CommandSearchProps {
  open: boolean;
  episodes: Episode[];
  onClose: () => void;
  onPick: (index: number) => void;
}

/** Instant ⌘K / Ctrl+K archive search for scaling effortlessly to 100+ podcasts */
export const CommandSearch: React.FC<CommandSearchProps> = ({
  open,
  episodes,
  onClose,
  onPick,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matches = episodes
    .map((ep, idx) => ({ ep, idx }))
    .filter(
      ({ ep }) =>
        !q ||
        ep.title.toLowerCase().includes(q) ||
        ep.category.toLowerCase().includes(q) ||
        ep.vocab.some((v) => v.word.toLowerCase().includes(q) || v.meaning.includes(q))
    );

  return (
    <div className="cmd-backdrop" onClick={onClose}>
      <div className="cmd-modal" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="cmd-input"
          placeholder="搜索播客标题、学科或高阶词…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="cmd-list">
          {matches.map(({ ep, idx }) => (
            <button
              key={ep.id}
              type="button"
              className="cmd-row"
              onClick={() => {
                onPick(idx);
                onClose();
              }}
            >
              <span className="cmd-no">{ep.no}</span>
              <span className="cmd-title">{ep.title}</span>
              <span className="cmd-cat">{ep.category}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
