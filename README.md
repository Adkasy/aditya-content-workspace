# Aditya Content Workspace

A personal content planning workspace built with React, Vite, Tiptap, and Supabase. It connects ideas, production materials, publishing dates, and progress in one responsive app.

**[Try the interactive demo](https://aditya-content-workspace.vercel.app/?demo=1)** · Fictional sample data; your changes stay in your browser. Use **Reset demo** to start over.

![Dashboard with fictional demo data](docs/demo-dashboard.png)

## Features

- **Idea Bank:** capture ideas, search and filter them, and see how many content plans use each idea.
- **Content Plan:** create multiple posts from an idea, track production status, sort and filter the list, and move scheduled cards between calendar days.
- **Scripts and materials:** write formatted scripts with Markdown-aware paste, keep draft/final state, attach a thumbnail, and prepare upload titles and captions.
- **Dashboard:** review weekly progress, production rhythm, pipeline, upcoming releases, and work that needs attention.
- **Personal settings:** choose an avatar and theme, set a weekly publishing target, and export/import a JSON backup.

The interface supports desktop, tablet, and mobile layouts. Video files stay in external storage; this app stores links and compressed WebP thumbnails.

## Run locally

Requires Node.js 22.12 or later (tested on Node 24).

```sh
npm ci
npm run dev
```

Open the local URL shown by Vite. Without Supabase variables, local development uses browser storage. Add `?demo=1` to explore the fictional demo. Run the checks with:

```sh
npm test
npm run build
npm run test:ui
```

For cloud sync, copy `.env.example` to `.env.local`, fill in the Supabase URL and **publishable** key, apply the migrations in `supabase/migrations/`, and provision a private workspace with a cryptographically random 43-character link token. The app does not create that private workspace automatically. Deploy the Vite build on Vercel with `npm run build`, output directory `dist`, and the same two `VITE_*` variables. Never put a Supabase secret/service-role key in a `VITE_*` variable.

## Data and access

The public demo uses a separate IndexedDB key and does not call Supabase. Removing `?demo=1` opens the private-link connection screen on a browser that has not connected before; it does not reveal the owner's data.

The personal workspace has no login. Its private link is a bearer credential: **anyone with the complete link can read and edit that workspace**. Open it once on each device; that browser remembers the token. Keep the link out of screenshots, issues, logs, and commits. The URL fragment is removed from the address bar after connection. A browser-local recovery copy and JSON export help with backups, but cloud sync requires a working Supabase connection.

Supabase stores one JSON snapshot behind a token-hash lookup. Direct table access is revoked for `anon` and `authenticated`; the two narrowly scoped `SECURITY DEFINER` RPCs are intentionally callable with a valid token because this personal app has no user accounts. Supabase's security advisor reports those public RPCs and the private table's lack of RLS policies; both reflect this bearer-link design. Invalid or unknown tokens must not return workspace data. This is a personal-use design, not multi-user account isolation.

## Project structure

| Path                   | Purpose                                                     |
| ---------------------- | ----------------------------------------------------------- |
| `src/App.jsx`          | Views, forms, dashboard, and workspace state                |
| `src/components/`      | Modals, editor, dates, and controls                         |
| `src/lib/`             | Data model, demo fixtures, storage, sync, and drag behavior |
| `supabase/migrations/` | Database schema and access rules                            |
| `tests/`, `e2e/`       | Model and browser tests                                     |

The active personal workspace and the demo are separate. The Supabase publishable key is expected to be visible in browser code; the private workspace token is not stored in this repository.

## Portfolio use

This repository is shared to show the implementation. No open-source license is granted for reusing or redistributing the code. The live demo is available for exploration.
