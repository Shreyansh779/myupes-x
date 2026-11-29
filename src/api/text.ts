/** Pure text helpers (no app imports, so they can be tested on their own). */

/** Moodle names arrive HTML-escaped and tagged with a term suffix ("… &amp; … _Sem5"). */
export function cleanName(s: string): string {
  return decodeEntities(s || '')
    .replace(/\s*[_-]\s*Sem\s*\d+\s*$/i, '')
    .trim();
}

export function decodeEntities(s: string): string {
  return (s || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, '&');
}

/** Moodle intro/description HTML -> readable plain text (keeps line breaks and bullets). */
export function htmlToText(html: string): string {
  return decodeEntities(
    (html || '')
      .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, '\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** First http(s) link in an HTML fragment (href first, then any bare URL). */
export function firstLink(html: string): string | null {
  const href = (html || '').match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
  const raw = href ?? (html || '').match(/https?:\/\/[^\s"'<>]+/i)?.[0] ?? null;
  return raw && /^https?:\/\//i.test(raw) ? decodeEntities(raw) : null;
}

/**
 * Make a Moodle file URL downloadable with the mobile token:
 * plain pluginfile.php only accepts a browser session, webservice/pluginfile.php
 * accepts ?token=. Also drops forcedownload so viewers get the file inline.
 */
export function tokenFileUrl(url: string, token: string): string {
  let u = url.replace(/\/pluginfile\.php\//, (m, off) => (url.slice(0, off).endsWith('/webservice') ? m : '/webservice/pluginfile.php/'));
  u = u.replace(/([?&])forcedownload=1&?/, '$1').replace(/[?&]$/, '');
  return `${u}${u.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;
}

/** A safe, unique local filename for a downloaded file (keeps the extension). */
export function localFileName(url: string, name: string): string {
  let h = 5381;
  for (const ch of url) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  let n = (name || '').replace(/[\\/:*?"<>|%#]+/g, '_').trim() || 'file';
  if (!/\.[a-z0-9]{1,6}$/i.test(n)) {
    const ext = decodeURIComponent(url.split('?')[0]).match(/\.([a-z0-9]{1,6})$/i)?.[1];
    if (ext) n += `.${ext}`;
  }
  const ext = n.match(/\.[a-z0-9]{1,6}$/i)?.[0] ?? '';
  const base = n.slice(0, n.length - ext.length).slice(0, 80); // keep the extension intact
  return `${h.toString(36)}-${base}${ext}`;
}
