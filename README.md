# alexosborn site

Plain HTML, CSS and JavaScript. No build step, no framework.

## Files

- `index.html` – page layout
- `styles.css` – the look
- `app.js` – renders everything from `content.json`, plus the scroll intro
- `content.json` – **all the words on the site.** Edit this to change anything. Set `profile.github` to your GitHub username to show a GitHub link.
- `assets/` – optional media (the site falls back to the drawn scene if these are missing):
  - `assets/avatar.jpg` – square photo of you (replaces the "AO" circle)
  - `assets/whistler.jpg` – the scene (1672×941). The intro and the banner are drawn on a canvas from it.
  - `assets/whistler-sky.webp` + `whistler-skymask.webp` – the sky layer, drifted and masked so the clouds move.
  - `assets/whistler.json` – where the village lights are (they flicker), plus the top of the run the opening shot starts on.

## Posting a new note

Add an entry to the top of `"notes"` in `content.json`:

```json
{
  "date": "2027-01-08",
  "sector": "wealth",
  "title": "Short headline in your own words",
  "body": ["First paragraph.", "Second paragraph."],
  "link": { "label": "Thread on X", "url": "https://x.com/Alex0sborn/status/..." }
}
```

`sector` must be the id of one of the `sectors` in content.json (currently `wealth`, `startups`, `altmarkets`). Add a sector there first if you need a new one. `link` is optional.
Push to GitHub and Vercel redeploys automatically.

## Deploying to Vercel

1. Create a new GitHub repo (e.g. `alexosborn-site`) and upload these files.
2. Go to vercel.com → Add New → Project → import the repo.
3. Framework preset: **Other**. Leave build command and output directory empty. Deploy.
4. Add a custom domain under Project → Settings → Domains.

Or from a terminal in this folder: `npx vercel` then `npx vercel --prod`.

## Preview locally

`python3 -m http.server 8000` in this folder, then open http://localhost:8000
(Opening index.html directly won't load content.json.)

## Watching folders

Each folder in the Watching tab is an entry in `watching` in content.json: an `id` (used in the link, e.g. #watching/wealth), a `name`, a one-line `line`, and `items` (notes with date, title and body). Add a new folder by adding another entry; add a note to a folder by adding to its `items`.

## Adding a post

Notes tab: add an entry to `notes` in content.json:

    {"date": "2027-01-05", "sector": "altmarkets", "title": "Your title", "body": ["First paragraph.", "Second paragraph."]}

`sector` is one of the ids in `sectors` (add a new one there if needed). Add `"pinned": true` to keep a note at the top.

Watching folder: add the same shape (without `sector`) to that folder's `items`. In Crypto you can add `"group": "Bull"` or `"group": "Bear"`; in Cyber threats, `"group": "Recent"` or `"group": "Watch for"`.

While a list is empty, the site shows a "coming soon" card, and it disappears as soon as the first post is in.
