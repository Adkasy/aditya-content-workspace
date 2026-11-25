# Aditya Content Workspace

Personal content planning app built with **React + JavaScript + Tailwind CSS**, Vite, and the open-source Tiptap rich-text editor. Cream/yellow/lavender design with responsive layouts and reduced-motion support.

## Live demo

**[Open the interactive demo](https://aditya-content-workspace.vercel.app/?demo=1)** · Explore with sample data. Changes stay in your browser, and **Reset demo** restores the examples.

The personal workspace is separate and requires its private link.

## Run locally

Requires Node.js 22.12+ (tested on Node 24).

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run preview
```

## What works

- Idea Bank: create/open in modal, ID/title search, editable angle/concept/reference, auto-composed **Idea Summary**, copy to clipboard.
- Content Plan: separate IDEA- and CONTENT- IDs, multiple posts per idea, status colors, date and time in WIB, search and filters, weekly calendar.
- Script modal: rich text with internal scrolling, autosave, draft/final toggle, and Markdown-aware paste for plain-text AI output. Rich HTML paste and rich HTML copy retain formatting in compatible editors.
- Upload materials: thumbnail upload, cover preview, downloadable WebP, publication title and caption, individual copy buttons.
- Footage/final video: manual http(s) links, no Drive integration or automated upload.
- Dashboard: live counts, four-week production/publication chart, status pipeline, missing-material reminders, upcoming releases.
- Workspace name and weekly target settings, JSON backup export/import with validation and explicit replacement confirmation.

New workspaces start with an empty Idea Bank and Content Plan.

## Cloud sync and deployment

Production URL: [aditya-content-workspace.vercel.app](https://aditya-content-workspace.vercel.app). The GitHub `main` branch is connected to the Vercel project; the Supabase database migrations have been applied to project `pcewucutljquhbhzwhsx`.

The public interactive demo uses fictional sample ideas and posts. Demo changes stay in that visitor's browser under a separate IndexedDB key and never read from or write to Supabase. Removing `?demo=1` opens the private-link connection screen in a browser that has not already connected to the personal workspace.

Production requires `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. There is no login screen. The workspace uses a private link: open it once on each device, then the browser remembers it and the root URL opens the home screen directly. Profile has **Copy private link** for connecting another device. Anyone who has the link can read and edit the workspace; keep it private. Clearing browser data removes that device's saved link, so open the private link again.

Supabase stores the shared workspace as one JSON snapshot (maximum 20 MB). A browser-local recovery copy is kept, but cloud sync needs an internet connection; failed saves are shown in the app. Edits from another device appear after a reload. Concurrent edits are rejected rather than silently overwriting one another; export a JSON backup before reloading if a conflict appears. The user's previous local data was intentionally not imported because the Idea Bank and Content Plan were reset to empty.

For Vercel, import the GitHub repository as a Vite project, with root directory `./`, build command `npm run build`, and output directory `dist`. Add the two `VITE_*` values from `.env.example` as Production environment variables. Do not add a service-role key to browser variables. The database schema is in `supabase/migrations/`; deploy it with Supabase migrations before using the app.

With no Supabase variables, local development remains in IndexedDB preview mode. Production deliberately shows a setup error instead of presenting a local-only workspace as synced.

Thumbnail uploads accept JPEG/PNG/WebP up to 10 MB, are converted to WebP at up to 1920 px, and retain aspect ratio. The small cover is cropped visually. Keep the original image externally when full original resolution is required. Large footage and videos stay in Google Drive.

Switching to `Ready` or `Published` supplies an actual completion date if blank. `Published` supplies an actual publication date if blank; both can be corrected manually. Charts use these actual dates and count posts currently in Ready or Published, so moving a post back to an earlier stage updates the chart immediately. Completion dates remain editable; returning from Published clears its publication date. Earlier Indonesian status values migrate on load and backup import.

## Project map

```text
src/App.jsx                  Views, forms, dashboard and local state
src/components/Modal.jsx     Native dialog / focus management
src/components/ScriptEditor.jsx  Tiptap editor and script versions
src/lib/model.js             IDs, summary, metrics and validation
src/lib/storage.js           Private-link Supabase sync, local backup and thumbnails
src/components/WorkspaceGate.jsx  One-time device connection
src/lib/supabase.js          Supabase client configuration
supabase/migrations/         Database schema and access policies
src/styles.css              Tailwind import and product styles
tests/model.test.js         Business rule tests
```

## Future SaaS work

The current personal version stores one link-protected workspace as a JSON snapshot, including WebP thumbnails. For a product sold to other creators, add accounts and memberships, split ideas/content/scripts into tables, move images to private Supabase Storage, and test multi-user isolation and conflict handling. Billing, team invitations, automated social publishing, and Drive synchronization are outside this version. Vercel Hobby is for personal, noncommercial use; review the plan before selling the product.

## Design references / implementation docs

- [Tailwind + Vite](https://tailwindcss.com/docs/installation/using-vite)
- [Tiptap React](https://tiptap.dev/docs/editor/getting-started/install/react)

Repository is intended to be private. No open-source license is assigned automatically.

## TikTok UX revision

Video and Carousel formats share one content record per post. Carousel supports ordered optional slide previews, per-slide headings in the script, a final slide-folder link and a chosen slide as cover. Carousel omits Shooting and Editing; Review is available for both formats. This app does not reorder Drive files or publish to TikTok.

All modals include Save & close. Outside click, Escape and X save existing records before closing; new unsaved ideas offer Save, Discard or Continue editing. Nested content screens have a Back action. Calendar cards can be dragged to change release date while retaining time, with Undo. On touch devices edit the date in the content detail. Calendar and dashboard share a week/year picker; Today uses WIB.

Status checkboxes combine with OR within the status group, and AND with search/schedule filters. Workspace names are capped at 24 characters. Layout uses full available width, stable scrollbar space, and mobile agenda view.

The dashboard uses a lightweight CSS storyboard illustration. Six avatar options use `public/avatars-v2.png` in a 3×2 contact sheet. The earlier generated `public/creator-hero.png` remains in the repository but is not displayed.

Ideas and posts support single and bulk deletion. Deleting an idea also removes its linked posts after the confirmation dialog lists the impact. Content Plan can change the source idea while retaining the internal title. Status bars display the share of all posts in each status (count and percentage), not a target progress measure. Upload previews preserve the uploaded image aspect ratio in the materials modal; compact list covers remain cropped.
