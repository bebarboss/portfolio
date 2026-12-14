import type { Post } from '../lib/types'
import ProjectCard, { ProjectCardSkeleton } from './ProjectCard'
import { Reveal, ScrollBox, SectionReveal } from './motion'
import '../styles/cms.css'

export type PostListLayout = 'grid' | 'list'

/**
 * `.project` cards in a section. Shows skeletons until `posts` arrives; the
 * animated section mounts together with the real cards so they reveal.
 */
export default function PostList({
  posts,
  heading,
  layout = 'grid',
  skeletons = 3,
}: {
  posts: Post[] | undefined
  heading?: string
  layout?: PostListLayout
  skeletons?: number
}) {
  const listClass = layout === 'list' ? 'project-list project-list--single' : 'project-list'
  const title = heading ? <h2 className="section__title">{heading}</h2> : null

  if (!posts) {
    return (
      <section className="section projects" aria-busy="true">
        <div className="section__inner">
          {title}
          <div className={listClass}>
            {Array.from({ length: skeletons }, (_, i) => (
              <ProjectCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <SectionReveal className="section projects">
      <div className="section__inner">
        {title}
        <div className={listClass}>
          {posts.map((post, i) => (
            <Reveal key={post.slug} drift={i % 2 === 0 ? 'left' : 'right'} delay={(i % 2) * 0.06}>
              <ScrollBox from={70} to={-50}>
                <ProjectCard post={post} />
              </ScrollBox>
            </Reveal>
          ))}
        </div>
      </div>
    </SectionReveal>
  )
}
