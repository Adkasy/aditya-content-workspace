# Aditya Content Workspace

Personal content planning app built with **React + JavaScript + Tailwind CSS**, Vite, and the open-source Tiptap rich-text editor. Cream/yellow/lavender design with responsive layouts and reduced-motion support.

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

- Bank Ideas: create/open in modal, ID/title search, editable angle/concept/reference, auto-composed **Rangkuman Ide**, copy to clipboard.
- Content Plan: separate idea/content IDs, multiple videos per idea, status colors, date and time in WIB, search and filters, weekly calendar.
- Script modal: rich text, autosave, draft/final flag, manual version snapshots (20 retained), restoration with a backup of the current version.
- Upload materials: thumbnail upload, cover preview, downloadable WebP, publication title and caption, individual/all-text copy.
- Footage/final video: manual http(s) links, no Drive integration or automated upload.
- Dashboard: live counts, four-week production/publication chart, status pipeline, missing-material reminders, upcoming releases.
- Workspace name and weekly target settings, JSON backup export/import with validation and explicit replacement confirmation.

The four starting ideas are **Michelin Guide, Godzilla, Underdog Effect, Kota & Emosi**. Their angle, concept, and references are intentionally blank. There are no fabricated final scripts or completed videos.

## Current persistence: local only

This version uses IndexedDB in the current browser origin. The UI explicitly labels local storage and saving status. It is **not connected to Supabase**, has no login, and does not sync across devices. Clearing browser data removes the local workspace; export backups before doing so. A different development port is a different storage origin. Private browsing may discard data on close.

Thumbnail uploads accept JPEG/PNG/WebP up to 10 MB, are converted to WebP at up to 1920 px, and retain aspect ratio. The small cover is cropped visually. Keep the original image externally when full original resolution is required. Large footage and videos stay in Google Drive.

Switching to `Siap Tayang` or `Published` supplies an actual completion date if blank. `Published` supplies an actual publication date if blank; both can be corrected manually. Charts use these actual dates, never target release dates. Returning from Published to another status clears the publication date; completed-production history remains.

## Project map

```text
src/App.jsx                  Views, forms, dashboard and local state
src/components/Modal.jsx     Native dialog / focus management
src/components/ScriptEditor.jsx  Tiptap editor and script versions
src/lib/model.js             IDs, summary, metrics and validation
src/lib/storage.js           IndexedDB adapter and thumbnail handling
src/styles.css              Tailwind import and product styles
tests/model.test.js         Business rule tests
```

## Later: Supabase and Vercel

No cloud project or deployment is created by this repository. Import the GitHub repository into Vercel as a Vite application when ready: build `npm run build`, output `dist`. Vercel Hobby eligibility depends on its current personal/noncommercial terms.

Before enabling cloud persistence, add Supabase Auth, workspace memberships and row-level security to every table, private thumbnail storage with access policies, and a migration from the local workspace. Suggested tables: `workspaces`, `workspace_members`, `ideas`, `contents`, `script_versions`, `content_assets`. Scope uniqueness of display IDs to the workspace; use UUIDs as keys. Store images in Storage and video URLs in content assets. Never place Supabase service-role keys in browser code, Git, or `VITE_*` variables.

Keep this initial local adapter separate from the future cloud adapter. Test isolation between two users before calling the product SaaS-ready. Billing, team invitations, automated social publishing, and Drive synchronization are outside this version.

## Design references / implementation docs

- [Tailwind + Vite](https://tailwindcss.com/docs/installation/using-vite)
- [Tiptap React](https://tiptap.dev/docs/editor/getting-started/install/react)

Repository is intended to be private. No open-source license is assigned automatically.
