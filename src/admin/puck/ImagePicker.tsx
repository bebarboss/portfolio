import { ASSET_PREFIX, resolveImage, siteAssets } from '../../lib/assets'
import { uploadImage } from '../../lib/upload'
import ImageField from '../ImageField'
import { usePageSlug } from './context'

type Props = {
  id: string
  label: string
  value: string | undefined
  onChange: (value: string) => void
}

/** Puck field: upload to Storage, paste a URL, or pick a built-in site image. */
export default function ImagePicker({ id, label, value, onChange }: Props) {
  const slug = usePageSlug()
  const current = value ?? ''

  return (
    <div className="puck-field">
      <ImageField
        label={label}
        value={current || null}
        preview={resolveImage(current)}
        onChange={(url) => onChange(url ?? '')}
        upload={(file) => uploadImage(file, `pages/${slug}`)}
      >
        <label className="admin-field puck-field__url" htmlFor={`${id}-url`}>
          <span>URL</span>
          <input
            id={`${id}-url`}
            type="url"
            placeholder="https://…"
            value={current.startsWith(ASSET_PREFIX) ? '' : current}
            onChange={(e) => onChange(e.target.value.trim())}
          />
        </label>
        <div className="puck-field__assets" role="group" aria-label="รูปในเว็บ">
          {Object.entries(siteAssets).map(([key, url]) => {
            const ref = `${ASSET_PREFIX}${key}`
            return (
              <button
                key={key}
                type="button"
                title={key}
                aria-pressed={current === ref}
                className={current === ref ? 'is-active' : undefined}
                onClick={() => onChange(ref)}
              >
                <img src={url} alt={key} />
              </button>
            )
          })}
        </div>
      </ImageField>
    </div>
  )
}
