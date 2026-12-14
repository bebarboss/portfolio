import type { ComponentConfig, Config, Slot } from '@puckeditor/core'
import type { ReactNode } from 'react'
import AboutSection, { type AboutStat } from '../components/AboutSection'
import CertsSection from '../components/CertsSection'
import ContactSection from '../components/ContactSection'
import FeaturedSpotlight from '../components/FeaturedSpotlight'
import HomeHero from '../components/HomeHero'
import PageHero from '../components/PageHero'
import PostContent from '../components/PostContent'
import PostList, { type PostListLayout } from '../components/PostList'
import SkillsSection from '../components/SkillsSection'
import SmartLink from '../components/SmartLink'
import TopicBanner, { type Tone } from '../components/TopicBanner'
import { aboutStats, profile, topics } from '../data/content'
import { assetRef, resolveImage } from '../lib/assets'
import { EditingContext } from '../lib/editing'
import { usePublishedPosts } from '../lib/queries'
import { emptyDoc, type TiptapDoc } from '../lib/tiptap'
import { imageField, richTextField } from './fields'
import '../styles/blocks.css'

// Only type imports come from Puck here: this file is part of the public bundle
// (pages render it with the lightweight `@puckeditor/core/rsc` Render).

export type HeroBlock = {
  kicker: string
  brand: string
  tagline: string
  ctaLabel: string
  ctaHref: string
  image: string
}

export type TopicBannerBlock = {
  code: string
  title: string
  blurb: string
  cta: string
  href: string
  image: string
  tone: Tone
  flip: boolean
}

export type SpotlightItemBlock = {
  code: string
  eyebrow: string
  title: string
  blurb: string
  cta: string
  href: string
  image: string
}

export type FeaturedSpotlightBlock = { items: SpotlightItemBlock[]; intervalMs: number }
export type PageHeroBlock = { eyebrow: string; title: string; lead: string; image: string }
export type LatestPostsBlock = { heading: string; limit: number; layout: PostListLayout }
export type RichTextBlock = { content: TiptapDoc }
export type ImageWidth = 'full' | 'wide' | 'narrow'
export type ImageBlock = { src: string; alt: string; caption: string; width: ImageWidth }
export type Gap = 'sm' | 'md' | 'lg'
export type ColumnsBlock = { columns: 2 | 3; gap: Gap; col1: Slot; col2: Slot; col3: Slot }
export type ButtonVariant = 'primary' | 'ghost' | 'dark'
export type ButtonBlock = {
  label: string
  href: string
  variant: ButtonVariant
  align: 'left' | 'center' | 'right'
}
export type SpacerBlock = { size: 'sm' | 'md' | 'lg' | 'xl' }
export type HeadingBlock = { heading: string }
export type AboutBlock = { stats: AboutStat[]; showGallery: boolean }
export type ContactBlock = Record<string, unknown>

export type Blocks = {
  Hero: HeroBlock
  TopicBanner: TopicBannerBlock
  FeaturedSpotlight: FeaturedSpotlightBlock
  PageHero: PageHeroBlock
  LatestPosts: LatestPostsBlock
  RichText: RichTextBlock
  Image: ImageBlock
  Columns: ColumnsBlock
  Button: ButtonBlock
  Spacer: SpacerBlock
  Skills: HeadingBlock
  Certs: HeadingBlock
  About: AboutBlock
  Contact: ContactBlock
}

export type BlocksConfig = Config<Blocks>

/** Provide `puck.isEditing` to the shared components (parallax, reveal and autoplay stop while editing). */
function Editing({ on, children }: { on: boolean; children: ReactNode }) {
  return <EditingContext.Provider value={on}>{children}</EditingContext.Provider>
}

const text = (label: string) => ({ type: 'text' as const, label })
const textarea = (label: string) => ({ type: 'textarea' as const, label })
const options = <T extends string | number | boolean>(...pairs: [T, string][]) =>
  pairs.map(([value, label]) => ({ value, label }))

const toneField = {
  type: 'radio' as const,
  label: 'Tone',
  options: options<Tone>(['red', 'Red'], ['dark', 'Dark'], ['cream', 'Cream']),
}

const defaultTopic = topics[0]

function LatestPosts({ heading, limit, layout }: LatestPostsBlock) {
  const count = Math.min(12, Math.max(1, Math.round(Number(limit) || 3)))
  const { data } = usePublishedPosts(count)
  return <PostList posts={data} heading={heading} layout={layout} skeletons={Math.min(count, 4)} />
}

const Hero: ComponentConfig<HeroBlock> = {
  label: 'Hero',
  fields: {
    kicker: text('Kicker'),
    brand: text('Brand'),
    tagline: textarea('Tagline'),
    ctaLabel: text('CTA label'),
    ctaHref: text('CTA link'),
    image: imageField('Image'),
  },
  defaultProps: {
    kicker: `${profile.role} · ${profile.company}`,
    brand: profile.brand,
    tagline: profile.tagline,
    ctaLabel: 'เพิ่มเติม',
    ctaHref: '/about',
    image: assetRef(`topic${defaultTopic.href}`),
  },
  render: ({ puck, image, ...props }) => (
    <Editing on={puck.isEditing}>
      <HomeHero {...props} image={resolveImage(image)} />
    </Editing>
  ),
}

const TopicBannerConfig: ComponentConfig<TopicBannerBlock> = {
  label: 'Topic banner',
  fields: {
    code: text('Code'),
    title: text('Title'),
    blurb: textarea('Blurb'),
    cta: text('CTA label'),
    href: text('Link'),
    image: imageField('Image'),
    tone: toneField,
    flip: {
      type: 'radio',
      label: 'Image side',
      options: options<boolean>([false, 'Left'], [true, 'Right']),
    },
  },
  defaultProps: {
    code: defaultTopic.code,
    title: defaultTopic.title,
    blurb: defaultTopic.blurb,
    cta: defaultTopic.cta,
    href: defaultTopic.href,
    image: assetRef(`topic${defaultTopic.href}`),
    tone: 'red',
    flip: false,
  },
  render: ({ puck, image, ...props }) => (
    <Editing on={puck.isEditing}>
      <TopicBanner {...props} image={resolveImage(image)} />
    </Editing>
  ),
}

const spotlightItems = (): SpotlightItemBlock[] =>
  topics.map((t) => ({
    code: t.code,
    eyebrow: t.eyebrow,
    title: t.title,
    blurb: t.blurb,
    cta: t.cta,
    href: t.href,
    image: assetRef(`topic${t.href}`),
  }))

const FeaturedSpotlightConfig: ComponentConfig<FeaturedSpotlightBlock> = {
  label: 'Featured spotlight',
  fields: {
    items: {
      type: 'array',
      label: 'Slides',
      arrayFields: {
        code: text('Code'),
        eyebrow: text('Eyebrow'),
        title: text('Title'),
        blurb: textarea('Blurb'),
        cta: text('CTA label'),
        href: text('Link'),
        image: imageField('Image'),
      },
      defaultItemProps: {
        code: '',
        eyebrow: '',
        title: 'New slide',
        blurb: '',
        cta: 'ดูรายละเอียด',
        href: '/',
        image: '',
      },
      getItemSummary: (item) => item.title || 'Slide',
    },
    intervalMs: { type: 'number', label: 'Interval (ms)', min: 1500, step: 500 },
  },
  defaultProps: { items: spotlightItems(), intervalMs: 5500 },
  render: ({ puck, items, intervalMs }) => (
    <Editing on={puck.isEditing}>
      <FeaturedSpotlight
        items={(items ?? []).map((item) => ({ ...item, image: resolveImage(item.image) }))}
        intervalMs={intervalMs}
      />
    </Editing>
  ),
}

const PageHeroConfig: ComponentConfig<PageHeroBlock> = {
  label: 'Page hero',
  fields: {
    eyebrow: text('Eyebrow'),
    title: text('Title'),
    lead: textarea('Lead'),
    image: imageField('Background image'),
  },
  defaultProps: {
    eyebrow: '// Section',
    title: 'Title',
    lead: 'A short introduction to this page.',
    image: '',
  },
  render: ({ puck, image, ...props }) => (
    <Editing on={puck.isEditing}>
      <PageHero {...props} image={resolveImage(image)} />
    </Editing>
  ),
}

const LatestPostsConfig: ComponentConfig<LatestPostsBlock> = {
  label: 'Latest posts',
  fields: {
    heading: text('Heading'),
    limit: { type: 'number', label: 'Number of posts', min: 1, max: 12, step: 1 },
    layout: {
      type: 'radio',
      label: 'Layout',
      options: options<PostListLayout>(['grid', 'Grid'], ['list', 'List']),
    },
  },
  defaultProps: { heading: 'Latest projects', limit: 4, layout: 'grid' },
  render: ({ puck, ...props }) => (
    <Editing on={puck.isEditing}>
      <LatestPosts {...props} />
    </Editing>
  ),
}

const RichTextConfig: ComponentConfig<RichTextBlock> = {
  label: 'Rich text',
  fields: { content: richTextField('Content') },
  defaultProps: {
    content: {
      ...emptyDoc(),
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'เขียนข้อความที่นี่' }] }],
    },
  },
  render: ({ content }) => (
    <section className="section block-richtext">
      <PostContent doc={content} />
    </section>
  ),
}

const ImageConfig: ComponentConfig<ImageBlock> = {
  label: 'Image',
  fields: {
    src: imageField('Image'),
    alt: text('Alt text'),
    caption: text('Caption'),
    width: {
      type: 'radio',
      label: 'Width',
      options: options<ImageWidth>(['full', 'Full'], ['wide', 'Wide'], ['narrow', 'Narrow']),
    },
  },
  defaultProps: { src: '', alt: '', caption: '', width: 'wide' },
  render: ({ src, alt, caption, width }) => {
    const url = resolveImage(src)
    return (
      <figure className={`block-image block-image--${width}`}>
        <div className="block-image__frame">
          {url ? (
            <img src={url} alt={alt} loading="lazy" />
          ) : (
            <div className="block-image__empty">Image</div>
          )}
          {caption && <figcaption>{caption}</figcaption>}
        </div>
      </figure>
    )
  },
}

const ColumnsConfig: ComponentConfig<ColumnsBlock> = {
  label: 'Columns',
  fields: {
    columns: {
      type: 'radio',
      label: 'Columns',
      options: options<2 | 3>([2, '2'], [3, '3']),
    },
    gap: {
      type: 'radio',
      label: 'Gap',
      options: options<Gap>(['sm', 'S'], ['md', 'M'], ['lg', 'L']),
    },
    col1: { type: 'slot', label: 'Column 1', disallow: ['Hero'] },
    col2: { type: 'slot', label: 'Column 2', disallow: ['Hero'] },
    col3: { type: 'slot', label: 'Column 3', disallow: ['Hero'] },
  },
  defaultProps: { columns: 2, gap: 'md', col1: [], col2: [], col3: [] },
  render: ({ columns, gap, col1: Col1, col2: Col2, col3: Col3 }) => (
    <div className="section">
      <div className={`section__inner block-columns block-columns--${columns} block-columns--gap-${gap}`}>
        <Col1 className="block-columns__col" />
        <Col2 className="block-columns__col" />
        {columns === 3 && <Col3 className="block-columns__col" />}
      </div>
    </div>
  ),
}

const ButtonConfig: ComponentConfig<ButtonBlock> = {
  label: 'Button',
  fields: {
    label: text('Label'),
    href: text('Link'),
    variant: {
      type: 'radio',
      label: 'Style',
      options: options<ButtonVariant>(['primary', 'Primary'], ['ghost', 'Ghost'], ['dark', 'Dark']),
    },
    align: {
      type: 'radio',
      label: 'Align',
      options: options<ButtonBlock['align']>(['left', 'Left'], ['center', 'Center'], ['right', 'Right']),
    },
  },
  defaultProps: { label: 'ดูรายละเอียด', href: '/projects', variant: 'primary', align: 'left' },
  render: ({ label, href, variant, align }) => (
    <div className={`block-button block-button--${align}`}>
      <SmartLink className={`btn btn--${variant}`} href={href}>
        {label}
      </SmartLink>
    </div>
  ),
}

const SpacerConfig: ComponentConfig<SpacerBlock> = {
  label: 'Spacer',
  fields: {
    size: {
      type: 'radio',
      label: 'Size',
      options: options<SpacerBlock['size']>(['sm', 'S'], ['md', 'M'], ['lg', 'L'], ['xl', 'XL']),
    },
  },
  defaultProps: { size: 'md' },
  render: ({ size }) => <div className={`block-spacer block-spacer--${size}`} aria-hidden />,
}

const SkillsConfig: ComponentConfig<HeadingBlock> = {
  label: 'Skills',
  fields: { heading: text('Heading') },
  defaultProps: { heading: '' },
  render: ({ puck, heading }) => (
    <Editing on={puck.isEditing}>
      <SkillsSection heading={heading} />
    </Editing>
  ),
}

const CertsConfig: ComponentConfig<HeadingBlock> = {
  label: 'Certifications',
  fields: { heading: text('Heading') },
  defaultProps: { heading: '' },
  render: ({ heading }) => <CertsSection heading={heading} />,
}

const AboutConfig: ComponentConfig<AboutBlock> = {
  label: 'About',
  fields: {
    stats: {
      type: 'array',
      label: 'Stats',
      arrayFields: { value: text('Value'), label: text('Label') },
      defaultItemProps: { value: '00', label: 'Label' },
      getItemSummary: (item) => `${item.value} · ${item.label}`,
    },
    showGallery: {
      type: 'radio',
      label: 'Photo album',
      options: options<boolean>([true, 'Show'], [false, 'Hide']),
    },
  },
  defaultProps: { stats: aboutStats, showGallery: true },
  render: ({ puck, stats, showGallery }) => (
    <Editing on={puck.isEditing}>
      <AboutSection stats={stats ?? []} showGallery={showGallery} />
    </Editing>
  ),
}

const ContactConfig: ComponentConfig<ContactBlock> = {
  label: 'Contact',
  fields: {},
  defaultProps: {},
  render: ({ puck }) => (
    <Editing on={puck.isEditing}>
      <ContactSection />
    </Editing>
  ),
}

export const config: BlocksConfig = {
  categories: {
    hero: { title: 'Hero', components: ['Hero', 'PageHero', 'FeaturedSpotlight', 'TopicBanner'] },
    content: { title: 'Content', components: ['RichText', 'Image', 'Button', 'LatestPosts'] },
    layout: { title: 'Layout', components: ['Columns', 'Spacer'] },
    site: { title: 'Site data', components: ['About', 'Skills', 'Certs', 'Contact'] },
  },
  components: {
    Hero,
    TopicBanner: TopicBannerConfig,
    FeaturedSpotlight: FeaturedSpotlightConfig,
    PageHero: PageHeroConfig,
    LatestPosts: LatestPostsConfig,
    RichText: RichTextConfig,
    Image: ImageConfig,
    Columns: ColumnsConfig,
    Button: ButtonConfig,
    Spacer: SpacerConfig,
    Skills: SkillsConfig,
    Certs: CertsConfig,
    About: AboutConfig,
    Contact: ContactConfig,
  },
  root: {
    // No page-level settings (Puck's default root has a "title" field we don't use).
    fields: {},
    render: ({ children }) => <>{children}</>,
  },
}
