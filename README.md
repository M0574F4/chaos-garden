# Chaos Garden

An interactive static visualization garden for GitHub Pages.

The site lives in `public/` and currently includes:

- A visualization picker shell for future simulations
- A seeded Law of Large Numbers simulator
- Responsive controls for desktop and mobile
- Canvas rendering for the running sample mean

Open `public/index.html` directly in a browser, or publish the `public/` folder with GitHub Pages.

## Suggested Roadmap

- Add a shared visualization registry in `public/app.js` once there are 3 or more pieces.
- Keep simple statistical and graph pieces in canvas or SVG.
- Use a small physics library only when collisions, constraints, or rigid bodies become central.
- Give every visualization a deterministic seed when randomness is involved.
