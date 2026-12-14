import { Reveal, SectionReveal } from './motion'
import SmartLink from './SmartLink'

export type Tone = 'red' | 'dark' | 'cream'

export type TopicBannerProps = {
  code: string
  title: string
  blurb: string
  cta: string
  href: string
  /** Resolved image URL. */
  image?: string
  tone: Tone
  flip: boolean
}

/** Anchor id for a banner: the first path segment of its link ("/about" → "about"). */
function anchorFor(href: string) {
  return href.startsWith('/') ? href.split('/')[1] || undefined : undefined
}

/** Valorant agents-style banner — cartoon on one side, copy + CTA on the other. */
export default function TopicBanner({ code, title, blurb, cta, href, image, tone, flip }: TopicBannerProps) {
  return (
    <SectionReveal
      id={anchorFor(href)}
      className={`topic-banner topic-banner--${tone}${flip ? ' topic-banner--flip' : ''}`}
    >
      <div className="topic-banner__art" aria-hidden>
        {image && <img src={image} alt="" loading="lazy" />}
      </div>
      <div className="topic-banner__copy">
        <Reveal drift={flip ? 'left' : 'right'} className="topic-banner__stack">
          <p className="topic-banner__code">{code}</p>
          <h2 className="topic-banner__title">{title}</h2>
          <p className="topic-banner__blurb">{blurb}</p>
          {cta && (
            <SmartLink className={tone === 'cream' ? 'btn btn--dark' : 'btn btn--ghost-dark'} href={href}>
              {cta}
            </SmartLink>
          )}
        </Reveal>
      </div>
    </SectionReveal>
  )
}
