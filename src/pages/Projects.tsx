import PageHero from '../components/PageHero'
import ProjectCard, { ProjectCardSkeleton } from '../components/ProjectCard'
import { Reveal, ScrollBox, SectionReveal } from '../components/motion'
import { topics } from '../data/content'
import { usePublishedPosts } from '../lib/queries'
import '../styles/cms.css'

const topic = topics.find((t) => t.href === '/projects')!

export default function Projects() {
  const { data: posts } = usePublishedPosts()

  return (
    <main>
      <PageHero
        eyebrow="// Missions"
        title="Projects"
        lead="Automation, OCR, ETL, computer vision, and RAG — builds that cut friction and surface signal."
        image={topic.image}
      />
      {posts ? (
        <SectionReveal className="section projects">
          <div className="section__inner">
            <div className="project-list">
              {posts.map((post, i) => (
                <Reveal
                  key={post.slug}
                  drift={i % 2 === 0 ? 'left' : 'right'}
                  delay={(i % 2) * 0.06}
                >
                  <ScrollBox from={70} to={-50}>
                    <ProjectCard post={post} />
                  </ScrollBox>
                </Reveal>
              ))}
            </div>
          </div>
        </SectionReveal>
      ) : (
        // Plain section while loading: SectionReveal mounts with the real cards so they animate in.
        <section className="section projects" aria-busy="true">
          <div className="section__inner">
            <div className="project-list">
              {[0, 1, 2].map((i) => (
                <ProjectCardSkeleton key={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
