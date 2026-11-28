export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/media/')) {
      const targetUrl = new URL(url.pathname.slice('/media'.length) + url.search, 'https://shj-img.lightos.wiki');
      const upstream = await env.SHJ_IMG.fetch(new Request(targetUrl, {
        method: request.method,
        headers: request.headers,
      }));
      const headers = new Headers(upstream.headers);
      if (upstream.ok) {
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      }
      return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers,
      });
    }
    return env.ASSETS.fetch(request);
  },
};
