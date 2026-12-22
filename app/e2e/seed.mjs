// Shared test data for screen-wide checks (a11y.mjs, devices.mjs): what a busy phone holds.
export const PAGES = ['/', '/this-page-does-not-exist', '/offline', '/discover', '/solve', '/contributors', '/you', '/new', '/new?step=edit', '/new?step=share', '/join', '/login', '/connect', '/help/ask/seed-print', '/contributors/desk', '/post/seed-print', '/solve/seed-print', '/solve/seed-tomato', '/post/a11y-goal', '/solve/a11y-goal', '/team/seed-moto', '/help/a11y-priced', '/help/a11y-asked', '/help/a11y-done', '/contributors/desk/post', '/contributors/desk/posts', '/contributors/desk/analyse', '/contributors/desk/notifications', '/post/l-a11y-yt', '/post/l-a11y-tt', '/post/a11y-photos', '/post/a11y-doc', '/post/a11y-art', '/pro', '/rules', '/report/seed-water', '/post/seed-water', '/post/seed-pitch', '/invest/seed-pitch', '/settings', '/settings/oasis', '/oasis', '/terms', '/privacy', '/admin'];

export async function seed(pg, BASE) {
  await pg.goto(BASE + '/');
  await pg.evaluate(() => {
    const base = { postId: 'seed-print', title: 'Printing costs too much near campus', helperName: 'Aline M.', helperVerified: true, practice: true, at: 1, updated: 1,
      ask: 'Find me 2 printers near Huye', msgs: [{ id: 'm1', from: 'solver', text: 'Find me 2 printers near Huye', at: 1, via: 'app' }, { id: 'm2', from: 'helper', text: 'Which area?', at: 2, via: 'whatsapp' }] };
    localStorage.setItem('echo:help', JSON.stringify([
      { ...base, id: 'a11y-priced', helperId: 'c-1', sample: true, status: 'priced', price: 5000, fee: 500, payout: 4500 },
      { ...base, id: 'a11y-asked', helperId: 'me', status: 'asked' },
      { ...base, id: 'a11y-done', helperId: 'c-1', status: 'done', price: 5000, fee: 500, payout: 4500 },
    ]));
    // A post draft with a photo: /new asks to continue it, and the edit and share steps open.
    localStorage.setItem('echo:draft:post', JSON.stringify({ v: 1, at: 1, step: 'share', mode: 'photo', text: 'Bus to Huye is full every morning.', goal: 'act', goalText: 'Volunteer',
      photo: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8DwnwEJMDGgAQwBAD0PAwH7m2/9AAAAAElFTkSuQmCC' }));
    // Contributor posts with links from other apps: a YouTube video and a TikTok, plus a draft on the Post tab.
    const by = { name: 'Kamali B', verified: true, contributor: true };
    localStorage.setItem('echo:problems', JSON.stringify([
      { id: 'l-a11y-yt', at: 1, title: 'How a clay pot keeps tomatoes fresh', body: 'Made at Huye market.', area: 'Huye', category: 'food', anon: false, origin: 'social',
        source: { ...by, url: 'https://www.youtube.com/watch?v=abcDEF12345' }, media: { kind: 'embed', embed: { platform: 'youtube', id: 'abcDEF12345', url: 'https://www.youtube.com/watch?v=abcDEF12345', shape: 'wide' } } },
      { id: 'l-a11y-tt', at: 1, title: 'Moto riders share fuel prices each morning', area: 'Kigali', category: 'transport', anon: false, origin: 'social',
        source: { ...by, url: 'https://www.tiktok.com/video/7351234567890123456' }, media: { kind: 'embed', embed: { platform: 'tiktok', id: '7351234567890123456', url: 'https://www.tiktok.com/video/7351234567890123456', shape: 'tall' } } },
      // A photo collection, a document link and an article.
      { id: 'a11y-photos', at: 1, title: 'Three stalls at Nyabugogo with no shade', area: 'Kigali', category: 'work', anon: true, origin: 'direct', media: { kind: 'photos', n: 3, ratio: 0.8 } },
      { id: 'a11y-doc', at: 1, title: 'District water report 2026', area: 'Huye', category: 'water', anon: true, origin: 'direct', media: { kind: 'doc', doc: { url: 'https://example.org/water-report.pdf', name: 'water report', host: 'example.org', type: 'PDF' } } },
      // A post whose author chose Report, tagged people and attached two documents.
      { id: 'a11y-goal', at: 1, title: 'Street lights on our road in Tumba are off every night', area: 'Huye', category: 'energy', anon: true, origin: 'direct', goal: 'report',
        mentions: ['Tumba_Youth', 'huye.district'], media: { kind: 'text', bg: 0 },
        docs: [{ url: 'https://example.org/tumba-lights-survey.pdf', name: 'tumba lights survey', host: 'example.org', type: 'PDF' }, { url: 'https://docs.google.com/document/d/abc/edit', name: 'Google Doc on docs.google.com', host: 'docs.google.com', type: 'Google Doc' }] },
      { id: 'a11y-art', at: 1, title: 'Why bus queues in Huye are so long', area: 'Huye', category: 'transport', anon: true, origin: 'direct',
        media: { kind: 'article', body: 'Every morning the queue starts at six.\n\n## What we counted\n- 40 people at 6:30\n- 2 buses by 7:00\n\nThe fix could be a shared moto list.' } },
    ]));
    const dot = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR4nGP8z8DwnwEJMDGgAQwBAD0PAwH7m2/9AAAAAElFTkSuQmCC';
    for (let i = 0; i < 3; i++) localStorage.setItem('echo:img:a11y-photos#' + i, dot);
    // Analysis already seen here, so the Solve step screen is checked too (seed-print and a11y-goal show the analysis).
    localStorage.setItem('echo:solve-read:seed-tomato', '1');
    localStorage.setItem('echo:comments:a11y-art', JSON.stringify([{ id: 'c1', by: 'Aline', text: 'Same at Rubavu.', at: 1 }]));
    localStorage.setItem('echo:pro:draft', JSON.stringify({ link: 'https://youtu.be/abcDEF12345', title: 'Clay pot cooler for market sellers', text: '', area: 'Huye', topic: '' }));
    localStorage.setItem('echo:contributor:me', JSON.stringify({ id: 'me', name: 'Kamali B', headline: 'Code', location: 'Huye', roles: ['developer'], skills: [], languages: [], availability: 'now', about: '', verified: true, completed: 0, outcomes: 0 }));
  });
  
}
