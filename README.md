# Roko Games Website

Static studio portfolio for **Roko Games Private Limited** at **roko.co.in**, built with HTML, CSS and JavaScript.

## What’s in this repo

- `index.html` is the homepage: Unspool's own screens, the kart session on a map, the watch faces, Rash Racer, UniPDI, the studio and the journal.
- `projects/index.html` contains the project profiles, product screenshots, demos and testing resources.
- `assets/css/home.css` styles the homepage in the Unspool app's type (Space Grotesk, JetBrains Mono) and the logo's navy, cream and orange, light and dark. `projects/projects.css` styles the gallery. The journal and Unspool policy use `assets/css/style.css`.
- `assets/js/theme.js` keeps the System, Dark and Light choice for every page (`site_theme` in local storage). `assets/js/home.js` runs the homepage's phone menu.
- `assets/js/kart-replay.js` replays the Unspool session on its map (Leaflet, in `assets/vendor/leaflet/`). `assets/js/loop-video.js` plays the clips while they are on screen.
- `assets/watch/dials.js` runs the live watch faces from the Watch Face Format layers listed in `assets/watch/layers.js`, stepping once a second as the faces do. On the homepage Indigo plays its Blender light-sweep render instead.
- `assets/media/` holds the Unspool screens, the clips, their posters and the kart session data. `tools/media/build.py` rebuilds them from the project repos.
- `assets/portfolio/` contains the optimized product captures, studio share image and locally hosted Outfit font with its license.
- `RetroTennisScreenshots/` contains the original game gallery. The policies live in `privacypolicy/` and `unspool/privacy/`.
- `blog/` contains the engineering journal. `pdi-testing/` contains the independently built UniPDI demo.

## Updating the portfolio

Edit the overview in `index.html` and the corresponding profile in `projects/index.html`. Keep the project fragment IDs stable so links to a particular profile continue to work. Use original captures from the appropriate build and identify the platform when a project has separate versions.

The Unspool replay is a kart session recorded with the app on 31 Oct 2026 (`assets/media/unspool/kart.js`), shown on OpenStreetMap tiles. The Slotted and Time machine dials use original Watch Face Format layers and local time; Indigo is its Blender light-sweep render (the catalogue still runs it live). To rebuild the clips, posters and session data, run `python tools/media/build.py` (it needs `pip install --user imageio-ffmpeg`).

## Local preview

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. The HTTP server handles directory links and the map's lazy loading.

Check the homepage at phone, tablet and desktop widths, in both themes. Try the theme switch, the replay (play, scrub and the lap buttons), the map, the live dials, the Indigo film and their shared pause buttons, the clips, the phone menu, the project links and the contact action.

## Deployment

The GitHub Pages workflow publishes the repository root after a push to `main`. The custom domain is configured in `CNAME`.

## Contact

**Roko Games Private Limited**

- Email: gskskiran@gmail.com
- Phone: +91 9951055918
- Incubator: IMAGE CoE (STPI Hyderabad)
- UDYAM: UDYAM-AP-10-0124235
