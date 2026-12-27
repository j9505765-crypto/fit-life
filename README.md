# Fit Life

Fit Life is a complete, playable life simulation game inspired by the readable decision-driven structure of life sims: create a character, start at birth, press **AGE UP** every year, make choices, and live with the consequences.

## Play

Open the deployed webapp, randomize or customize a character, and begin. Saves are stored locally in your browser (up to 12 lives), so refreshing keeps your progress.

## Game systems

- Character creation: random/custom name, gender, country, birthplace, poor/middle-class/wealthy family, parents, siblings, starting stats
- Yearly progression from newborn to old age and death
- Branching contextual events with choices that affect stats, money, bonds and future options
- Activities: gym, walking, meditation, reading, hobbies, parties, vacations, shopping, appearance clinic, doctors, lottery
- Education: grades, study hard, skip class, scholarships, university majors, student loans, dropping out, degrees
- Careers: entry jobs, professional and executive roles, salary after tax, performance, promotion, resignation, retirement pension
- Business: start and expand businesses, yearly profit/loss, sell for value
- Relationships: friends, dating, proposal, marriage, children, adoption, cheating, breakup, divorce, family time
- Crime and law: shoplifting, scams, robbery, prison sentences, good behaviour, criminal record
- Money: cash, savings interest, investments, debt interest, loans, homes, cars, property appreciation, vehicle depreciation, full transaction history
- Health: doctors, therapy, rehab/addiction, rest, age-related health drift and death risk
- Legacy: life score, lifetime earnings, peak net worth, achievements, final timeline, continue as a child/generation

## Run locally

```bash
npm install
npm run dev
```

Create a production build:

```bash
npm run build
```

## Tech

React + TypeScript + Vite. The pure game engine lives in `src/game/engine.ts`; the UI is in `src/App.tsx`. No backend is required — saves persist in `localStorage`.
