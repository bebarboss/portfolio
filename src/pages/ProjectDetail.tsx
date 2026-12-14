import { Link, useParams, useSearchParams } from 'react-router-dom'
import PostContent from '../components/PostContent'
import { Reveal, SectionReveal } from '../components/motion'
import { usePost } from '../lib/queries'
import { useDocumentMeta } from '../lib/useDocumentMeta'
import '../styles/cms.css'
import NotFound from './NotFound'

export default function ProjectDetail() {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const preview = params.get('preview') === '1'
  const { data: post, isPending } = usePost(slug, preview)

  useDocumentMeta(post ? `${post.title} · NAVARIT` : null, post?.blurb)

  if (isPending) {
    return <ArticleSkeleton />
  }

  if (!post) {
    return <NotFound />
  }

  return (
    <main className="article-page">
      <SectionReveal className="article">
        <Reveal>
          <header className="article__header">
            <Link className="article__back" to="/#projects">
              ← กลับหน้าแรก
            </Link>
            {(post.code || post.status === 'draft') && (
              <p className="article__eyebrow">
                {post.code && `Mission ${post.code}`}
                {post.status === 'draft' && `${post.code ? ' · ' : ''}Draft preview`}
              </p>
            )}
            <h1 className="article__title">{post.title}</h1>
            {post.blurb && <p className="article__dek">{post.blurb}</p>}
            {post.stack.length > 0 && (
              <ul className="article__tags" aria-label="Stack">
                {post.stack.map((tech) => (
                  <li key={tech}>{tech}</li>
                ))}
              </ul>
            )}
          </header>
        </Reveal>

        {post.cover_url && (
          <Reveal delay={0.05}>
            <figure className="article__hero">
              <img src={post.cover_url} alt={`${post.title} preview`} />
            </figure>
          </Reveal>
        )}

        {post.workflow_url && (
          <Reveal delay={0.07}>
            <section className="article__workflow" aria-labelledby="workflow-heading">
              <h2 className="article__heading" id="workflow-heading">
                Workflow
              </h2>
              <figure className="article__workflow-frame">
                <img src={post.workflow_url} alt={`${post.title} workflow chart`} />
              </figure>
            </section>
          </Reveal>
        )}

        <Reveal delay={0.08}>
          <PostContent doc={post.content} />
        </Reveal>

        <Reveal delay={0.1}>
          <footer className="article__footer">
            <div className="article__footer-row">
              {post.repo_url && (
                <a className="btn btn--primary" href={post.repo_url} target="_blank" rel="noreferrer">
                  GitHub
                </a>
              )}
              {post.demo_url && (
                <a
                  className={`btn ${post.repo_url ? 'btn--ghost article__ghost' : 'btn--primary'}`}
                  href={post.demo_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Demo
                </a>
              )}
              <Link className="btn btn--ghost article__ghost" to="/projects">
                All Projects
              </Link>
            </div>
          </footer>
        </Reveal>
      </SectionReveal>
    </main>
  )
}

function ArticleSkeleton() {
  return (
    <main className="article-page" aria-busy="true">
      <div className="article article--skeleton">
        <div className="article__header">
          <span className="skeleton skeleton--line" style={{ width: '30%' }} />
          <span className="skeleton skeleton--title" />
          <span className="skeleton skeleton--line" />
          <span className="skeleton skeleton--line" style={{ width: '70%' }} />
        </div>
        <span className="skeleton skeleton--media" />
      </div>
    </main>
  )
}
