import HomeHero from '../components/HomeHero'
import TopicBanner from '../components/TopicBanner'
import { profile, topics } from '../data/content'
import { usePuckPage } from '../blocks/usePuckPage'

/** The original, hard-coded home page: used until a layout is published, or if it fails. */
export function ClassicHome() {
  return (
    <main className="home">
      <HomeHero
        kicker={`${profile.role} · ${profile.company}`}
        brand={profile.brand}
        tagline={profile.tagline}
        ctaLabel="เพิ่มเติม"
        ctaHref="/about"
        image={topics[0].image}
      />
      {topics.map((topic, i) => (
        <TopicBanner key={topic.href} {...topic} flip={i % 2 === 1} />
      ))}
    </main>
  )
}

export default function Home() {
  return usePuckPage('home', ClassicHome, 'home')
}
