# Roko Games Website

Static studio portfolio for **Roko Games Private Limited** at **roko.co.in**, built with HTML, CSS and JavaScript.

## What’s in this repo

- `index.html` is the homepage with the interactive Unspool drive replay, selected projects, studio story, journal and contact details.
- `projects/index.html` contains the five project profiles, product screenshots, demos and testing resources.
- `assets/css/studio.css` styles the homepage. `projects/projects.css` styles the gallery. The journal and Unspool policy use `assets/css/style.css`.
- `assets/js/theme.js` manages the system, light and dark preferences across pages. `assets/js/studio.js` controls the compact homepage menu.
- `assets/portfolio/` contains the optimized product captures, studio share image and locally hosted Outfit font with its license.
- `RetroTennisScreenshots/` contains the original game gallery. The policies live in `privacypolicy/` and `unspool/privacy/`.
- `blog/` contains the engineering journal. `pdi-testing/` contains the independently built UniPDI demo.

## Updating the portfolio

Edit the overview in `index.html` and the corresponding profile in `projects/index.html`. Keep the project fragment IDs stable so links to a particular profile continue to work. Use original captures from the appropriate build and identify the platform when a project has separate versions.

The drive replay uses the public I-280 example from the Android app. Its data license is in assets/portfolio/unspool/. The Slotted and Indigo browser previews use original Watch Face Format layers and local time.

## Local preview

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1` and open `http://127.0.0.1:8000/`. The HTTP server handles directory links and loads the homepage motion modules.

Check the homepage at phone, tablet and desktop widths. Try playback, scrubbing, the live dials, the compact navigation, theme switching, project links and the contact actions.

## Deployment

The GitHub Pages workflow publishes the repository root after a push to `main`. The custom domain is configured in `CNAME`.

## Contact

**Roko Games Private Limited**

- Email: gskskiran@gmail.com
- Phone: +91 9951055918
- Incubator: IMAGE CoE (STPI Hyderabad)
- UDYAM: UDYAM-AP-10-0124235
