import PageHero from '../components/PageHero'
import ContactSection from '../components/ContactSection'
import { pageHeroes } from '../data/content'
import { usePuckPage } from '../blocks/usePuckPage'
import { siteAssets } from '../lib/assets'

const hero = pageHeroes.contact

/** The original /contact page: shown until a layout is published, or if it fails. */
export function ClassicContact() {
  return (
    <main>
      <PageHero eyebrow={hero.eyebrow} title={hero.title} lead={hero.lead} image={siteAssets[`topic${hero.href}`]} />
      <ContactSection />
    </main>
  )
}

export default function Contact() {
  return usePuckPage('contact', ClassicContact)
}
