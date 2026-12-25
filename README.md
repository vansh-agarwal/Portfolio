# Vansh Agarwal: portfolio

My personal site. One HTML page built with Vite, no framework.
Each project is a cassette. Picking one loads a small game about it on the TV, with the write-up beside it.
Fully static, deployed on GitHub Pages at https://vanshagarwal.tech/

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173/
npm run build      # type-checks, then builds to dist/
npm run preview    # serves dist/ at http://localhost:4173/
```

Node 20 or newer is required (CI uses Node 22).

## Deploy to GitHub Pages

Deployment is automatic through `.github/workflows/deploy.yml`.

1. Push this repo to `github.com/vansh-agarwal/Portfolio`.
2. On GitHub, open **Settings > Pages** and set **Source** to **GitHub Actions** (one-time setup).
3. Push to `main`. The workflow runs `npm ci` and `npm run build`, then publishes `dist/`.
4. Watch progress in the **Actions** tab. The site goes live at https://vanshagarwal.tech/

You can also trigger a deploy by hand from **Actions > Deploy to GitHub Pages > Run workflow**.

The custom domain is set in **Settings > Pages**. If it ever changes, update the absolute URLs (canonical, Open Graph,
JSON-LD) at the top of `index.html`. Without a custom domain, set `base` in `vite.config.ts` back to `/Portfolio/`.

## Project structure

```
index.html          All the content
src/main.css        All the styles
src/main.ts         Loads the fonts, the stylesheet, the TV and the music
src/television.ts   Switches tapes, write-ups and games
src/games.ts        The six games, and the real numbers some of them use
src/music.ts        The synth loop behind "Play some music"
src/dom.ts          Small helpers
public/vansh.webp   Portrait
public/             Favicon, home-screen icon and share image
```
