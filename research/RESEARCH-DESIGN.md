# HeatWise — research design (Stage 1: pre-analysis plan)

**Status:** LOCKED — PRE-ANALYSIS PLAN (student approved 2026-12-21)

## 1. Research question

Across a globally distributed sample of cities, has the probability of a locally extreme daily maximum temperature increased over 1991–2020, and how well do two probability models predict such events in the untouched 2021–2025 period?

HeatWise is an educational historical-climatology tool. It is **not** a weather forecast and must not imply that it can predict the weather on a particular future day.

## 2. Student's pre-analysis hypothesis

> I believe the probability of locally extreme heat has increased across most selected cities over recent decades. I am 90% confident.

Record this exact wording before examining the data. Do not rewrite it after seeing results. At the end, compare the evidence with the original hypothesis and confidence statement.

For the approved 12-city sample, define “most” before analysis as **at least 7 of the 12 cities**. The operational trend comparison will be each city's model-estimated average daily extreme-heat probability in 2020 versus 1991, averaging over the calendar year so that seasonality is held comparable. Compare identical month-days excluding February 29. Count strictly positive changes.

## 3. Confirmed student decisions

| Design element | Student decision |
|---|---|
| Data source | NASA POWER daily meteorological data |
| Geographic scope | Global |
| Event definition | Relative, location-specific extreme heat |
| Probability models | Both a historical Bernoulli/Binomial baseline and logistic regression |
| Locked test period | 2021–2025 |
| Initial hypothesis | Exact wording recorded in Section 2 |

## 4. Approved geographic sample

“Global” means a **sample of cities distributed across six inhabited continents**, not a statistically representative sample of every place on Earth. Approved roster: two cities per continent, with contrasting climate settings where practical.

| Continent | City | Approximate latitude | Approximate longitude | Sampling rationale |
|---|---|---:|---:|---|
| Africa | Nairobi, Kenya | -1.2921 | 36.8219 | Tropical highland |
| Africa | Lagos, Nigeria | 6.5244 | 3.3792 | Tropical coastal |
| Asia | Singapore | 1.3521 | 103.8198 | Equatorial, humid |
| Asia | Delhi, India | 28.6139 | 77.2090 | Monsoon-influenced, subtropical |
| Europe | London, UK | 51.5072 | -0.1276 | Temperate maritime |
| Europe | Athens, Greece | 37.9838 | 23.7275 | Mediterranean |
| North America | New York, USA | 40.7128 | -74.0060 | Humid continental |
| North America | Mexico City, Mexico | 19.4326 | -99.1332 | High-altitude subtropical |
| South America | Rio de Janeiro, Brazil | -22.9068 | -43.1729 | Tropical coastal |
| South America | Santiago, Chile | -33.4489 | -70.6693 | Mediterranean |
| Oceania | Sydney, Australia | -33.8688 | 151.2093 | Temperate/subtropical coastal |
| Oceania | Darwin, Australia | -12.4634 | 130.8456 | Tropical savanna |

Coordinates identify approximate city-centre grid requests, not a weather station or street-level location. NASA POWER's meteorological grid is coarse (about 0.5° × 0.625°, roughly 50 km); multiple nearby neighbourhoods are not distinguishable. If a location has insufficient valid data, document the exclusion and the rule for replacement before looking at outcomes; do not silently substitute a city.

## 5. Data source and extraction plan

- Dataset: NASA Prediction Of Worldwide Energy Resources (POWER), Daily API, point requests.
- Variable: `T2M_MAX` (daily maximum air temperature at 2 metres), using the Renewable Energy (`RE`) community parameter convention and metric units as returned by the API.
- Request training only from 1991-01-01 through 2020-12-31. Request 2021–2025 separately only after model and evaluation freeze.
- Time convention: explicitly request Local Solar Time (`time-standard=LST`) for daily boundaries aligned with local solar time.
- Spatial convention: one point request per city at the coordinates in the locked roster. Store the exact requested coordinates and the returned grid/location metadata.
- Preserve each raw JSON response unchanged, including headers/metadata and retrieval timestamp. Build cleaned CSVs separately.
- Verify parameter units, fill values, missingness and metadata from the actual response before converting or filtering. Do not assume a fill value without checking the response documentation/metadata. Never treat a fill value as a real temperature.
- NASA POWER meteorological data are gridded/reanalysis-based estimates, not direct measurements from a thermometer at the city centre. State this in the app and writeup.

## 6. Event definition: relative extreme heat

For each city and each calendar day, estimate a local seasonal threshold using **only 1991–2020 training data**:

1. Gather valid `T2M_MAX` values from a circular 15-calendar-day window (the target day plus/minus 7 days) across all years 1991–2020. Use a circular 365-day calendar excluding leap days from window samples. For February 29 interpolate adjacent thresholds and baseline probabilities. Use linear percentile interpolation.
2. Set the threshold to the 90th percentile of those values.
3. Label a day as an extreme-heat event (`X=1`) if its `T2M_MAX` is strictly greater than that threshold; otherwise `X=0`.
4. Missing or invalid temperature values are excluded from both the event count and denominator. Report valid sample size for every estimate.

This defines a locally unusual hot day relative to that city's own season. It does **not** mean that the same physical temperature is equally dangerous in every city. It also does not measure humidity, wind, solar radiation, personal exposure, or health risk.

The threshold is frozen after it is estimated from 1991–2020. Apply the same thresholds unchanged to 2021–2025. Never recompute thresholds using test-period temperatures.

## 7. Data split and locked-test protocol

- Training / model-development period: **1991–2020**.
- Locked test period: **2021–2025**, as selected by the student.
- Before opening the test data, finish and record data cleaning rules, event thresholds, model definitions, fitted training parameters, and evaluation metrics.
- Do not use 2021–2025 to select cities, set thresholds, choose predictors, tune model settings, or revise the hypothesis.
- Open the locked test period once for the final evaluation. If a data-quality defect is discovered, document it and follow a prewritten correction rule; do not use the test period for repeated model experimentation.

## 8. Approved probability models

### Model A — historical Bernoulli/Binomial baseline

**Story:** For a given city and calendar date window, each valid day is an extreme-heat event with a probability that depends on the time of year but not on the year. The event indicator for a day is Bernoulli with parameter `p(city, day-of-year)`. A count of events among `n` comparable days is modelled with a Binomial distribution.

**Parameter:** `p(city, day-of-year)`, estimated from the fraction of extreme-heat days in the 15-day calendar window in 1991–2020. This is a stationary seasonal baseline; it does not include a time trend.

### Model B — seasonal logistic regression with a linear time trend

**Story:** For each city, the chance that a day is an extreme-heat event depends on its year and its position in the seasonal cycle. The probability is the sigmoid of a weighted sum.

Approved equation with year_scaled = (year − 2005.5)/10 and day_of_year indexed from 1 on a common nonleap calendar (February 29 at 59.5):

`p = sigmoid(β0 + β1 × year_scaled + β2 × sin(2π × day_of_year / 365.25) + β3 × cos(2π × day_of_year / 365.25))`

**Parameters:** `β0` is the intercept; `β1` is the linear time-trend coefficient; `β2` and `β3` describe the seasonal cycle. Fit each city's coefficients using 1991–2020 only. A positive `β1` corresponds to increasing modelled odds of a locally extreme day over time, holding seasonal position constant. This association is not proof of causation.

Do not add predictors after seeing test results.

## 9. Evaluation plan

Evaluate both models on exactly the same valid daily observations in 2021–2025, using the frozen thresholds and training-fitted parameters.

- **Log10 likelihood score:** for binary outcomes, sum `x·log10(p) + (1−x)·log10(1−p)` across test days. Higher is better. Clip only at a documented tiny numerical bound to avoid taking a logarithm of zero.
- **Brier score:** mean squared difference between predicted probability and observed 0/1 outcome. Lower is better.
- **Calibration:** group predictions into predeclared probability bins and report the course's **average gap** between predicted probability and observed event frequency. Describe a model as calibrated, overconfident, or underconfident using the course terminology. Do not invent a second calibration score.
- Report valid test sample size and missingness per city. Compare models city-by-city and overall; do not let a city with more valid days silently dominate the global summary.

Daily heat events can cluster across consecutive days, so the independent-day assumption in a simple Bernoulli/Binomial story is an approximation. State this limitation, and avoid presenting naive independent-day confidence intervals as if they account for clustering. A later extension may use year-block resampling for uncertainty, but it must be explained plainly and must not change the locked-test protocol.

## 10. Intended app behaviour and wording

The React app will be self-contained: imported local JSON data only, no runtime API calls, and no external images/scripts. The app may show historical, date-conditioned likelihoods from the training climatology. It must label these as **historical heat likelihood**, not a forecast. The held-out 2021–2025 period is for evaluation and should not be used to tune the displayed model.

Use cautious language such as: “In the training record, X of N comparable days exceeded this city's local seasonal threshold.” Avoid “safe”, “dangerous”, “best day”, or precise health-risk claims. State that the grid is coarse and the app does not forecast weather or account for humidity and personal conditions.

## 11. Known limitations

- The selected cities are a purposeful global sample, not a random or population-weighted sample of the world.
- NASA POWER meteorological values are gridded estimates at coarse spatial resolution; they are not street-level observations.
- `T2M_MAX` alone is not a complete measure of heat stress. Humidity, wind, radiation, shade, duration, acclimatisation and personal health matter.
- A historical probability is not a specific-date weather forecast. Climate trends and unusual weather patterns can change future conditions.
- A 15-day moving window smooths seasonal variation; the choice should be declared in advance and not tuned against the locked test period.
- Daily heat events are temporally dependent, which weakens simple independent Bernoulli/Binomial uncertainty assumptions.

## 12. Stage gates

- **Stage 1 (complete):** preserve the hypothesis and decisions; agree the city roster and exact model stories; freeze this design before looking at data.
- **Stage 2:** acquire NASA POWER raw files; verify metadata, units, coverage and integrity; no test-set plots or model results.
- **Stage 3:** clean and explore only the training data; document exclusions and visualisations.
- **Stage 4:** estimate thresholds and fit both probability models on 1991–2020; save parameters and training summaries.
- **Stage 5:** open 2021–2025 once and evaluate; do not tune afterward.
- **Stage 6:** prepare compact, attributed app data and build the accessible React app under the starter bundle rules.
- **Stage 7:** write the two-page report or equivalent app explanation, 16:9 thumbnail, and video of no more than 60 seconds; update AI disclosure.


