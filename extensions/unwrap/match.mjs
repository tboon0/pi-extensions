// At a copied row boundary only, ignore horizontal padding and allow the
// boundary to fall inside a word. Return source bytes as text, never a reflow.
export function matchSelection(selection, sources) {
  if (!/[\r\n]/.test(selection) || selection.length > 65536) return;
  const rows = selection.split(/\r\n|\r|\n/);
  // Without text at both ends we cannot locate the selection edges reliably.
  if (!rows[0].trim() || !rows.at(-1).trim()) return;
  const chunks = [];
  const breaks = [];
  for (let i = 0; i < rows.length; i++) {
    let text = rows[i];
    if (i > 0) text = text.replace(/^[ \t]+/, '');
    if (i < rows.length - 1) text = text.replace(/[ \t]+$/, '');
    if (!text) continue;
    chunks.push(text);
    breaks.push(i);
  }
  let result;
  let budget = 200000;
  let remaining = 8 * 1024 * 1024;
  for (const source of sources) {
    if ((remaining -= source.length) < 0) return; // Never accept a partial search.
    for (let start = source.indexOf(chunks[0]); start >= 0; start = source.indexOf(chunks[0], start + 1)) {
      let end = start + chunks[0].length;
      let i = 1;
      for (; i < chunks.length; i++) {
        if (--budget < 0) return;
        let newlines = 0;
        while (end < source.length && /[ \t\r\n]/.test(source[end])) {
          if (--budget < 0) return;
          if (source[end] === '\r' && source[end + 1] === '\n') end++;
          if (/[\r\n]/.test(source[end++])) newlines++;
        }
        const boundary = breaks[i] - breaks[i - 1];
        if (newlines > boundary || (boundary > 1 && newlines !== boundary)) break;
        if (!source.startsWith(chunks[i], end)) break;
        end += chunks[i].length;
      }
      if (i !== chunks.length) continue;
      if (result !== undefined) return; // Includes overlapping and same-block duplicates.
      result = source.slice(start, end);
    }
  }
  return result;
}
