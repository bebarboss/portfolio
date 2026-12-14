/** Allow http(s), mailto and site-relative URLs only (used when rendering user content). */
export function safeUrl(value: unknown, allowMailto = true): string | undefined {
  if (typeof value !== 'string') return undefined
  const url = value.trim()
  if (url.startsWith('/') && !url.startsWith('//')) return url
  if (url.startsWith('#')) return url
  if (/^https?:\/\//i.test(url)) return url
  if (allowMailto && /^mailto:/i.test(url)) return url
  return undefined
}
