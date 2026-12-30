// How people live: sport, remote work, community and daily life. Facts with a source, never a judgement of a people.
import { Flag, Panel } from "./components";
import Icon from "./Icon";
import { loadLife, useLoaded, type Core } from "./lib/data";
import { nameOf } from "./lib/view";

const useLife = () => useLoaded(loadLife, "life").data;
const BESIDE = ["Fitness", "Remote workers", "Community"] as const;

/** Two lines for the map card. */
export function LifeLines({ iso3 }: { iso3: string }) {
  const facts = useLife()?.countries[iso3];
  if (!facts) return null;
  const lines = [facts.find((f) => f.topic === "Known for"), facts.find((f) => f.topic === "Fitness")].filter((f) => f !== undefined);
  return (
    <>
      <h3><Icon name="users" size={18} /> How people live</h3>
      <ul className="tips short">{lines.map((f) => <li key={f.text}><b>{f.topic}</b> {f.text}</li>)}</ul>
    </>
  );
}

export function LifePanel({ iso3 }: { iso3: string }) {
  const life = useLife();
  const facts = life?.countries[iso3];
  if (!facts) return null;
  return (
    <Panel icon="users" title="How people live" className="wide">
      <p>Sport, remote work, community and daily life. These are examples with a source, often from one city. They do not describe everyone.</p>
      <ul className="tips">
        {facts.map((f) => <li key={f.text}><b>{f.topic}</b><p>{f.text}</p><a href={f.source_url} aria-label={`Source: ${f.topic}, ${f.text}`}>Source</a></li>)}
      </ul>
      <p className="source">Last checked on {life!.checked}. Visa rules change often: ask an embassy before you plan.</p>
    </Panel>
  );
}

export function LifeCompare({ core, codes }: { core: Core; codes: string[] }) {
  const life = useLife();
  if (!life) return null;
  return (
    <Panel icon="users" title="How people live" className="wide">
      <div className="tips-beside">
        {codes.map((iso3) => (
          <div key={iso3}>
            <h3><Flag iso3={iso3} /> {nameOf(core, iso3)}</h3>
            <ul className="tips short">
              {BESIDE.map((topic) => <li key={topic}><b>{topic}</b> {life.countries[iso3]?.find((f) => f.topic === topic)?.text ?? "We have no checked fact yet."}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className="source">The country pages show more facts, with a source for each.</p>
    </Panel>
  );
}
