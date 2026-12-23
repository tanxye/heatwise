# HeatWise (Stanford University Probability for AI final project)

 PAI portfolio: https://pai.stanford.edu/pai1/portfolio/fRMj7EyLPsXCBKlIOuNJEclGSQK2

 PAI certificate: https://pai.stanford.edu/pai1/certificate/36cprc

[Launch on GitHub Pages](https://tanxye.github.io/heatwise/) · [Vercel demo](https://heatwise-city-planner.vercel.app) · [Watch the 57-second demo](media/HeatWise.mp4) · [Read the research plan](research/RESEARCH-DESIGN.md)

**Has locally extreme heat become more likely?** Using NASA POWER data, I found that the modelled chance rose in **10 of 12 selected cities** from 1991 to 2020.

[![HeatWise, modelled increases in ten of twelve cities](media/HeatWise.png)](https://heatwise-city-planner.vercel.app)

## What I wanted to learn

Could a model that learns a long-term trend beat a simple seasonal baseline on future years? Before looking at the data, I was 90% confident that the chance of unusually hot days had risen in most cities. I defined most as at least seven of twelve. That confidence was my initial belief.

## Try it

Choose Singapore, July 15–22 and 30 °C. Of 240 historical days on those dates, 32 reached 30 °C. The planner counts past days. It cannot predict the weather on a particular trip.

The Probability for AI tab lets you change the city, date and year to compare the two models.

## How I tested it

- **Training** used 1991–2020. An event was a daily high above the local 90th percentile for that time of year, estimated with a circular 15-day window.
- **Models** compared a seasonal Bernoulli baseline with city-specific logistic regression using a year trend and an annual sine and cosine pair.
- **Testing** used 21,912 city-days from 2021–2025 once, after freezing the models and scoring rules.

| Test measure | Seasonal baseline | Logistic regression |
| --- | ---: | ---: |
| Total log10 likelihood, higher is better | −4212.28 | −4120.58 |
| Brier score, lower is better | 0.13211 | 0.13112 |
| Calibration average gap, lower is better | 6.37% | 5.41% |

The trend model won overall but only in **two of five individual years**. The yearly breakdown shows how much the apparent advantage varied. Leaving out one training year sometimes reversed the trend in Lagos. These selected cities cannot represent the whole world.

![Observed annual event rates and fitted trends for twelve cities](research/events.png)

## Run locally

With Node.js and npm installed, run the following in the repository root.

```sh
npm ci
npm run dev
```

Use `npm run build` for a production build. The React and TypeScript app uses bundled JSON and needs no API key. The lab scripts in [research](research/) document the original Python analysis with NumPy and Matplotlib. Raw records are excluded. The [saved results](research/results.json) and [evaluation protocol](research/protocol.md) let you inspect the experiment without running it again. The original test set has already been evaluated.

## Publishing

The Pages workflow builds the app when website files change on main. For a local Pages-style build use `npm run build -- --base=./`. Only the dist folder goes to Pages. Vercel hosts a separate static copy and needs a separate deployment when the app changes.

## Credits and learning context

Independent student project for Stanford’s Probability for AI course, built from the course starter. I chose the question, hypothesis and confidence, and approved the design, model comparison and interpretation. OpenAI Codex helped write and run the analysis, build and test the app, and create the presentation and repository materials. Microsoft Zira provided synthetic narration.

[Data sources and attribution](SOURCES.md) · NASA POWER T2M_MAX · CC BY 4.0
