import PageHero from '../components/PageHero'
import PostList from '../components/PostList'
import { topics } from '../data/content'
import { usePublishedPosts } from '../lib/queries'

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
      <PostList posts={posts} />
    </main>
  )
}
