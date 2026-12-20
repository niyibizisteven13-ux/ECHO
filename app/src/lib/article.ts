/**
 * Articles in plain text with two marks people already know: "## " starts a heading, "- " starts a list item.
 * Turned into blocks for the screen; never HTML, so nothing in an article can run as code.
 */
export type Block = { t: 'h'; text: string } | { t: 'p'; text: string } | { t: 'ul'; items: string[] };

export const ARTICLE_MIN = 40;
export const ARTICLE_MAX = 20000;

export function blocks(body: string): Block[] {
  const out: Block[] = [];
  let para: string[] = [];
  const flush = () => { if (para.length) { out.push({ t: 'p', text: para.join(' ') }); para = []; } };
  for (const raw of body.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    const h = line.match(/^#{1,3}\s+(.*)$/);
    const li = line.match(/^[-*•]\s+(.*)$/);
    if (h) { flush(); out.push({ t: 'h', text: h[1] }); continue; }
    if (li) {
      flush();
      const last = out[out.length - 1];
      if (last?.t === 'ul') last.items.push(li[1]); else out.push({ t: 'ul', items: [li[1]] });
      continue;
    }
    para.push(line);
  }
  flush();
  return out;
}

/** Minutes to read at about 200 words a minute. */
export const readMinutes = (body: string) => Math.max(1, Math.round(body.trim().split(/\s+/).filter(Boolean).length / 200));
