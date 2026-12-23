# Sources



| Data / source | Where it came from | License / terms |
|---|---|---|
| NASA POWER daily meteorological data (`T2M_MAX`, Renewable Energy community, point API) | https://power.larc.nasa.gov/docs/services/api/temporal/daily/ | NASA POWER Open Data Registry states there are no restrictions on use/access/download and requests citation; Creative Commons Attribution 4.0 (CC BY 4.0). Attribute NASA POWER. https://registry.opendata.aws/nasa-power/ |
| NASA POWER data processing methodology | https://power.larc.nasa.gov/docs/methodology/data/processing/ | Documentation; cite NASA POWER. |
| NASA POWER API request tutorial | https://power.larc.nasa.gov/docs/tutorials/service-data-request/api/ | Documentation; cite NASA POWER. |

HeatWise used NASA POWER Daily API (RE, T2M_MAX, local solar time, Celsius) at https://power.larc.nasa.gov/api/temporal/daily/point for 1991–2020 training and 2021–2025 evaluation. Training headers identify POWER and MERRA2. Exact requests, timestamps and SHA-256 hashes are retained locally outside this repository. HeatWise derived thresholds, probabilities and charts from these records.

The range planner uses the same NASA POWER 1991–2020 training records. Calendar-day means and counts at whole-degree cutoffs from 0 through 45 °C are descriptive summaries. No live forecast data is imported.

Planning guidance adapted from CDC, Heat and Athletes, https://www.cdc.gov/heat-health/risk-factors/heat-and-athletes.html (US federal public health guidance, paraphrased with attribution, no external images or logos).

