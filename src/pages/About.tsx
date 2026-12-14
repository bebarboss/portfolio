import PageHero from '../components/PageHero'
import AboutSection from '../components/AboutSection'
import { pageHeroes } from '../data/content'
import { usePuckPage } from '../blocks/usePuckPage'
import { siteAssets } from '../lib/assets'

const hero = pageHeroes.about

/** The original /about page: shown until a layout is published, or if it fails. */
export function ClassicAbout() {
  return (
    <main>
      <PageHero eyebrow={hero.eyebrow} title={hero.title} lead={hero.lead} image={siteAssets[`topic${hero.href}`]} />
      <AboutSection />
    </main>
  )
}

export default function About() {
  return usePuckPage('about', ClassicAbout)
}
