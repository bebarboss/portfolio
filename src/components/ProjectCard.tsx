import { Link } from 'react-router-dom'
import type { Post } from '../lib/types'

/** The `.project` card used on /projects (and by the LatestPosts block). */
export default function ProjectCard({ post }: { post: Post }) {
  return (
    <Link className="project" to={`/projects/${post.slug}`}>
      <div className="project__media">
        {post.cover_url && (
          <img src={post.cover_url} alt={`${post.title} preview`} loading="lazy" />
        )}
        {post.code && <span className="project__code">{post.code}</span>}
      </div>
      <div className="project__main">
        <h2 className="project__name">{post.title}</h2>
        {post.blurb && <p className="project__blurb">{post.blurb}</p>}
        <ul className="project__stack">
          {post.stack.map((tech) => (
            <li className="chip" key={tech}>
              {tech}
            </li>
          ))}
        </ul>
        <span className="project__link">Details</span>
      </div>
    </Link>
  )
}

export function ProjectCardSkeleton() {
  return (
    <div className="project project--skeleton" aria-hidden="true">
      <div className="project__media" />
      <div className="project__main">
        <span className="skeleton skeleton--title" />
        <span className="skeleton skeleton--line" />
        <span className="skeleton skeleton--line" style={{ width: '60%' }} />
      </div>
    </div>
  )
}
