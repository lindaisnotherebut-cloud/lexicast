function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Highlights the exact spoken surface form (or inflected form) of a vocabulary word
 * inside its verbatim sentence, returning segments for safe React rendering.
 */
export function splitHighlightSegments(
  sentence: string,
  word: string,
  surface?: string
): Array<{ text: string; hit: boolean }> {
  const tryMatch = (re: RegExp) => {
    const m = re.exec(sentence);
    if (!m || m.index === undefined) return null;
    const before = sentence.slice(0, m.index);
    const hit = m[0];
    const after = sentence.slice(m.index + hit.length);
    return [
      ...(before ? [{ text: before, hit: false }] : []),
      { text: hit, hit: true },
      ...(after ? [{ text: after, hit: false }] : []),
    ];
  };

  if (surface) {
    const r = tryMatch(new RegExp(`\\b${escapeRegExp(surface)}\\b`, 'i'));
    if (r) return r;
  }

  const exact = tryMatch(new RegExp(`\\b${escapeRegExp(word)}\\b`, 'i'));
  if (exact) return exact;

  // Smart English inflection fallback (plurals, -ed/-ing, silent-e drop, -y -> -ies/-ied, head verb in phrase)
  const parts = word.trim().split(/\s+/);
  const inflect = (w: string) => {
    const e = escapeRegExp(w);
    const v = [`${e}(?:s|es|ed|ing|er|est|d)?`];
    if (/e$/i.test(w) && w.length > 3) v.push(`${escapeRegExp(w.slice(0, -1))}(?:ing|ed|er|est)`);
    if (/y$/i.test(w) && w.length > 3) v.push(`${escapeRegExp(w.slice(0, -1))}(?:ies|ied|ier|iest)`);
    if (/^do$/i.test(w)) v.push('(?:do|does|did|doing|done)');
    return `(?:${v.join('|')})`;
  };

  const pattern =
    parts.length > 1
      ? `${inflect(parts[0])}\\s+${parts.slice(1).map(escapeRegExp).join('\\s+')}`
      : inflect(word);

  const flex = tryMatch(new RegExp(`\\b${pattern}\\b`, 'i'));
  if (flex) return flex;

  const fallback = tryMatch(new RegExp(escapeRegExp(word), 'i'));
  return fallback || [{ text: sentence, hit: false }];
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
