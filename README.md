# EJ Binitie: 3D Portfolio Room

Open the presentation by double-clicking **start.bat**. It serves this folder at http://localhost:8765 and opens your browser.
Opening `index.html` directly from the file won't work, because browsers block 3D modules on `file://`.

## Going live
Upload the **whole folder** to any static host, for example Netlify Drop (drag the folder in), Vercel, or GitHub Pages. No build step is needed.

## Controls
- **→ / ←**: next / previous slide. Each slide shows its title, then the rest of its content flows in on its own. After a section's last slide, → takes you back to the room, and → again goes to the next stop.
- **Click a station** (Vault, Lab, Atelier, the floating drone) to step in.
- **Click any image** to inspect it. Click again to zoom, then move the mouse to pan. While inspecting, ← → move between images.
- **Click a link**: it opens in a window beside the slide (spatial "side quest"), and the slide zooms out to the left.
- **Esc**: close the window, leave the station, then back to the menu.

Tour order: Vault (02) → Lab (03 to 05) → Atelier (06 to 13) → What comes next (14).

## Rehearsal shortcuts
`?goto=atelier&slide=3`, `?goto=lab&slide=2&open=pop-site`, `?goto=room`
Stations: vault, lab, atelier, next. Slide numbers count from 0 within a station.

## Swap in your own 3D models
Put `.glb` files in `/models` and set their paths in `js/config.js` (`atelier`, `lab`, `next`).
Each one replaces the built-in version and is auto-scaled to the same footprint. You can also add free-placed models under `EXTRA_MODELS`.

## Editing content
- Slide text and images: `js/slides.js` (`data-s="n"` = the order content flows in after the title)
- Links / side windows: `LINKS` in `js/slides.js`
- GitHub repo content is cached in `data/github.js` so it loads instantly and works offline. If a repo is private, the window shows a lock card instead.
