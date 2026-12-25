# Nook

**Book tracker.** Nook is a shelf for the books you have read, the one you are on, and the ones waiting.

[Open the live app](https://nook.anmolgill.cv) · [Case study](https://anmolgill.cv/work/apps/nook)

![Screenshots](docs/screenshots.png)

## What it does

- Search millions of books, no key needed.
- Read, Reading and Want to read shelves, with half-star ratings.
- A yearly goal that tells you if you are ahead or behind.
- Stats per year: books, pages, top genres, most-read authors, longest read, and a card to share.
- CSV import and export.
- Works without a connection. Signing in adds sync between devices.

**Look:** Playfair Display and Montserrat, off-white and leaf green.

## Run it

You need Node 22 or newer.

```bash
git clone https://github.com/agill510/nook.git
cd nook
npm install
npm run web        # in the browser, with sample data
npm start          # then scan the code with Expo Go
```

## Set it up for real

Copy `.env.example` to `.env`. Everything in it is optional.

### Accounts and sync

Accounts use [Supabase](https://supabase.com): a six-digit code by email, and one private row per person protected by row-level security.

1. Create a Supabase project and run `supabase/001_app_state.sql` in its SQL editor.
2. Put the project URL and publishable key in `.env`.
3. In Supabase, add `{{ .Token }}` to the Magic Link email template so the email contains the code.
4. For EAS builds, add the same variables to your EAS environment.

### Build for the web

```bash
pip install pillow
npm run build:web  # writes an installable site to web-app/
```

The web build asks for an account, so set up Supabase first. If you publish your own version, change the bundle ids in `app.json` and the privacy, terms and support links in `src/ui/Legal.tsx`.

## Find your way around

Expo SDK 58, React Native and TypeScript. One codebase for iPhone, Android and web.

- `src/App.tsx`: app shell and tabs
- `src/screens/`: one file per screen
- `src/ui/`: theme, shared components and motion
- `src/lib/`: data, stats, storage and sync
- `src/lib/openlib.ts`: Open Library search, covers and genres
- `src/lib/stats.ts`: stats and goal pace

```bash
npm test
npm run typecheck
npm run lint
```

## License

The code is under the [MIT License](LICENSE). Data, fonts and services from other people keep their own terms: see [NOTICE.md](NOTICE.md).

The Nook name and logo identify the original app. Please use your own if you publish a version.

Made by [Anmol Gill](https://anmolgill.cv).
