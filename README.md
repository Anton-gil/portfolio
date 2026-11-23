# Anton Gilchrist's portfolio

A portfolio you scroll down through like a descent into the earth: summit, plateau, plains, stone, caves, the deep and a lava underworld, with a small interactive mascot along for the ride. Projects, positions, research and LinkedIn posts sit in rows that scroll sideways. There's a private editor for projects and an API that automations can post to.

Built with [Astro](https://astro.build). The public page is plain HTML and CSS plus about 7 KB of script (gzipped), with no framework and no 3D. All block textures are painted in code at load, so the site ships no image files.

Visitors can open Settings to choose the graphics level. Fancy adds particles, light rays, glow, blur and parallax. Fast turns those off for slower phones. Auto picks Fast on weak devices, and also drops to Fast if the first couple of seconds run below about 33 frames a second.

## Run it locally

```bash
npm install
npm run setup
npm run dev
```

Then open http://localhost:4321.

- `npm run setup` writes `.env` with a random session secret and editor password. The password is `ADMIN_PASSWORD` in that file.
- With no Supabase settings, everything is stored in `data/db.json`, which is created from `data/seed.json` on first run. Delete `data/db.json` to reset to the starter projects.

### If the build says "Cannot find native binding"

Some Windows PCs block Astro's native files (Smart App Control or another Application Control policy), and which file gets blocked can change after an install. Run this once after every `npm install` to add the WebAssembly builds of Astro's compiler and Markdown processor:

```bash
npm run fix:compiler
```

## What lives where

| What | Where |
| --- | --- |
| About text, skills, positions, research, hackathons, contact links | `src/data/profile.ts` |
| Projects and posts | The editor at `/admin`, or the API |
| The layers, their order, depth labels and scenery | `src/pages/index.astro` |
| Colours, sky phases, scenery styles | `src/styles/base.css`, `src/styles/site.css` |
| The 3D shader world (Fancy graphics) | `src/scripts/world.ts` |
| Painted block textures for Fast graphics | `src/scripts/textures.ts` |
| Snow, pollen, spores and embers | `src/scripts/particles.ts` |
| Depth meter, sideways rows, settings, command menu | `src/scripts/app.ts` |
| The mascot's drawing | `src/components/Pet.astro` |
| The mascot's behaviour | `src/scripts/pet.ts` |

## The editor

Go to `/admin` and sign in with the password from `.env`.

- **Projects:** add, edit, reorder, hide and delete. Each project has a block colour, which is the colour of its block in the landscape.
- **Posts:** see what the automation has sent, and add or remove posts by hand.
- **API:** create tokens for automations and revoke them. A token is shown once, when it is created. Only a hash of it is stored.

## The API

Reading is public. Writing needs a token in an `Authorization: Bearer <token>` header.

| Request | Permission | What it does |
| --- | --- | --- |
| `GET /api/projects` | none | Visible projects |
| `GET /api/projects?all=1` | `read:all` | Hidden projects too |
| `POST /api/projects` | `projects:write` | Add a project |
| `PATCH /api/projects/:id` | `projects:write` | Change any fields of a project |
| `DELETE /api/projects/:id` | `projects:write` | Remove a project |
| `POST /api/projects/reorder` | `projects:write` | Body `{ "ids": [...] }` in the new order |
| `POST /api/upload` | `projects:write` | Body is the image itself (PNG, JPEG, WebP or AVIF, 2 MB or smaller). Returns `{ "url" }` |
| `GET /api/posts` | none | Latest posts |
| `POST /api/posts` | `posts:write` | Add a post, or update the one with the same `url` |
| `DELETE /api/posts/:id` | `posts:write` | Remove a post |

The LinkedIn automation only needs a token with the posts permission:

```bash
curl -X POST https://your-site.example/api/posts \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.linkedin.com/posts/...","text":"Post text","posted_at":"2026-11-15"}'
```

Project fields: `title` (required), `tagline`, `description`, `tags` (list), `year`, `link`, `repo`, `image`, `color` (`#RRGGBB`), `hidden`.

## Put it online

Vercel's servers can't write files, so the live site stores its data in Supabase. Both have free plans.

1. Create a Supabase project. In its SQL editor, run `supabase/schema.sql`.
2. Push this folder to a GitHub repository and import it in Vercel.
3. In Vercel, add these environment variables:
   - `SESSION_SECRET`: a long random string (32 characters or more)
   - `ADMIN_PASSWORD`: the editor password
   - `SUPABASE_URL`: from Supabase, under Project Settings, API
   - `SUPABASE_SERVICE_ROLE_KEY`: the `service_role` key from the same page. Keep it secret. It is only used on the server.
4. Deploy, sign in at `/admin`, and create a token with the projects permission.
5. Copy the starter projects to the live site:

```bash
PORTFOLIO_TOKEN=your_token node scripts/seed.mjs https://your-site.vercel.app
```

The public page is cached for a minute, so an edit can take that long to show up.

## Search engines and AI search

The page is rendered on the server, so Google and AI crawlers read all of its text. On top of that the site serves:

- `/robots.txt`: lets Google and the AI crawlers (ChatGPT, Claude, Perplexity, Gemini and others) in, keeps them out of `/admin` and `/api`, and points to the sitemap.
- `/sitemap.xml`: the page and the CV, dated by the latest project change.
- `/llms.txt`: a plain-text summary for AI assistants, built live from the profile and projects.
- Structured data (schema.org `Person` and `ProfilePage`) with his roles, skills, college and links, plus title, description, canonical and share-image tags.
- `/og.png`: the image shown when the link is shared. Regenerate it with `node scripts/og-image.mjs`.

After deploying:

1. Set `SITE_URL` in Vercel to the live address (for example `https://antongilchrist.dev`), so every link points to the real domain.
2. Add the site to [Google Search Console](https://search.google.com/search-console), verify it (put the code in `GOOGLE_SITE_VERIFICATION`), and submit `/sitemap.xml`.
3. Link the portfolio from his LinkedIn and GitHub profiles. Links from those pages are what make search engines find and trust it fastest.

Indexing usually takes a few days to a few weeks, and no setup can guarantee a ranking.

## CV and social links

- The CV buttons serve `public/cv/Anton_Gilchrist_CV.pdf`, a copy of his CV with the phone number taken out. Replace that file to update it.
- YouTube and Instagram buttons appear once their links are filled in under `links` in `src/data/profile.ts`.

## Notes

- The Supabase path has not been run against a real Supabase project yet. The local file store is the one that has been tested.
- The phone number from the CV is left off the site on purpose. Add it in `src/data/profile.ts` and `src/pages/index.astro` if it should be public.
- The sky follows the time in Chennai. The command menu (press `/`) can pin it to day, dusk or night for that browser.
