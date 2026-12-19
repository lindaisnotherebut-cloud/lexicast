import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Episode } from '../types';
import { IconSearch } from './Icons';

interface CommandSearchProps {
  open: boolean;
  episodes: Episode[];
  activeIdx: number;
  onClose: () => void;
  onPreview: (index: number) => void;
  onPick: (index: number) => void;
}

/**
 * Quiet Nordic floating search bar:
 * Live-syncs with the walnut crate below — typing, hovering, or arrowing
 * immediately flips the crate and pops the matched record up out of the stack.
 */
export const CommandSearch: React.FC<CommandSearchProps> = ({
  open,
  episodes,
  activeIdx,
  onClose,
  onPreview,
  onPick,
}) => {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return episodes
      .map((ep, idx) => ({ ep, idx }))
      .filter(({ ep }) => {
        if (!q) return true;
        return (
          ep.title.toLowerCase().includes(q) ||
          ep.category.toLowerCase().includes(q) ||
          ep.vocab.some(
            (v) => v.word.toLowerCase().includes(q) || v.meaning.toLowerCase().includes(q)
          )
        );
      });
  }, [episodes, query]);

  // Live-sync crate preview when search query changes
  useEffect(() => {
    if (!open || !matches.length) return;
    if (query.trim().length > 0) {
      setCursor(0);
      onPreview(matches[0].idx);
    }
  }, [open, query, matches, onPreview]);

  if (!open) return null;

  const visible = matches.slice(0, 5);

  return (
    <div className="cmd-backdrop" onClick={onClose}>
      <div className="cmd-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cmd-input-wrap">
          <span className="cmd-search-icon">
            <IconSearch size={15} />
          </span>
          <input
            ref={inputRef}
            className="cmd-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索..."
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClose();
              } else if (e.key === 'ArrowDown' && visible.length) {
                e.preventDefault();
                const next = (cursor + 1) % visible.length;
                setCursor(next);
                onPreview(visible[next].idx);
              } else if (e.key === 'ArrowUp' && visible.length) {
                e.preventDefault();
                const prev = (cursor - 1 + visible.length) % visible.length;
                setCursor(prev);
                onPreview(visible[prev].idx);
              } else if (e.key === 'Enter' && visible[cursor]) {
                onPick(visible[cursor].idx);
                onClose();
              }
            }}
          />
        </div>
        <div className="cmd-list">
          {visible.map(({ ep, idx }, i) => {
            const isSelected = idx === activeIdx || (query.trim().length > 0 && i === cursor);
            return (
              <button
                key={ep.id}
                type="button"
                className={`cmd-row ${isSelected ? 'is-active' : ''}`}
                onMouseEnter={() => {
                  setCursor(i);
                  onPreview(idx);
                }}
                onClick={() => {
                  onPick(idx);
                  onClose();
                }}
              >
                <span className="cmd-title">{ep.title}</span>
              </button>
            );
          })}
          {visible.length === 0 && <div className="cmd-empty">—</div>}
        </div>
      </div>
    </div>
  );
};
