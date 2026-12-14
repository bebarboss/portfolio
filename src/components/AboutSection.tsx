import { Link } from 'react-router-dom'
import { Reveal, ScrollBox, SectionReveal } from './motion'
import { aboutStats, profile } from '../data/content'

export type AboutStat = { value: string; label: string }

/** The story, facts, photo, stats and album from /about; text comes from content.ts. */
export default function AboutSection({
  stats = aboutStats,
  showGallery = true,
}: {
  stats?: AboutStat[]
  showGallery?: boolean
}) {
  return (
    <SectionReveal className="section about">
      <div className="section__inner">
        <div className="about__grid">
          <Reveal drift="left">
            <ScrollBox from={40} to={-24}>
              <div className="about__copy">
                {profile.story.map((paragraph) => (
                  <p className="section__lead" key={paragraph}>
                    {paragraph}
                  </p>
                ))}
                <ul className="about__facts">
                  {profile.facts.map((fact) => (
                    <li key={fact.label}>
                      <span>{fact.label}</span>
                      <strong>{fact.value}</strong>
                    </li>
                  ))}
                </ul>
                <div className="about__links">
                  <a className="btn btn--primary" href={profile.links.resume} target="_blank" rel="noreferrer">
                    Resume
                  </a>
                  <a className="btn btn--ghost" href={profile.links.photos} target="_blank" rel="noreferrer">
                    Facebook photos
                  </a>
                  <Link className="btn btn--ghost" to="/experience">
                    Experience
                  </Link>
                </div>
              </div>
            </ScrollBox>
          </Reveal>
          <Reveal drift="right" delay={0.08}>
            <ScrollBox from={64} to={-40}>
              <div className="about__side">
                <div className="about__photo">
                  <img src={profile.avatar} alt={profile.name} />
                </div>
                <div className="about__stats">
                  {stats.map((stat, i) => (
                    <div className="stat" key={i}>
                      <div className="stat__value">{stat.value}</div>
                      <div className="stat__label">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollBox>
          </Reveal>
        </div>

        {showGallery && (
          <div className="about__gallery">
            <h2>From the album</h2>
            <div className="about__shots">
              {profile.photos.map((photo) => (
                <figure key={photo.alt}>
                  <img src={photo.src} alt={photo.alt} />
                </figure>
              ))}
            </div>
          </div>
        )}
      </div>
    </SectionReveal>
  )
}
