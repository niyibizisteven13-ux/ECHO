import type { MetadataRoute } from 'next';

/** Search engines may read public posts; never the API, chats, drafts or anyone's own pages. */
export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_MAIN_URL;
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/help/', '/you', '/new', '/solve/', '/team/', '/contributors/desk', '/login', '/join', '/c/'] }],
    ...(site ? { host: site } : {}),
  };
}
