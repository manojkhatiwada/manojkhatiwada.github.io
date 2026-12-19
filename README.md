# manojkhatiwada.github.io

My personal portfolio website. **Live at [manojkhatiwada.github.io](https://manojkhatiwada.github.io/)**

## What's on the site

- **Home**: intro and key results
- **About**, **Education**, **Experience**
- **Projects**: featured work
- **Skills**, **Awards & Honors**, **Testimonials**
- **Games** ([games.html](games.html)):
  - [Snake](snake.html)
  - [Rock Paper Scissors](rps.html)
  - [Cosmos](cosmos.html), an interactive 3D particle Earth built with Three.js

## Built with

Plain HTML, CSS and JavaScript, with Three.js for the 3D portrait and globe, GSAP ScrollTrigger for motion, and the Geist typeface.
No build step is needed.

## Run locally

```bash
git clone https://github.com/manojkhatiwada/manojkhatiwada.github.io.git
cd manojkhatiwada.github.io
python3 -m http.server 8000   # then open http://localhost:8000
```

## Deployment

Every push to `master` deploys to GitHub Pages through [`.github/workflows/static.yml`](.github/workflows/static.yml).
