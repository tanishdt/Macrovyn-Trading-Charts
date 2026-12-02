const CANONICAL_HOST = 'charts.macrovyn.tanish.digital';
const CANONICAL_URL = `https://${CANONICAL_HOST}/`;

const STATIC_ROOT_FILES = new Set([
  '/robots.txt',
  '/sitemap.xml',
  '/llms.txt',
  '/llms-full.txt',
  '/site.webmanifest',
  '/favicon.ico',
  '/favicon.png',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/4f8e9a2c1b7d4e6f9a0c3b2d1e8f7a65.txt'
]);

const MARKDOWN_SUMMARY = `# Macrovyn Charts — Free Open-Source Financial & Crypto Charting Terminal
URL: https://charts.macrovyn.tanish.digital/
Parent Platform: https://macrovyn.tanish.digital/
Capabilities: 74 technical indicators, 86 drawing tools, 1-6 synchronized chart panes, bar replay, custom ratio spreads, Binance live WebSockets, FRED & ECB official macro series, Nifty 50 / US equities.
See https://charts.macrovyn.tanish.digital/llms-full.txt for complete documentation.
`;

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  const isPagesDev = host.endsWith('.pages.dev');
  const pathname = url.pathname;

  const finalize = (res) => {
    if (!isPagesDev) return res;
    const h = new Headers(res.headers);
    h.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  };

  if (host === `www.${CANONICAL_HOST}`) {
    return Response.redirect(`https://${CANONICAL_HOST}${pathname}${url.search}`, 301);
  }

  if (pathname.startsWith('/api/') || pathname.startsWith('/assets/') || STATIC_ROOT_FILES.has(pathname)) {
    return finalize(await context.next());
  }

  if (/\.[a-z0-9]{1,8}$/i.test(pathname)) {
    return finalize(await context.next());
  }

  if (pathname === '/') {
    const accept = (request.headers.get('accept') || '').toLowerCase();
    if (url.searchParams.get('format') === 'md' || (accept.includes('text/markdown') && !accept.includes('text/html'))) {
      const headers = new Headers({
        'Content-Type': 'text/markdown; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
        'Link': `<${CANONICAL_URL}>; rel="canonical"`
      });
      if (isPagesDev) headers.set('X-Robots-Tag', 'noindex, nofollow');
      return new Response(request.method === 'HEAD' ? null : MARKDOWN_SUMMARY, { status: 200, headers });
    }
    const res = await env.ASSETS.fetch(new URL('/index.html', url.origin));
    const headers = new Headers(res.headers);
    headers.set('Link', `<${CANONICAL_URL}>; rel="canonical"`);
    if (isPagesDev) headers.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(request.method === 'HEAD' ? null : res.body, { status: res.status, headers });
  }

  // Return genuine 404 for unknown non-existent routes instead of soft-404
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>404 Not Found | Macrovyn Charts</title></head><body style="background:#0b0f19;color:#f8fafc;font-family:sans-serif;text-align:center;padding:60px 20px;"><h1>404 — Page Not Found</h1><p><a href="/" style="color:#00dc82;">Launch Macrovyn Charts</a> | <a href="https://macrovyn.tanish.digital/" style="color:#38bdf8;">Macrovyn Dashboard</a></p></body></html>`,
    {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    }
  );
}
