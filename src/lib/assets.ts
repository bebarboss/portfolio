import { topics } from '../data/content'
import { safeUrl } from './safeUrl'

/**
 * Images bundled with the site, addressable from page data as `asset:<key>`.
 * Page data lives in the database, so it must not store Vite's hashed file
 * names, which change on every build.
 */
export const siteAssets: Record<string, string> = Object.fromEntries(
  topics.map((t) => [`topic${t.href}`, t.image]),
)

export const ASSET_PREFIX = 'asset:'

export function assetRef(key: string) {
  return `${ASSET_PREFIX}${key}`
}

/** Turn a stored image value (asset reference or URL) into something an <img> can load. */
export function resolveImage(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value) return undefined
  if (value.startsWith(ASSET_PREFIX)) return siteAssets[value.slice(ASSET_PREFIX.length)]
  return safeUrl(value, false)
}
