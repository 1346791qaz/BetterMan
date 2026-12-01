# BetterMan

A habit tracker built as a fantasy MMO-style game. Finish real-world duties, level up your jobs (Husband, Father, Gardener...), keep your Chains alive, open crates and earn real-world Boons.

- Design: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)
- Runs entirely on your phone as an installable web app. Saves stay on the device; use Settings → Backup to export.

## Develop

```
npm install
npm run dev      # local dev server
npm test         # engine unit tests
npm run build    # production build in dist/
```

Pushing to the default branch deploys to GitHub Pages via `.github/workflows/deploy.yml`.
