# Folio

React, Vite, Tailwind CSS, TypeScript data modules and Supabase. Use Node 22.13+ or a newer supported Node version.

## Development

Run `npm ci` and `npm run dev`. Use http://127.0.0.1:3210 to keep drafts from the previous version on the same origin. Run `npm run build` for the production files in `build/`. Serve SPA routes through index.html.

## Deploy from GitHub to Netlify

Connect this repository to Netlify. The included netlify.toml runs `npm run build` and publishes `build/`. The rewrite in `public/_redirects` handles direct links such as `/dashboard`. The app assumes a domain root. GitHub Pages project paths such as `/Folio/` need additional routing and asset changes.

## Optional Supabase accounts

Leave both variables blank for guest mode. For accounts and cloud saves:

1. Copy `.env.example` to `.env.local` for local development. Set the same two variables in Netlify's build environment for production.
2. Set `VITE_SUPABASE_URL` to your project URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to its `sb_publishable_` key. All Vite client variables are public. Never use a secret or service role key.
3. Apply the SQL migration in `supabase/migrations/` once on a new project. It enables row-level security for each user's resumes.
4. Add the deployed dashboard URL and `http://127.0.0.1:3210/dashboard` to the Supabase Auth redirect allowlist. Restart the dev server or redeploy after changing variables.

A document includes its cropped photo and design settings. Updates require the expected revision. If a cloud save fails, export a JSON backup before reloading.

## Data and exports

Guest drafts are origin-specific. The dashboard can copy a draft into a signed-in account. Local and cloud versions are independent. Imported backups create separate drafts. PDF, DOCX and pasted-text imports are approximate and require review. Scanned PDFs need OCR outside Folio.

A4 and Letter previews share page boundaries with PDF downloads. PDF uses built-in font equivalents and falls back to printing for unsupported characters. DOCX uses editable document styles. The review checklist is heuristic. Optional on-device writing suggestions require a browser exposing LanguageModel and may need a model download.
