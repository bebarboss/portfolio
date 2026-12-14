import PageHero from '../components/PageHero'
import SkillsSection from '../components/SkillsSection'
import { topics } from '../data/content'

const topic = topics.find((t) => t.href === '/skills')!

export default function Skills() {
  return (
    <main>
      <PageHero
        eyebrow="// Arsenal"
        title="Skills"
        lead="Data engineering stack, support tooling, and the languages that keep systems moving."
        image={topic.image}
      />
      <SkillsSection />
    </main>
  )
}
