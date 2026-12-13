# Jiro Build sources

These are the files downloaded from [Jiro Build](https://jiro.build), stored here as
they were downloaded. The build doesn't compile them: `tsconfig` only covers `src/`.

The dashboard in `src/jiro/fintech/` is adapted from them. The adapted parts are:
- the structure,
- the Tailwind classes,
- the motion: springs, staggers, path drawing, the live feed and the sliding tooltip.

The demo numbers are replaced with MaxCrawler's real data, and the text is in Hebrew (RTL).

| File | Jiro slug | Used for |
| --- | --- | --- |
| AiBudgetTrackerHeroVelara.tsx | ai-budget-tracker-hero-velara | App shell: icon rail, search bar, purple CTA; balance card with bar chart and range buttons; "My Assets" list |
| Features02Velara.tsx | features-02-velara | Monthly-budget pill bar, Smart Alert list, mini stat cards with sparklines, pill labels |
| HeaderTallywise.tsx | ai-finance-agent-landing-page-tallywise | KPI tiles with progress ring and count-up, paired-bar chart with sliding tooltip and range toggle, live feed |
| CloseTallywise.tsx | ai-finance-agent-landing-page-tallywise | Progress ring with checklist (budget per category) |
| WhyChooseUs01Strova.tsx | why-choose-us-01-strova | Gauge with needle and ticks, glowing shimmer bars |
| CapabilitiesVeynx.tsx | capabilities-veynx | Liquid-edge progress bars with count-up |
| WhyChooseUsCrypto.tsx | why-choose-us-crypto | Area chart card with time-range tabs |
