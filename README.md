# NAVARIT Portfolio

Game-inspired personal portfolio for **Navarit Rodsamrit** — Application Support Engineer at Gosoft · CP ALL.

Visual direction leans into competitive-game marketing sites: dark atmosphere, sharp clipped CTAs, condensed display type, and high-contrast red accents.

The site has a small CMS: projects are blog posts written in a rich-text editor, and the Home, About, Skills and Contact pages can be rearranged by drag and drop. Without a database the site still works, using the content in `src/data/content.ts`.

## Stack

- Vite + React + TypeScript, React Router, Framer Motion
- Custom CSS (Oswald + Barlow)
- Supabase (Postgres, Auth magic link, Storage) + TanStack Query
- Tiptap (post editor), Puck (page builder), dnd-kit (post ordering)
- Vitest, oxlint

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run lint` | oxlint |
| `npm run build` | Type-check and build to `dist/` |
| `npm test` | Unit tests (Vitest) |
| `npm run migrate:projects` | Copy the projects in `content.ts` into Supabase (`-- --dry-run` to check first) |

Run `npm run lint` and `npm run build` before every push.

## Set up Supabase

Full walkthrough (in Thai): [docs/SETUP.md](docs/SETUP.md). In short:

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_ADMIN_EMAIL`. `SUPABASE_SERVICE_ROLE_KEY` is only for the migration script; never expose it to the browser or commit it.
3. Run [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) in the SQL editor. It creates `posts`, `pages`, `admins`, the row-level security policies and the public `media` bucket.
4. Add your e-mail: `insert into public.admins (email) values ('you@example.com');`
5. In Auth → URL configuration, add `http://localhost:5173/admin` and your production `/admin` URL as redirect URLs.
6. Optional: `npm run migrate:projects` to move the existing projects into the database.

## Using the admin

Open `/admin`, enter the admin e-mail and click the magic link.

**Posts** (`/admin/posts`)

- Drag rows to set the order on `/projects`; filter by draft or published.
- The editor autosaves 3 seconds after you stop typing. It has headings, lists, links, code blocks with syntax highlighting, and images (drop, paste or upload).
- Publish, unpublish, or preview a draft at `/projects/<slug>?preview=1`.

**Pages** (`/admin/pages`)

- Home, About, Skills and Contact. Until a layout is published, the public page is the original one from the code.
- Drag blocks in from the left; click a block to edit it on the right. **Columns** holds other blocks.
- **Save draft** keeps your changes private, **Publish** puts them live, **Discard draft** goes back to the published version.
- To return a page to its original, coded version: `delete from public.pages where slug = 'home';`

| Posts | Post editor |
|---|---|
| ![Posts list](docs/screenshots/admin-posts.webp) | ![Post editor](docs/screenshots/admin-post-editor.webp) |
| **Pages** | **Page builder** |
| ![Pages list](docs/screenshots/admin-pages.webp) | ![Page builder](docs/screenshots/admin-page-editor.webp) |

## Deploy

It is a single-page app, so every path must serve `index.html`. Both are included:

- Vercel: [`vercel.json`](vercel.json) (rewrites, and `noindex` on `/admin`)
- Netlify: [`public/_redirects`](public/_redirects) and [`public/_headers`](public/_headers)

Set the `VITE_*` variables in the host's environment settings.

## Content

Profile, experience, skills, certifications and the inner-page headers live in `src/data/content.ts`. Projects and page layouts live in Supabase once it is set up, and fall back to `content.ts` when it is not.

## Docs

- [docs/SETUP.md](docs/SETUP.md) — Supabase and admin setup
- [docs/DECISIONS.md](docs/DECISIONS.md) — choices made where the spec was silent
