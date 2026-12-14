import SkillLogo from './SkillLogo'
import { Reveal, ScrollBox, SectionReveal } from './motion'
import { skillGroups } from '../data/content'

/** The skills grid from /skills; data comes from content.ts. */
export default function SkillsSection({ heading }: { heading?: string }) {
  return (
    <SectionReveal className="section skills">
      <div className="section__inner">
        {heading && <h2 className="section__title">{heading}</h2>}
        <div className="skill-grid">
          {skillGroups.map((group, i) => (
            <Reveal
              key={group.title}
              className="skill-grid__cell"
              drift={i % 2 === 0 ? 'left' : 'right'}
              delay={i * 0.05}
            >
              <ScrollBox className="skill-grid__cell" from={36} to={-18}>
                <div className="skill-panel">
                  <h2>{group.title}</h2>
                  <ul>
                    {group.items.map((item) => (
                      <li className="chip" key={item.name}>
                        <span className="chip__marks">
                          {item.logos.map((logo) => (
                            <SkillLogo key={logo} id={logo} />
                          ))}
                        </span>
                        {item.name}
                      </li>
                    ))}
                  </ul>
                </div>
              </ScrollBox>
            </Reveal>
          ))}
        </div>
      </div>
    </SectionReveal>
  )
}
