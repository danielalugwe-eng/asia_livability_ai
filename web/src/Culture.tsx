// Things that can surprise a newcomer. Every tip links to its source.
import { Flag, Panel } from "./components";
import Icon from "./Icon";
import { loadCulture, useLoaded, type Core } from "./lib/data";
import { nameOf } from "./lib/view";

const useCulture = () => useLoaded(loadCulture, "culture").data;

/** The two most surprising tips, for the map card. */
export function TipLines({ iso3 }: { iso3: string }) {
  const tips = useCulture()?.countries[iso3]?.tips.slice(0, 2);
  if (!tips) return null;
  return (
    <>
      <h3><Icon name="lightbulb" size={18} /> Good to know</h3>
      <ul className="tips short">{tips.map((t) => <li key={t.text}><b>{t.topic}</b> {t.text}</li>)}</ul>
    </>
  );
}

export function CulturePanel({ iso3 }: { iso3: string }) {
  const culture = useCulture();
  const here = culture?.countries[iso3];
  if (!here) return null;
  return (
    <Panel icon="lightbulb" title="Culture tips" className="wide">
      <p>Things that can surprise a newcomer. People and places differ, so take them as what is common, not as what everyone does.</p>
      <ul className="tips">
        {here.tips.map((t) => <li key={t.text}><b>{t.topic}</b><p>{t.text}</p><a href={t.source_url} aria-label={`Source: ${t.topic}, ${t.text}`}>Source</a></li>)}
      </ul>
      <p className="source">Last checked on {culture.checked}. This is not a full list of laws: read the <a href={here.advice_url}>official travel advice</a> before you go.</p>
    </Panel>
  );
}

export function CultureCompare({ core, codes }: { core: Core; codes: string[] }) {
  const culture = useCulture();
  if (!culture) return null;
  return (
    <Panel icon="lightbulb" title="Culture tips" className="wide">
      <div className="tips-beside">
        {codes.map((iso3) => {
          const tips = culture.countries[iso3]?.tips ?? [];
          const tipping = tips.find((t) => t.topic === "Tipping");
          return (
            <div key={iso3}>
              <h3><Flag iso3={iso3} /> {nameOf(core, iso3)}</h3>
              <ul className="tips short">
                <li><b>Tipping</b> {tipping?.text ?? "We have no checked answer yet."}</li>
                {tips.filter((t) => t !== tipping).slice(0, 2).map((t) => <li key={t.text}><b>{t.topic}</b> {t.text}</li>)}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="source">The country pages show more tips, with a source for each.</p>
    </Panel>
  );
}
