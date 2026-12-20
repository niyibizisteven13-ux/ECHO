/**
 * Documents shared as links (a PDF, a Word or slide file, a Google Doc or Drive file). Echo does not store
 * the file: it shows a card with the name and where it lives, and opens the whole document there, uncut.
 */
export interface DocLink { url: string; name: string; host: string; type: 'PDF' | 'Word' | 'Slides' | 'Sheet' | 'Google Doc' | 'Document' }

const EXT: Record<string, DocLink['type']> = { pdf: 'PDF', doc: 'Word', docx: 'Word', ppt: 'Slides', pptx: 'Slides', xls: 'Sheet', xlsx: 'Sheet', odt: 'Document' };

export function parseDoc(raw: string): DocLink | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const last = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() ?? '');
  const ext = last.includes('.') ? last.split('.').pop()!.toLowerCase() : '';
  let type: DocLink['type'] | null = EXT[ext] ?? null;
  if (host === 'docs.google.com') type = /\/presentation\//.test(u.pathname) ? 'Slides' : /\/spreadsheets\//.test(u.pathname) ? 'Sheet' : 'Google Doc';
  if (host === 'drive.google.com' && /\/file\/d\//.test(u.pathname)) type = 'Document';
  if (!type) return null;
  const name = (EXT[ext] ? last.replace(/\.[^.]+$/, '') : '').replace(/[-_]+/g, ' ').trim().slice(0, 80) || `${type} on ${host}`;
  return { url: u.toString(), name, host, type };
}
