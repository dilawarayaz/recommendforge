# RecommendForge — AI Movie Recommendation Lab

Rate a few movies and watch collaborative filtering learn your taste — live in your browser.

**Live demo:** https://recommendforge-dilawars-projects-825d5766.vercel.app/

## What it does

Netflix does not read your mind. It reads people like you. RecommendForge shows exactly how:

- **Rate 24 movies** (or load a taste preset: Action fan, Sci-fi nerd, Romance lover, Family night)
- A real **matrix factorization** model (5 latent factors, SGD, 350 epochs) trains instantly on your ratings plus a simulated community of 60 movie fans (~1,000 ratings)
- **Live recommendations** with predicted star ratings and match percentages
- **Taste profile** — genre affinities inferred from your ratings
- **Fans like you** — nearest neighbours in latent-factor space, and what they loved that you have not rated
- **Latent map** — every movie plotted in the model's hidden dimensions, with you as the star
- **Cold-start demo** — clear all ratings and see why new users are hard to recommend for
- Copyable picks report

Model error drops from ~0.64 to ~0.28 stars during training. Nobody tells the model what "Sci-Fi" means — it discovers taste clusters purely from who liked what, the same idea behind Netflix Prize-winning systems.

## Tech stack

- Next.js 14 (App Router) + React 18
- TypeScript
- Tailwind CSS
- 100% client-side — no API keys, no backend, ratings never leave the page
- Engine unit tests: `test-lib.mts` (18/18 pass)

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Honest note

The 60 community fans are simulated so the tool works with zero sign-up. The algorithm — matrix factorization with biases, trained by stochastic gradient descent — is the real thing.

Built by [Dilawar Ayaz](https://github.com/dilawarayaz) as part of a daily build-in-public portfolio series.
