# UAV Fog Swarm 3D

Static site: a 90-second 3D story of the paper, with every concept explorable in depth.
Same files as the published artifact https://claude.ai/artifact/Mr9cHJzafztrcFx5LuTuMV (version 2).

## Run locally

    python3 -m http.server 8790

Then open http://127.0.0.1:8790/. Opening `index.html` straight from disk won't load the terrain texture, so use a server.

## Put it on a website

Upload everything except `source-images/` and `REDESIGN_PROMPT.md` to any static host (GitHub Pages, Netlify and so on).
Before uploading, add `<!doctype html>` as the first line of `index.html`. The Claude artifact wrapper adds it for you; a normal host won't.
The page loads three.js from cdn.jsdelivr.net and the Archivo font from Google Fonts, so it needs internet access.

## Files

- `index.html`: layout and styles
- `core.js`: helpers and the app shell (story view and concept view)
- `story.js`: the five story steps
- `chapters.js`, `live.js`: the 21 concept scenes and the live swarm
- `img/`: compressed WebP images the page uses
- `source-images/`: full-size PNG originals from Codex image generation (not needed on the site)

Links: `#problem`, `#stage-1`, `#stage-2`, `#failure`, `#results` open a story step; a concept id such as `#kalman` opens that concept; `#film` hides the controls for screen recording.
