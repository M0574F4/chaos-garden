# Chaos Garden

An interactive static visualization garden for GitHub Pages.

The site lives in `public/` and currently includes:

- A visualization picker shell for future simulations
- A seeded Galton board simulator where falling balls settle into a bell-shaped distribution
- Responsive controls for desktop and mobile
- Canvas rendering for animated simulations

Open `public/index.html` directly in a browser, or publish the `public/` folder with GitHub Pages.

## Structure

- `public/index.html`: static app shell
- `public/styles.css`: shared responsive interface styles
- `public/js/core/`: reusable utilities
- `public/js/visualizations/`: one file per visualization
- `public/js/app.js`: visualization registry bootstrap

## Suggested Roadmap

- Keep simple statistical and graph pieces in canvas or SVG.
- Use a small physics library only when collisions, constraints, or rigid bodies become central.
- Give every visualization a deterministic seed when randomness is involved.
