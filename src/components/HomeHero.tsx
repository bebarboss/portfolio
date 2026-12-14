import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ease, useStill } from './motion'
import SmartLink from './SmartLink'

export type HomeHeroProps = {
  kicker: string
  brand: string
  tagline: string
  ctaLabel: string
  ctaHref: string
  /** Resolved image URL. */
  image?: string
}

/** Full-screen home hero with scroll parallax (still in the editor). */
export default function HomeHero({ kicker, brand, tagline, ctaLabel, ctaHref, image }: HomeHeroProps) {
  const reduce = useStill()
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '18%'])
  const contentY = useTransform(scrollYProgress, [0, 1], ['0%', '22%'])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  return (
    <section className="valo-hero" id="top" ref={ref}>
      <div className="valo-hero__bg" aria-hidden>
        <motion.div
          className="valo-hero__it"
          style={reduce ? undefined : { y: bgY }}
        />
        <div className="valo-hero__circuit" />
        <motion.div
          className="valo-hero__agent-wrap"
          style={reduce ? undefined : { y: bgY }}
        >
          {image && <img src={image} alt="" className="valo-hero__agent" />}
        </motion.div>
      </div>

      <motion.div
        className="valo-hero__content"
        initial={reduce ? false : { opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, ease }}
        style={reduce ? undefined : { y: contentY, opacity: contentOpacity }}
      >
        <p className="valo-hero__kicker">{kicker}</p>
        <h1 className="valo-hero__brand">{brand}</h1>
        <p className="valo-hero__tag">{tagline}</p>
        {ctaLabel && (
          <SmartLink className="valo-cta" href={ctaHref}>
            <span>{ctaLabel}</span>
          </SmartLink>
        )}
      </motion.div>

      <a className="valo-hero__scroll" href="#about" aria-label="Scroll down">
        <span />
      </a>
    </section>
  )
}
