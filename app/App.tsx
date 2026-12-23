import React, {useState} from 'react'
import calendar from './calendar.json'
import data from './heat.json'
import './HeatWise.css'

const cities = data.cities
type City = keyof typeof cities
const keys = Object.keys(cities) as City[]
const names = ['Seasonal baseline','Logistic regression']
const title = (s:string) => s.split('_').map(w=>w==='de'?w:w[0].toUpperCase()+w.slice(1)).join(' ')
const pct = (p:number) => (100*p).toFixed(2)+'%'
const diff = (p:number) => (p>0?'+':'')+(100*p).toFixed(2)+' pp'
const change = (c:City) => cities[c].annual[29]-cities[c].annual[0]
const months = 'January February March April May June July August September October November December'.split(' ')
const lengths = [31,29,31,30,31,30,31,31,30,31,30,31]
type Choice = {city:City,month:number,day:number}
function estimate({city,month,day}:Choice){
  const m=cities[city]
  const i=lengths.slice(0,month).reduce((a,b)=>a+b,0)+day-1-(month>1?1:0)
  const leap=month===1 && day===29
  const get=(a:number[])=>leap?(a[58]+a[59])/2:a[i]
  return {p:get(m.counts)/450,q:get(m.q),count:get(m.counts),leap}
}
type Trip={city:City,start:string,end:string}
function summarize(t:Trip,limit:number){
  const start=Date.parse(t.start), end=Date.parse(t.end)
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<start||end-start>365*86400000)return null
  const rows=[]
  for(let ms=start;ms<=end;ms+=86400000){
    const when=new Date(ms),month=when.getUTCMonth(),day=when.getUTCDate()
    const index=lengths.slice(0,month).reduce((a,b)=>a+b,0)+day-1
    const values=calendar[t.city][index]
    rows.push({label:months[month].slice(0,3)+' '+day,mean:values[0],n:values[1],hits:values[limit+2],...estimate({city:t.city,month,day})})
  }
  const n=rows.reduce((s,r)=>s+r.n,0), hits=rows.reduce((s,r)=>s+r.hits,0)
  return {rows,n,hits,rate:hits/n,mean:rows.reduce((s,r)=>s+r.mean*r.n,0)/n}
}
function TripCard({label,t,set,result,limit}:{label:string,t:Trip,set:(v:Trip)=>void,result:ReturnType<typeof summarize>,limit:number}){
  return <article aria-label={label}>
    <h3>{label}</h3>
    <label>City<select value={t.city} onChange={e=>set({...t,city:e.target.value as City})}>{keys.map(c=><option key={c} value={c}>{title(c)}</option>)}</select></label>
    <div className="tripDates">{(['start','end'] as const).map(k=><label key={k}>{k==='start'?'First day':'Last day'}<input type="date" min="1900-01-01" max="9999-12-31" value={t[k]} onChange={e=>set({...t,[k]:e.target.value})}/></label>)}</div>
    {!result?<p role="alert">Choose both dates in order, with a maximum of 366 days including both dates.</p>:<>
      <p><b>{result.rows.length} {result.rows.length===1?'day':'days'} in {title(t.city)}</b></p>
      <div className="metrics"><div>Average daily high<strong className="big">{result.mean.toFixed(1)} °C</strong></div>
      <div>Days at or above {limit} °C<strong className="big">{Math.round(result.rate*100)}%</strong></div></div>
      <p>On these calendar dates, {result.hits} out of {result.n} past days reached {limit} °C or more.</p>
      {result.rows.some(r=>r.leap)&&<p>February 29 has eight years of readings. Its unusually hot mark averages February 28 and March 1.</p>}
      <details><summary>See each day in {label}</summary>
        <p>“High” is the average daily maximum. “Hot above” marks unusually hot weather for that date. The last column counts past days reaching your chosen temperature.</p>
        <table><thead><tr><th>Date</th><th>High</th><th>Hot above</th><th>≥{limit}°</th></tr></thead>
          <tbody>{result.rows.map((r,i)=><tr key={i}><td>{r.label}</td><td>{r.mean.toFixed(1)}°</td><td>{r.q.toFixed(1)}°</td><td>{r.hits}/{r.n}</td></tr>)}</tbody></table>
      </details>
    </>}
  </article>
}
function Planner({active}:{active:boolean}){
  const [a,A]=useState<Trip>({city:'singapore',start:'2027-07-15',end:'2027-07-22'})
  const [b,B]=useState<Trip>({city:'singapore',start:'2027-12-15',end:'2027-12-22'})
  const [compare,toggle]=useState(false)
  const [limit,setLimit]=useState(30)
  const [activity,setActivity]=useState('Travel')
  if(!active)return null
  const first=summarize(a,limit),second=compare?summarize(b,limit):null
  const gap=first&&second?Math.round(first.rate*100)-Math.round(second.rate*100):0
  return <section><h2>Plan a trip or event</h2>
    <p>Choose the first and last day of your plans. For a single event, use the same date twice. We look up those calendar dates in 1991–2020, so changing the year only affects leap days.</p>
    <div className="pair"><label>What are you planning?<select value={activity} onChange={e=>setActivity(e.target.value)}><option>Travel</option><option>Outdoor event</option><option>Sports or hiking</option></select></label>
    <label>When would you change plans? <b>{limit} °C</b><input type="range" min="0" max="45" value={limit} onChange={e=>setLimit(Number(e.target.value))}/></label></div>
    <p>Choose a temperature that matters to you. The starting value of 30 °C is an example, not a safety limit.</p>
    <label><input type="checkbox" checked={compare} onChange={e=>toggle(e.target.checked)}/> Compare another date range or city</label>
    <div className={compare?'pair':''}>
      <TripCard label="Plan A" t={a} set={A} result={first} limit={limit}/>
      {compare&&<TripCard label="Plan B" t={b} set={B} result={second} limit={limit}/>}
    </div>
    {first&&(!compare||second)&&<div className="note" role="status"><h3>What this means for your plans</h3>
      <p>{second?(gap===0?'Both plans have the same share of days at your chosen temperature or higher, rounded to the nearest percent. Heat alone gives little reason to prefer either.':<>If you want a smaller share of days reaching {limit} °C, <b>Plan {gap>0?'B':'A'}</b> had the lower share of those days. Compare the daily averages too, especially if one trip is longer.</>):first.hits===0?'No recorded days in this sample reached your chosen temperature. It can still happen.':<>{first.hits} of {first.n} past days reached {limit} °C or more. {first.rate>=.5?'That happened on at least half the days, so build flexibility into your schedule.':'Keep a backup plan even if those temperatures were less common.'}</>}</p>
      <p>{activity==='Travel'?'If the forecast turns hot, move long walking tours to cooler hours and keep an indoor stop available. Avoid a tightly packed afternoon outdoors.':activity==='Outdoor event'?'Arrange shade, drinking water and an indoor alternative. If heat is forecast, shorten outdoor sessions or move them to cooler hours. Avoid long queues in direct sun.':'Choose a cooler time for strenuous activity, plan water and rest breaks, and avoid hard exercise during the hottest hours. Be ready to postpone.'}</p>
    </div>}
    <h3>Before you commit</h3>
    <p>These are past daily highs. They cannot tell you which day will be hottest or the chance of at least one hot day on your trip. Today’s climate may differ. Humidity, shade, wind, activity and individual needs also matter.</p>
    <p>Check local forecasts and official heat alerts before booking when available, then again close to the event. Forecasts can change. Follow local advice and make the final decision based on conditions and the people attending.</p>
    <p>Planning guidance adapted from <a href="https://www.cdc.gov/heat-health/risk-factors/heat-and-athletes.html">CDC heat and outdoor activity guidance</a>.</p>
    <details><summary>How these figures differ from the research</summary>Each calendar date contributes every available training observation. The share counts daily highs at or above your chosen temperature. The research uses a different question, counting days strictly above a local 90th percentile in a 15-day seasonal window.</details>
  </section>
}
function Plot({city,bins}:{city:City,bins?:number[][]}){
  const m=cities[city]
  const limit=bins?.length ? .4 : Math.ceil(Math.max(...m.observed,...m.annual)*5)/5
  const x=(i:number)=>100*i/29
  const y=(v:number)=>100*(1-v/limit)
  const points=(a:number[])=>a.map((v,i)=>x(i)+','+y(v)).join(' ')
  return <figure>
    <figcaption>{bins?'Observed event rate':'Annual share of extreme days in '+title(city)}</figcaption>
    {!bins && <p><b className="obs">● Observed</b>　<b className="fit">━ Fitted probability</b></p>}
    <div className="plot">
      {[0,.25,.5,.75,1].map(f=><span key={f} style={{bottom:100*f+'%'}}>{Math.round(limit*f*100)}%</span>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {bins?<path d="M0 100L100 0" stroke="#a13a08" strokeDasharray="6 4" vectorEffect="non-scaling-stroke"/>:
        <><polyline points={points(m.observed)} stroke="#00685b" fill="none" vectorEffect="non-scaling-stroke"/>
        <polyline points={points(m.annual)} stroke="#a13a08" strokeWidth="3" fill="none" vectorEffect="non-scaling-stroke"/></>}
      </svg>
      {bins?bins.map(([k,n,p,o])=><b key={k} style={{left:100*p/limit+'%',top:y(o)+'%'}} title={n+' days · predicted '+pct(p)+' · observed '+pct(o)}/>):
      m.observed.map((v,i)=><b key={i} style={{left:x(i)+'%',top:y(v)+'%'}} title={(1991+i)+' · observed '+pct(v)+' · fitted '+pct(m.annual[i])}/>)}
    </div>
    <div className="axis">{(bins?['0%','10%','20%','30%','40%']:['1991','2020']).map(t=><span key={t}>{t}</span>)}</div>
    {bins?<div className="caption">Predicted probability</div>:<>
      <p>Dots show the actual yearly rates. The smooth line estimates the trend. Individual years can move in either direction.</p>
      <details><summary>Read annual values</summary><table><thead><tr><th>Year</th><th>Observed</th><th>Fitted</th></tr></thead>
      <tbody>{m.annual.map((v,i)=><tr key={i}><td>{1991+i}</td><td>{pct(m.observed[i])}</td><td>{pct(v)}</td></tr>)}</tbody></table></details></>}
  </figure>
}
export default function App(){
  const [tab,setTab]=useState(0)
  const [city,setCity]=useState<City>('singapore')
  const m=cities[city]
  const [days,setDays]=useState(30)
  const [year,setYear]=useState(2020)
  const [month,setMonth]=useState(6)
  const [day,setDay]=useState(15)
  const lesson=estimate({city,month,day})
  const dateLabel=months[month]+' '+day
  const season=lesson.leap?59.5:lengths.slice(0,month).reduce((a,b)=>a+b,0)+day-(month>1?1:0)
  const angle=2*Math.PI*season/365.25
  const z=m.b[0]+m.b[1]*(year-2005.5)/10+m.b[2]*Math.sin(angle)+m.b[3]*Math.cos(angle)
  const total=(i:number,k:'log'|'brier'|'gap')=>keys.reduce((t,c)=>t+cities[c].scores[i][k],0)/(k==='log'?1:keys.length)
  return <main className="hw">
    <header><div className="sun" aria-hidden="true"/><b>PROBABILITY FOR AI　 /　 12 CITIES</b><h1>HeatWise</h1><div className="intro">{tab===0?'Planning a trip or an outdoor event? See how hot it got around your dates in past years.':<>Has extreme heat become more likely? From 1991 to 2020, the modelled probability rose in <strong>10 of 12 cities</strong>.</>}</div></header>
    <nav aria-label="Sections">{['Date planner','Climate insights','Model results','Methods','Probability for AI'].map((s,i)=><button key={s} aria-pressed={i===tab} onClick={()=>setTab(i)}>{s}</button>)}</nav>
    <Planner active={tab===0}/>
    {tab===1 && <section><h2>10 of 12 cities showed an increase</h2>
      <p>“I believe the probability of locally extreme heat has increased across most selected cities over recent decades. I am 90% confident.”</p>
      <p>My original 90% was a personal belief. The count of cities describes this sample. It cannot tell us the probability that the hypothesis is true. I set the criterion at seven cities before analysis.</p>
      <p className="note">The evidence supports my hypothesis for these selected cities. The trend model improved overall predictions, but its advantage varied by year.</p>
      <h3>Modelled change from 1991 to 2020</h3>
      <p>Annual averages on the same 365 days, in percentage points (pp). Choose a city for details.</p>
      <p>The direction held in 11 cities when we left out one year at a time. Lagos was the exception. Its small estimated decline sometimes became a slight increase.</p>
      {[...keys].sort((a,b)=>change(b)-change(a)).map(c=><button className="row" key={c} aria-pressed={city===c} onClick={()=>setCity(c)}><span>{title(c)}</span><span className="track"><i style={{width:Math.abs(change(c))*350+'%',left:(26+Math.min(0,change(c))*350)+'%',background:change(c)>0?'#aa410f':'#00685b'}}/></span>{diff(change(c))}</button>)}
      <article aria-live="polite"><h3>{title(city)}</h3>{pct(m.annual[0])} in 1991 → {pct(m.annual[29])} in 2020
      <Plot city={city}/>
      <p>Leaving out one year at a time and keeping thresholds fixed gave changes from {diff(m.range[0])} to {diff(m.range[1])}. This checks sensitivity to individual years. It is not a confidence interval.</p></article></section>}
    {tab===2 && <section><h2>How well did the models predict?</h2>
      <p>Locked test set · 2021–2025 · 21,912 valid days · 0 missing. Logistic regression scored higher in 8 cities and 2 of 5 years.</p>
      <div className="pair">{names.map((s,i)=><article key={s}><h3>{s}</h3>Log₁₀ likelihood <strong className="big">{total(i,'log').toFixed(2)}</strong>Brier {total(i,'brier').toFixed(5)}<br/>Average gap {pct(total(i,'gap'))}</article>)}</div>
      <p>Higher total log₁₀ likelihood wins. Lower Brier and average gap are better. Each city contributes equally.</p>
      <h3>Logistic minus baseline score per day</h3>
      {data.delta.map((d,i)=><div key={i}>{2021+i}　{d>0?'+':''}{d.toFixed(5)}</div>)}
      <p>Only five years were available. Gains in 2023 and 2024 outweighed smaller losses in other years.</p>
      <label>Inspect a city<select value={city} onChange={e=>setCity(e.target.value as City)}>{keys.map(c=><option key={c} value={c}>{title(c)}</option>)}</select></label>
      <p>{m.events} extreme days out of {m.n} valid days · {1826-m.n} missing</p>
      <p>Each dot groups days with similar predictions. The dashed line marks perfect calibration. Above it, heat occurred more often than predicted. Small groups can give unstable rates, so check the day counts below each chart.</p>
      {m.scores.map((s,i)=><article key={i}><h3>{names[i]}</h3>Score {s.log.toFixed(2)} · Brier {s.brier.toFixed(5)} · Average gap {pct(s.gap)}
      <Plot city={city} bins={s.bins}/><details><summary>Calibration by probability group</summary><table><thead><tr><th>Days</th><th>Predicted</th><th>Observed</th></tr></thead><tbody>{s.bins.map(([k,n,p,o])=><tr key={k}><td>{n}</td><td>{pct(p)}</td><td>{pct(o)}</td></tr>)}</tbody></table></details></article>)}</section>}
    {tab===3 && <section><h2>From temperature to probability</h2>
      <h3>What counted as extreme?</h3><p>We used the <a href="https://power.larc.nasa.gov/docs/services/api/temporal/daily/">NASA POWER Daily API</a> to obtain daily maximum air temperature at two metres (T2M_MAX, local solar time). All 131,496 training records passed coverage and missing-value checks. For each city and date we pooled the surrounding seven days on either side plus the date itself over 1991–2020, wrapping around New Year. A day counted only if it exceeded the linearly interpolated 90th percentile of these 450 values. February 29 uses adjacent-day averages and stays out of the windows.</p>
      <h3>Two probability models</h3><p>The seasonal baseline treats a day as a Bernoulli trial with probability p. Under independence the count in n comparable days is Binomial(n,p). We estimate p by counting events in the same window and dividing by 450. The planner shows this historical estimate.</p>
      <p>Logistic regression fits four parameters per city by maximum likelihood. The sigmoid turns a weighted sum into a probability. A linear year term captures a trend and one sine/cosine pair captures an annual cycle.</p>
      <details><summary>Equation and fitted parameters</summary><p>p = 1 / (1 + exp(−s)), where s = b₀ + b₁(year − 2005.5)/10 + b₂ sin(t) + b₃ cos(t). Here t = 2π × calendar day / 365.25, counting from 1 with February 29 at 59.5.</p>{keys.map(c=><p key={c}>{title(c)} · {cities[c].b.map(x=>x.toFixed(4)).join(', ')}</p>)}</details>
      <h3>One locked test</h3><p>We froze thresholds, fitted parameters and scoring rules before opening 2021–2025 once. Score adds log₁₀ of the probability assigned to each actual outcome. Brier averages squared errors against zero or one. Average gap weights the absolute difference between mean prediction and observed rate in each five-percentage-point group by its share of days.</p>
      <p>A calibrated model predicts rates close to observed frequencies. For predictions below 50%, a model that too often expects a non-event is overconfident when observed heat exceeds predictions, and underconfident in the reverse case.</p>
      <h3>Limits</h3><p>Heat clusters over consecutive days, weakening the independence assumption. These deliberately chosen cities cannot represent the world. A fitted trend does not establish a cause. Coarse grid estimates miss street-level differences, humidity, wind, shade and individual health factors.</p>
      <p>I chose the hypothesis, design and interpretation. OpenAI Codex assisted with data processing, modelling, evaluation, visualizations and website development.</p></section>}
    {tab===4 && <section>
      <h2>Probability for AI in HeatWise</h2>
      <p>How can a day be unusually hot in London but ordinary in Singapore? Start with one date, turn a temperature into a yes-or-no outcome, then see how a model learns from thousands of those outcomes.</p>
      <article>
        <h3>From a temperature to a probability</h3>
        <label>Explore a city<select value={city} onChange={e=>setCity(e.target.value as City)}>{keys.map(c=><option key={c} value={c}>{title(c)}</option>)}</select></label>
        <div className="dates"><label>Month<select value={month} onChange={e=>{const next=Number(e.target.value);setMonth(next);setDay(Math.min(day,lengths[next]))}}>{months.map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>
        <label>Day<select value={day} onChange={e=>setDay(Number(e.target.value))}>{Array.from({length:lengths[month]},(_,i)=><option key={i}>{i+1}</option>)}</select></label></div>
        <p>In {title(city)}, a daily high above {lesson.q.toFixed(2)} °C on {dateLabel} counts as unusually hot. We call that outcome X = 1. Otherwise X = 0. This binary <b>random variable</b> follows a <b>Bernoulli</b> model.</p>
        <p>The local cutoff is the 90th percentile. To estimate the chance of an event, we count days within seven days either side of the chosen date, including the date itself, on a 365-day calendar across 30 years. We compare each day with its own cutoff.</p>
        <div className="note"><b>{lesson.leap?'February 29 uses the average of the February 28 and March 1 estimates. Its fitted value uses the midpoint of those dates for every year.':lesson.count+' events ÷ 450 days ='} {pct(lesson.p)}</b><br/>This is a conditional probability estimate. It depends on the city and time of year.</div>
        <label>Number of comparable days · {days}<input type="range" min="1" max="100" value={days} onChange={e=>setDays(Number(e.target.value))}/></label>
        <p role="status">Expected count = {days} × {pct(lesson.p)} ≈ <b>{(days*lesson.p).toFixed(2)} unusually hot days</b>.</p>
        <p>An expected value is a long-run average. A single group of days always has a whole-number count. If the days were independent with the same chance p, that count would follow a <b>Binomial</b> distribution. Heatwaves make nearby days dependent.</p>
      </article>
      <article>
        <h3>How the model learns a trend</h3>
        <p>The baseline uses the same probability every year. Logistic regression lets it change. Try moving the year while keeping {dateLabel} and {title(city)} fixed.</p>
        <label>Training year · {year}<input type="range" min="1991" max="2020" value={year} onChange={e=>setYear(Number(e.target.value))}/></label>
        <div className="note" role="status">For the seasonal position of {dateLabel} in the {year} model calculation, the fitted chance was <b>{pct(1/(1+Math.exp(-z)))}</b>. The baseline was {pct(lesson.p)}.</div>
        <p>Each city has four fitted parameters. A starting value, a year trend and two seasonal terms combine into a number z. The <b>sigmoid</b> converts it into a probability between 0 and 1.</p>
        <p>z = {z.toFixed(3)}　·　p = 1 / (1 + exp(−z))</p>
        <p><b>Maximum likelihood estimation</b> finds the weights that make the recorded sequence of hot and ordinary days most likely under the model. The Methods tab lists all 48 coefficients.</p>
      </article>
      <article>
        <h3>Can the model handle unseen years?</h3>
        <p>We learned from 131,496 days in 1991–2020 and froze the models before evaluating 21,912 days in 2021–2025. This prevents test information leaking into training and checks <b>generalization</b>.</p>
        <p><b>Log₁₀ likelihood</b> adds up the log probabilities assigned to what actually happened. Confident mistakes are costly. Higher is better.</p>
        <p><b>Brier score</b> averages the squared distance from each prediction to the actual 0 or 1. Lower is better.</p>
        <p><b>Calibration</b> asks whether predicted chances match observed frequencies. We group similar predictions and measure the average gap, weighting groups by their number of days.</p>
        <p>Logistic regression improved all three measures overall but won on log₁₀ likelihood in just two of five years. That’s why a better average score doesn’t guarantee a better prediction every year.</p>
        <p><b>Uncertainty</b> also matters for trends. Leaving out one training year at a time changed the direction of the fitted trend in Lagos. The 12 cities were deliberately selected, so we cannot apply their results to the whole world or infer what caused the changes.</p>
        <button onClick={()=>setTab(2)}>Compare the test scores</button>
      </article>
    </section>}
    <footer>Data: <a href="https://power.larc.nasa.gov/">NASA POWER</a> · T2M_MAX · <a href="https://registry.opendata.aws/nasa-power/">CC BY 4.0</a> · Derived estimates by HeatWise</footer>
  </main>
}



