import { FILES, type Core } from "../lib/data";
import { DEFAULT_WEIGHTS, PILLARS, PILLAR_LABELS } from "../lib/score";

export default function Method({ core }: { core: Core }) {
  const { manifest } = core;
  const latest = core.scores.filter((r) => r.year === manifest.latest_year);
  const estimated = core.indicators.filter((r) => r.year === manifest.latest_year);
  const share = Math.round((100 * estimated.filter((r) => r.status !== "real").length) / Math.max(1, estimated.length));
  return (
    <>
      <h1>Data and method</h1>
      <h2>How the score works</h2>
      <ol>
        <li>Each indicator is placed on a 0 to 100 scale between fixed limits. Where lower is better, the score is reversed.</li>
        <li>A pillar is the average of its available indicators, and needs at least half of them.</li>
        <li>The overall score is the weighted average of the pillars, and needs at least four.</li>
        <li>Gaps between real years are filled with a straight line. The last real value is carried forward for up to 3 years.</li>
      </ol>
      <table>
        <thead><tr><th>Pillar</th><th>Default weight</th></tr></thead>
        <tbody>{PILLARS.map((p) => <tr key={p}><td>{PILLAR_LABELS[p]}</td><td>{Math.round(DEFAULT_WEIGHTS[p] * 100)}%</td></tr>)}</tbody>
      </table>
      <h2>Missing data</h2>
      <p>In {manifest.latest_year}, {latest.filter((r) => r.overall === null).length} of {latest.length} countries have too little data to rank.</p>
      <p>{share}% of the {manifest.latest_year} indicator values are estimated from earlier years.</p>
      <h2>Sources and licences</h2>
      <ul>{manifest.sources.map((s) => <li key={s.name}><a href={s.url}>{s.name}</a>: {s.licence}</li>)}</ul>
      <p>Data built on {manifest.build_date}. Scoring limits version {manifest.goalpost_version}.</p>
      <h2>Downloads</h2>
      <ul>{Object.values(FILES).map(([file]) => <li key={file}><a href={`./data/${file}`} download>{file}</a></li>)}</ul>
    </>
  );
}
