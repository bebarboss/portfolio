import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { safeUrl } from '../lib/safeUrl'

/** Router link for site paths, plain anchor for everything else; unsafe URLs render as text. */
export default function SmartLink({
  href,
  className,
  children,
}: {
  href: string
  className?: string
  children: ReactNode
}) {
  const url = safeUrl(href)
  if (!url) return <span className={className}>{children}</span>
  if (url.startsWith('/')) {
    return (
      <Link className={className} to={url}>
        {children}
      </Link>
    )
  }
  const external = /^https?:/i.test(url)
  return (
    <a
      className={className}
      href={url}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  )
}
