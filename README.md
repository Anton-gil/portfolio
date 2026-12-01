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
| About text, positions, research, hackathons, contact links | `src/data/profile.ts` |
| Skills (the inventory) | The editor at `/admin`, Skills tab. `src/data/profile.ts` holds the starting list |
| Which skills get a real logo | `src/lib/skill-icons.ts` |
| Projects and posts | The editor at `/admin`, or the API |
| The layers, their order, depth labels and scenery | `src/pages/index.astro` |
| Colours, sky phases, scenery styles | `src/styles/base.css`, `src/styles/site.css` |
| The 3D shader world (Fancy graphics) | `src/scripts/world.ts` |
| Painted block textures for Fast graphics | `src/scripts/textures.ts` |
| Snow, pollen, spores and embers | `src/scripts/particles.ts` |
| Depth meter, sideways rows, settings, command menu | `src/scripts/app.ts` |
| Milestone pop-ups | `src/scripts/achievements.ts` |
| Each project's own page | `src/pages/projects/[slug].astro`, `src/styles/project.css` |
| The mascot's drawing | `src/components/Pet.astro` |
| The mascot's behaviour | `src/scripts/pet.ts` |

## The editor

Go to `/admin` and sign in with the password from `.env`.

- **Projects:** add, edit, reorder, hide and delete. Each project has a block colour, which is the colour of its block in the landscape.
- **Posts:** paste links to LinkedIn posts, one per line, and the site copies each post's text, photos, date, likes and comments. Photos are copied into Supabase storage, because LinkedIn's photo links can stop working. **Refresh all** updates the counts. Posts must be public (visible to Anyone).
- **Visitors:** anonymous visit counts: where people are (city and network, from Cloudflare), where they came from, their device, how far down the page they got and what they opened (CV, email, profiles, projects). No cookies and no IP addresses are stored, and your own visits from a browser signed in to the editor aren't counted. Needs the `visits` table from `supabase/schema.sql`.
- **Background:** pick the default panorama, which is what the site opens on. Visitors can pick any other panorama in Settings, or switch the background back to the world. The panoramas are community shader panoramas from Modrinth, listed with their creators and licences in `src/data/panoramas.ts`, and the site credits whichever one is showing.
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
| `POST /api/posts/import` | `posts:write` | Body `{ "url": "<LinkedIn post link>" }`. Copies a public post's text, photos, date and counts, or refreshes it |
| `POST /api/posts` | `posts:write` | Add a post by hand, or update the one with the same `url` |
| `DELETE /api/posts/:id` | `posts:write` | Remove a post |

An automation (Zapier, Make, n8n) only needs a token with the posts permission and the new post's link:

```bash
curl -X POST https://your-site.example/api/posts/import \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://www.linkedin.com/posts/..."}'
```

Post fields for `POST /api/posts`: `url` and `text` (or at least one image), `images` (list of image links), `likes`, `comments`, `shared` (`{ "author", "text" }` for a repost), `posted_at`.

Project fields: `title` (required), `tagline`, `description`, `tags` (list), `year`, `link`, `repo`, `image`, `color` (`#RRGGBB`), `hidden`.

## Put it online (Cloudflare)

The site runs on Cloudflare Workers, which have no disk, so the live site keeps its projects, posts and tokens in Supabase. Both have free plans.

1. Create a Supabase project. In its SQL editor, run `supabase/schema.sql`. Run it again after updating the site: it is safe to repeat and brings older tables up to date.
2. Push this folder to a GitHub repository.
3. In the Cloudflare dashboard, open **Workers & Pages**, choose **Create**, then **Import a repository**, and pick the repository. Use these build settings:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Root directory: leave empty (or this folder, if the repository holds more than the site)

   This is a Worker with static assets, which is what Cloudflare now recommends over a Pages project. The Astro adapter writes the Worker's settings to `dist/server/wrangler.json` during the build, and `wrangler deploy` picks them up on its own. The settings that stay the same between builds are in `wrangler.jsonc`.
4. Under the Worker's **Settings**, then **Variables and Secrets**, add these as secrets:
   - `SESSION_SECRET`: a long random string (32 characters or more)
   - `ADMIN_PASSWORD`: the editor password
   - `SUPABASE_URL`: from Supabase, under Project Settings, API
   - `SUPABASE_SERVICE_ROLE_KEY`: the `service_role` key from the same page. Keep it secret. It is only used on the server.
   - `SITE_URL`: the live address, for example `https://anton-portfolio.your-name.workers.dev` or your own domain

   `SITE_URL` is also read while building, for canonical links. Add it under **Build**, then **Variables and secrets**, as well.
5. Deploy again so the secrets take effect, sign in at `/admin`, and create a token with the projects permission.
6. Copy the starter projects to the live site:

```bash
PORTFOLIO_TOKEN=your_token node scripts/seed.mjs https://your-live-address
```

7. For visitor numbers, open the Worker's **Metrics**, or turn on **Web Analytics** for the site in the Cloudflare dashboard. It counts visits without cookies, so no consent banner is needed.

To deploy from your own computer instead: `npx wrangler login`, then `npm run deploy`.

`npm run dev` keeps running on Node with the local JSON store, so it doesn't need Cloudflare's runtime. The public page is cached for a minute, so an edit can take that long to show up.

## Search engines and AI search

The page is rendered on the server, so Google and AI crawlers read all of its text. On top of that the site serves:

- `/robots.txt`: lets Google and the AI crawlers (ChatGPT, Claude, Perplexity, Gemini and others) in, keeps them out of `/admin` and `/api`, and points to the sitemap.
- `/sitemap.xml`: the home page, each project's page and the CV, dated by the latest change.
- `/llms.txt`: a plain-text summary for AI assistants, built live from the profile and projects.
- Structured data (schema.org `Person` and `ProfilePage`, plus a `CreativeWork` on each project's page) with his roles, skills, college and links, plus title, description, canonical and share-image tags.
- `/og.png`: the image shown when the link is shared. Regenerate it with `node scripts/og-image.mjs`.

After deploying:

1. Set `SITE_URL` in Cloudflare to the live address (for example `https://antongilchrist.dev`), so every link points to the real domain.
2. Add the site to [Google Search Console](https://search.google.com/search-console), verify it (put the code in `GOOGLE_SITE_VERIFICATION`), and submit `/sitemap.xml`.
3. Link the portfolio from his LinkedIn and GitHub profiles. Links from those pages are what make search engines find and trust it fastest.

Indexing usually takes a few days to a few weeks, and no setup can guarantee a ranking.

## CV and social links

- The CV buttons serve `public/cv/Anton_Gilchrist_CV.pdf`, a copy of his CV with the phone number taken out. Replace that file to update it.
- YouTube and Instagram buttons appear once their links are filled in under `links` in `src/data/profile.ts`.

## Notes

- The Supabase path has not been run against a real Supabase project yet. The local file store is the one that has been tested.
- The phone number from the CV is left off the site on purpose. Add it in `src/data/profile.ts` and `src/pages/index.astro` if it should be public.
- The sky is dusk by default. Settings (or the command menu, press `/`) can switch it to follow the time in Chennai, or pin it to day or night, for that browser.
- Each project has its own page at `/projects/<slug>`, linked from its card and its details window. The slug comes from the title when the project is created.
- The first time a visitor reaches each depth, a small milestone pop-up appears. Which ones they've seen is kept in their browser, under the `milestones` key.
- Skills: in the editor's Skills tab, add a skill by typing it (commas add several), remove one with its ×, and rename, recolour, reorder, add or remove groups. Press Save. About 150 well-known tools get their real logo (suggestions appear as you type); anything else gets a simple icon in its group's colour. To give another tool its logo, add it in `src/lib/skill-icons.ts`.
- Project screenshots: add an image to a project in the editor and it shows on the card, in the details window and on its page.
