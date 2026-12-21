/**
 * Every word Echo shows, in English. Kinyarwanda (rw.ts) and French (fr.ts) use the same keys.
 * Keys are grouped by screen: tab.*, state.*, offline.* … Keep words few and plain.
 * Use {name} for values: t('state.n_new', { n: 3 }).
 */
export const en = {
  'nav.main': 'Main',
  'tab.home': 'Home',
  'tab.discover': 'Discover',
  'tab.post': 'Post',
  'tab.post_label': 'Post a problem',
  'tab.solve': 'Solve',
  'tab.you': 'You',
  'action.close': 'Close',
  'action.try_again': 'Try again',
  'action.go_home': 'Go home',
  'action.open_home': 'Open Home',

  'video.sound_on': 'Turn sound on',
  'video.sound_off': 'Turn sound off',
  'video.play': 'Play video',
  'video.pause': 'Pause video',
  'video.cant_play': 'Video can\'t play right now',

  'notfound.title': 'Page not found',
  'notfound.text': 'This link may be old, or the post was removed.',
  'error.title': 'Something went wrong',
  'error.text': 'Your posts and drafts are safe on this phone. Try again.',
  'offline.title': "You're offline",
  'offline.text': "Posts, drafts and Solve stay saved on this phone. Tornship catches up when you're back.",
  'offline.pill': 'Offline · saved on this phone',

  'keys.title': 'Keyboard shortcuts',
  'keys.next': 'Next post',
  'keys.prev': 'Previous post',
  'keys.metoo': 'Me too',
  'keys.comments': 'Comments',
  'keys.save': 'Save',
  'keys.oasis': 'Ask Oasis',
  'keys.act': 'Main action',
  'keys.new': 'New post',
  'keys.search': 'Search',
  'keys.home': 'Home',
  'keys.discover': 'Discover',
  'keys.solve': 'Solve',
  'keys.you': 'You',
  'keys.help': 'This list',
  'keys.then': 'then',
} as const;

export type Key = keyof typeof en;
