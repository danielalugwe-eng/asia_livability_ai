import { Link, useLocation } from "react-router";
import { Panel, PillarIcon } from "../components";
import { FILES, type Core } from "../lib/data";
import { carriedShare } from "../lib/indicators";
import { CrimeNote } from "../Weights";
import { DEFAULT_WEIGHTS, PILLARS, PILLAR_LABELS } from "../lib/score";
import { nameOf } from "../lib/view";

export default function Method({ core }: { core: Core }) {
  const { manifest } = core;
  const { search } = useLocation();
  const latest = core.scores.filter((r) => r.year === manifest.latest_year);
  return (
    <>
      <h1>Data and method</h1>
      <p className="lead">Where the numbers come from, and how they become one score.</p>
      <div className="grid">
      <Panel icon="scale" title="How the score works" className="wide">
      <ol className="steps">
        <li>Each indicator is placed on a 0 to 100 scale between fixed limits. Where lower is better, the score is reversed.</li>
        <li>A pillar is the average of its available indicators, and needs at least half of them.</li>
        <li>The overall score is the weighted average of the pillars, and needs at least four.</li>
        <li>Gaps between real years are filled with a straight line. The last real value is carried forward for up to 3 years.</li>
        <li>If a country’s newest figure for an indicator is older than that, the indicator is left out of that country’s score in every year. The country page names it.</li>
        <li>GDP and income per person are in constant prices, so inflation does not count as progress.</li>
        <li>The headline score uses the newest figure for every indicator. Each country page shows the year of each figure.</li>
        <li>Some series start later than others. In the year a series starts, a country’s score can move only because there is more to count. The country page shows when each figure starts.</li>
      </ol>
      <table>
        <thead><tr><th>Pillar</th><th>Default weight</th></tr></thead>
        <tbody>{PILLARS.map((p) => <tr key={p}><td><PillarIcon pillar={p} /> {PILLAR_LABELS[p]}</td><td>{Math.round(DEFAULT_WEIGHTS[p] * 100)}%</td></tr>)}</tbody>
      </table>
      </Panel>
      <Panel icon="search" title="Missing data" className="wide">
      <p>In {manifest.latest_year}, {latest.filter((r) => r.overall === null).length} of {latest.length} countries had too little data to rank.</p>
      <p>{carriedShare(core)}% of the values behind the {manifest.latest_year} score are carried forward from the 3 years before, because nothing newer is published.</p>
      <CrimeNote core={core} />
      <p>
        {core.quality.omitted.length} old series are left out, and {core.quality.rejected.length} impossible zero value was set aside.
        Large yearly jumps in the source data are kept, because they may be real. They are listed here.
      </p>
      <details>
        <summary>{core.quality.jumps.length} sudden jumps in the source data</summary>
        <ul>{core.quality.jumps.map((j) => <li key={j.iso3 + j.indicator + j.year}>{nameOf(core, j.iso3)}, {j.name.toLowerCase()}, {j.year}: {j.before.toLocaleString("en")} to {j.after.toLocaleString("en")}</li>)}</ul>
      </details>
      </Panel>
      <Panel icon="coins" title="Money and cost of living" className="wide">
        <ul>
          <li>These figures stand beside the score. They never change it.</li>
          <li>“What costs $100 in the US” is the World Bank price level of what households buy. It is an average for the whole country and fits broad comparisons, not exact ones.</li>
          <li>The food figure is the World Bank’s cost of the cheapest healthy diet, changed to US dollars with the average rate of the same year.</li>
          <li>Exchange rates come from an open daily feed. The site keeps the rate of the day shown, not a live one. A rate far from the World Bank’s yearly average is stopped or carries a warning.</li>
          <li>Where no single rate can be trusted, the site shows none.</li>
        </ul>
      </Panel>
      <Panel icon="map-pin" title="Places and distances" className="wide">
        <ul>
          <li>Cities have 100,000 people or more, or are the capital. Countries with few of these also show smaller towns of 15,000 people or more, up to ten places in all. Settlements in occupied land, as the source marks them, are not listed.</li>
          <li>Airports are the ones the source marks as open with scheduled flights. An airport can lose its flights before the source notices.</li>
          <li>The distance is a straight line over the globe. The flying time is an estimate from that line at 750 to 900 km an hour, plus time to climb and land.</li>
          <li>We show no flight routes, because we found no free and current source for all of Asia. The best-known open list stopped in 2014.</li>
        </ul>
      </Panel>
      <Panel icon="lightbulb" title="Culture tips" className="wide">
        <ul>
          <li>They are things that can surprise a newcomer. They never change the score.</li>
          <li>Each tip is in our own words and links to its source. Manners come mostly from <a href="https://en.wikivoyage.org/">Wikivoyage</a>, a travel guide that volunteers write (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, and so are the tips we took from it). Most rules of law come from the <a href="https://www.gov.uk/foreign-travel-advice">UK government’s travel advice</a> (Open Government Licence v3.0).</li>
          <li>People and places differ, so a tip says what is common, not what everyone does. Where we found no source we trust, for example about tipping, we say nothing.</li>
          <li>They are not legal advice, and laws change. Read the official advice before you travel.</li>
        </ul>
      </Panel>
      <Panel icon="triangle-alert" title="Take care" className="wide">
        <ul>
          <li>These are warnings about theft, scams and places to stay out of. They never change the score.</li>
          <li>All of them come from one source, the <a href="https://www.gov.uk/foreign-travel-advice">UK government’s travel advice</a> (Open Government Licence v3.0), in our own shorter words. It is written for British travellers, so check what your own government says too.</li>
          <li>“Do not go” is where it advises against all travel. “Only go if you must” is where it advises against all but essential travel. We shorten long lists of places, so read the official page for the exact borders.</li>
          <li>Safety can change in a day and we check by hand. When the last check is more than 30 days old, the page says so.</li>
          <li>A country with few warnings is not proven safe, and most visits to a country with many go well.</li>
        </ul>
      </Panel>
      <Panel icon="search" title="Find my three">
        <ul>
          <li>It takes the three highest scores with your weights, after your price limit and the countries you turned down.</li>
          <li>“For” names topics where a country is in the best third, and prices at least 20% below the middle country. “Against” names topics in the lower half, prices at least 25% above the middle country, and prices that rose 10% or more in a year.</li>
          <li>It does not know about wars, visas, jobs or laws. The official travel warning stands under each country, but it does not change the list.</li>
        </ul>
      </Panel>
      <Panel icon="landmark" title="Sources and licences">
      <ul>{manifest.sources.map((s) => <li key={s.name}><a href={s.url}>{s.name}</a>: {s.licence}</li>)}</ul>
      <p><Link to={{ pathname: "/changes", search }}>What changed in the data</Link></p>
      <p>Data built on {manifest.build_date}. Scoring limits version {manifest.goalpost_version}.</p>
      <p>Icons: <a href="./licences/lucide.txt">Lucide</a> (ISC licence). Flags: <a href="./licences/flag-icons.txt">flag-icons</a> (MIT licence); for Afghanistan it is the flag that the United Nations uses. <a href="./licences/third-party.md">Licences of the code libraries</a>. Map shapes: Natural Earth (public domain).</p>
      </Panel>
      <Panel icon="layers" title="How it was built" className="wide">
        <p>A Python program downloads the data, checks it, scores it and tests the forecasts. This site then shows the result in the browser, with no server. It is a portfolio project, built with Claude, an AI coding assistant, under the owner’s direction. Claude also wrote the country texts and checked them against the linked sources. No human expert has checked them.</p>
        <p><a href="https://github.com/danielalugwe-eng/asia_livability_ai">Code, tests and decisions on GitHub</a></p>
      </Panel>
      <Panel icon="layers" title="Downloads" className="wide">
      <ul>{Object.values(FILES).map(([file]) => <li key={file}><a href={`./data/${file}`} download>{file}</a></li>)}</ul>
      </Panel>
      </div>
    </>
  );
}
