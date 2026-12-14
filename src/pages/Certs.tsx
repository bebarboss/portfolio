import CertsSection from '../components/CertsSection'
import PageHero from '../components/PageHero'
import { topics } from '../data/content'

const topic = topics.find((t) => t.href === '/certs')!

export default function Certs() {
  return (
    <main>
      <PageHero
        eyebrow="// Unlocks"
        title="Certifications"
        lead="Bootcamps and credentials across AI/ML, data engineering, and Python."
        image={topic.image}
      />
      <CertsSection />
    </main>
  )
}
