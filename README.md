# Beats 3 — Responsive Headphones Landing Page

Responsive dark product landing page for Beats 3 wireless headphones built with semantic HTML5, CSS Grid/Flexbox, and vanilla JavaScript.

## What Was Fixed
- Moved `index.html`, `style.css`, and `script.js` to the repository root so GitHub Pages and static hosts serve it cleanly without 404s.
- Replaced broken external `codejs.com` asset links (which returned `text/html` instead of images) with self-contained local images and SVGs in `assets/img/`.
- Fixed gradient heading visibility, header contrast, responsive product layout, and missing `ScrollReveal` / null-DOM guards in `script.js`.
- Added working **Add to Bag** counter + toast notifications and form submission feedback.

## Local Preview
Open `index.html` directly or serve the folder with any static server:
```bash
python -m http.server 8000
```
