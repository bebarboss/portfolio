import PageHero from '../components/PageHero'
import SkillsSection from '../components/SkillsSection'
import { pageHeroes } from '../data/content'
import { usePuckPage } from '../blocks/usePuckPage'
import { siteAssets } from '../lib/assets'

const hero = pageHeroes.skills

/** The original /skills page: shown until a layout is published, or if it fails. */
export function ClassicSkills() {
  return (
    <main>
      <PageHero eyebrow={hero.eyebrow} title={hero.title} lead={hero.lead} image={siteAssets[`topic${hero.href}`]} />
      <SkillsSection />
    </main>
  )
}

export default function Skills() {
  return usePuckPage('skills', ClassicSkills)
}
