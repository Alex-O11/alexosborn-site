# alexosborn site

Plain HTML, CSS and JavaScript. No build step, no framework.

## Files

- `index.html` – page layout
- `styles.css` – the look
- `app.js` – renders everything from `content.json`, plus the scroll intro
- `content.json` – **all the words on the site.** Edit this to change anything. Set `profile.github` to your GitHub username to show a GitHub link.
- `assets/` – optional media (the site falls back to the drawn scene if these are missing):
  - `assets/avatar.jpg` – square photo of you (replaces the "AO" circle)
  - `assets/hero-bg.mp4` – looping background video, 3:1 (e.g. 2172×724), no subject in it. Or `assets/hero-bg.jpg` for a still.
  - `assets/hero-fg.png` – the foreground cutout (you, at a desk, etc.), same 3:1 canvas, transparent everywhere else.
  - `assets/swing/` – optional scroll-scrubbed swing. Easiest: `python tools/make_swing.py swing.mp4 --start <address s> --end <finish s> --impact <impact s>` builds it for you. Manual format: frames `0001.webp`, `0002.webp`… on the same 3:1 transparent canvas, plus `manifest.json` = `{"count": 90, "pattern": "assets/swing/{n}.webp", "pad": 4}`. When present, the drawn golfer is hidden and the frames play over the first quarter of the scroll.
  - The shot tracer is drawn in code (app.js, `TEE` / `CTRL` / `LAND`). Move those points to match where the ball sits in your footage and where the flag is.
  - `FOCUS_X` / `FOCUS_Y` set what the opening shot zooms in on (as a share of the scene).

## Posting a new note

Add an entry to the top of `"notes"` in `content.json`:

```json
{
  "date": "2027-01-08",
  "sector": "energy",
  "title": "Short headline in your own words",
  "body": ["First paragraph.", "Second paragraph."],
  "link": { "label": "Thread on X", "url": "https://x.com/Alex0sborn/status/..." }
}
```

`sector` must be one of: `startups`, `energy`, `deeptech`, `fintech`, `altmarkets`. `link` is optional.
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
