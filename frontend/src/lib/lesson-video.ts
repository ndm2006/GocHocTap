export function extractEmbed(rawUrl: string, provider?: 'youtube' | 'vimeo') {
  try {
    const url = new URL(rawUrl.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    const { hostname, pathname } = url;

    if (provider !== 'vimeo') {
      let id = '';
      if (hostname === 'youtu.be') id = pathname.slice(1);
      if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(hostname)) {
        if (pathname === '/watch') id = url.searchParams.get('v') ?? '';
        else id = pathname.match(/^\/(?:embed|shorts)\/([\w-]+)$/)?.[1] ?? '';
      }
      if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
        return {
          provider: 'youtube' as const,
          providerValue: 'https://www.youtube.com/watch?v=' + id,
          embedUrl: 'https://www.youtube-nocookie.com/embed/' + id,
        };
      }
    }

    if (provider !== 'youtube') {
      const id = ['vimeo.com', 'www.vimeo.com'].includes(hostname)
        ? pathname.slice(1)
        : hostname === 'player.vimeo.com'
          ? (pathname.match(/^\/video\/(\d+)$/)?.[1] ?? '')
          : '';
      if (/^\d{1,16}$/.test(id)) {
        return {
          provider: 'vimeo' as const,
          providerValue: 'https://vimeo.com/' + id,
          embedUrl: 'https://player.vimeo.com/video/' + id,
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}
