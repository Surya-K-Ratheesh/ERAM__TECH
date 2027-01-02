# Eram Tech Website

Multi-page static website for Eram Tech / Eram Aluminum.

## Routes

- `/` Home
- `/about/` About
- `/products/` Products overview
- `/products/windows/`
- `/products/doors/`
- `/products/cladding/`
- `/products/hand-rails/`
- `/products/sky-light/`
- `/products/garage-doors/`
- `/products/rollup-shutters/`
- `/projects/`
- `/contact/`

## Deploying to Vercel

1. Import this repository into Vercel.
2. Use the repository root as the project root.
3. No build command is required for the current static site.
4. Deploy. The included `vercel.json` keeps trailing slashes on routes so directory-style pages work cleanly.

## Local Preview

Run `python -m http.server 3000 --bind 127.0.0.1` from the repository root, then open `http://127.0.0.1:3000/`.

## Notes

- Each route is a separate static HTML document, including all seven product categories.
- Shared pages use `architecture.css`, `editorial.css` and `architecture.js`. The older `styles.css` and `script.js` are not loaded.
- Every page has the same navbar: `nav.css` and `nav.js`, loaded after the page's own styles and after `language.js`. `--in` is the one gap between the bar's edge and everything inside it, and the bar's corner is `--item-r` + `--in`. The home page's bar starts as clear glass (`clear`); other pages use `solid`. `nav.js` also slides the pill from page to page and draws the glass rims. When either file changes, raise its `?v=` on all 17 pages.
- Every page has the same footer: the same markup on each page, styled by `footer.css` (its own font name, `Eram Foot`, so the other pages keep their fonts) with the lettering in `assets/eram-tech-name.svg`. Change it on all 17 pages together. On the home page it also has the class `home`, which lets its rounded corners overlap the last scene.
- `home-film.js` watches how long each refresh takes while a scene moves. On devices that struggle it lowers the film's resolution and simplifies the glass (`pace`, `html.lite`); if that does not help, it goes back to full quality.
- The home page uses only `home-film.css`, `home-film.js`, `home-film-motion.js`, `language.js` and the shared navbar. Three pinned scroll films (`arrival`, `made`, `dusk`) play numbered AVIF frames from `assets/film/wide` and `assets/film/tall`; `_m.webp` files are depth masks that let live text sit behind the house, and `_f.webp` files are motion maps used to draw the moments between two frames, so the picture moves on every screen refresh. `home-film-motion.js` holds their scale and the timing of the door frames. The house and door in the films are illustrative 3D models; the photographs are Eram Tech installations. Reduced motion shows one still per film. Copy that is not in the shared dictionary carries its Arabic in `data-local-ar`. Inside the films one scroll gesture moves one scene; the stops are in `SCENES` in `home-film.js`, and the page scrolls freely between films.
- The previous home page added `hero-3d.css` and `hero-3d.js` (kept, no longer loaded there): a locally rendered, illustrative entrance model with live finish selection, a pivoting door, horizontal drag and a keyboard-accessible rotation slider. Three.js 0.180.0 is pinned locally under `assets/vendor/three/`, including its MIT license. No build step is needed.
- The 3D renderer loads near the viewport, limits pixel density and stops rendering when idle or out of view. Reduced motion skips interpolated movement. A static illustration remains available without WebGL.
- Navigation links remain side by side and pinned while scrolling on mobile. Product categories are reached through the Products page, not a dropdown.
- The office photograph is shown at its original proportions with no cover crop, overlay or transform. Its height follows its width naturally.
- Product pages have clearly marked expansion areas for approved images, specs, and descriptions. Project case studies are placeholders, not completed-project claims.
- The contact form prepares an email in the visitor's email app; it does not send messages through a backend.
- Interface text is English. The original office photograph retains its real signage.
- `tests/responsive.cjs` checks routes, image proportions, internal links and mobile navigation using Playwright and installed Microsoft Edge. Set `PLAYWRIGHT_PATH` if Playwright is outside the default module path.

`film-decode.js` is a worker that decodes the film pictures, and shrinks them on slower devices, so scrolling never waits for it. Raise its `?v=` in `home-film.js` when it changes.
- The film frames are stored in packs (`assets/film/*/a-0.pack` and so on): a list of names and sizes, then the files. The first pack holds frames from the whole film. `window.filmPacks` in `home-film-motion.js` gives the first frame of every other pack. Film and font files are cached for a year, so raise the `?v=` in `home-film.js` when a pack changes.
