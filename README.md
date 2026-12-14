# JoJo JP Agent — PWA

JoJo's Bizarre Adventure–themed Japanese travel learning app, converted from a
single-file Gemini Canvas build into an installable, offline-capable
Progressive Web App for static hosting. No build step, no backend, no account.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole app (UI, phrases, kana charts, drills, audio engine) |
| `manifest.json` | Web App Manifest (`JoJo JP Agent` / `JoJo JP`, standalone, portrait) |
| `sw.js` | Service worker: caches the app shell, icons and Google Fonts (stale-while-revalidate), versioned caches |
| `icons/icon-192.png` | Install icon 192×192 |
| `icons/icon-512.png` | Install icon 512×512 |
| `icons/icon-maskable-512.png` | Maskable icon 512×512 (Android adaptive icons) |
| `icons/apple-touch-icon.png` | iOS home-screen icon 180×180 |

All paths are relative (`./manifest.json`, `./sw.js`, `./icons/...`), so the
app works from a subpath such as `https://USERNAME.github.io/jojo-jp/`.

## Progress saving & backup

- Progress auto-saves to `localStorage` under the versioned key
  `jojo_jp_progress_v1` (STAND radar stats, XP, combo/streak, mastered
  phrases, practice counts, kana progress, 30s blitz high score, scenario
  clears, blind-listening high score, shadowing streak, audio settings).
  The header badge shows `💾 SAVED LOCALLY`.
- **Backup / Restore** (button in the header): copy a compact save code
  (`JOJOJP1.…`, unicode-safe Base64) or download a `.json` backup; restore by
  pasting a save code or uploading the `.json`. Imports are schema-validated;
  invalid codes are rejected with an error and nothing is overwritten.
- Clearing browser site data deletes local progress — keep a backup code
  somewhere safe before switching phones.

## Offline behaviour

After the first online visit, the UI, saved progress and the browser's
built-in Japanese `speechSynthesis` TTS work fully offline (flights, trains).
The online "natural voice" TTS endpoints still need a network connection;
offline the audio engine falls back to the built-in voice. Google Fonts are
cached after first load; before that, system fonts are used.

## Deploy to GitHub Pages

Replace `USERNAME` with your GitHub username (repo name: `jojo-jp`). Create the
(empty) repository on GitHub first, then from inside this folder:

```bash
cd jojo-jp-agent-pwa
git init
git add .
git commit -m "JoJo JP Agent PWA"
git branch -M main
git remote add origin https://github.com/USERNAME/jojo-jp.git
git push -u origin main
```

Then on GitHub: **Settings → Pages → Build and deployment → Source: Deploy
from a branch → Branch: `main` / `/ (root)` → Save.**

Your app will be live at:

```
https://USERNAME.github.io/jojo-jp/
```

Open it on your phone, then use the browser menu **Add to Home Screen /
Install app** to install it.

To publish an update later:

```bash
git add .
git commit -m "Update JoJo JP Agent"
git push
```

> Before pushing an update that changes `index.html`, bump `CACHE_VERSION`
> in `sw.js` (e.g. `v1` → `v2`) so installed copies clear the old cache.

## Deploy to Netlify

Option A — drag & drop: go to <https://app.netlify.com/drop> and drop this
folder (or the zip) onto the page. No build settings needed.

Option B — Netlify CLI:

```bash
cd jojo-jp-agent-pwa
npm install -g netlify-cli   # once
netlify login
netlify deploy --prod --dir .
```

When prompted, create a new site; publish directory is `.` (this folder).
Netlify serves it over HTTPS, which the service worker requires.

## Test locally

Service workers need HTTP(S) — opening `index.html` as a `file://` URL runs
the app but skips offline caching. Serve it instead:

```bash
cd jojo-jp-agent-pwa
python3 -m http.server 8000
# open http://localhost:8000/
```

Then check Chrome DevTools → **Application** tab: Manifest and Service
Workers should show no errors, and progress should survive a full reload.
