// Food, water and staying well. General facts with a source, never medical advice.
import { Flag, Panel } from "./components";
import Icon from "./Icon";
import { loadFood, useLoaded, type Core, type Food } from "./lib/data";
import { BEFORE, CARE, CHECKED, DANGER, type Advice } from "./lib/ill";
import { nameOf } from "./lib/view";

type Fact = Food["countries"][string]["facts"][number];
const useFood = () => useLoaded(loadFood, "food");
const TABLE: Fact["topic"][] = ["Dishes", "Eating out", "Diet", "Local habit"];
const BESIDE = ["Dishes", "Water", "Emergency"] as const;
const OFFICIAL = "https://www.gov.uk/foreign-travel-advice";

/** Two lines for the map card. */
export function FoodLines({ iso3 }: { iso3: string }) {
  const facts = useFood().data?.countries[iso3]?.facts;
  if (!facts) return null;
  const lines = ["Dishes", "Water"].map((topic) => facts.find((f) => f.topic === topic)).filter((f) => f !== undefined);
  return (
    <>
      <h3><Icon name="utensils" size={18} /> Food and water</h3>
      <ul className="tips short">{lines.map((f) => <li key={f.text}><b>{f.topic}</b> {f.text}</li>)}</ul>
    </>
  );
}

const Facts = ({ facts }: { facts: Fact[] }) => (
  <ul className="tips">{facts.map((f) => <li key={f.text}><b>{f.topic}</b><p>{f.text}</p><a href={f.source_url} aria-label={`Source: ${f.topic}, ${f.text}`}>Source</a></li>)}</ul>
);
const Lines = ({ lines }: { lines: Advice[] }) => (
  <ul className="steps">{lines.map((l) => <li key={l.text}>{l.text} <a href={l.url} aria-label={`Source: ${l.from}, ${l.text}`}>{l.from}</a></li>)}</ul>
);

export function FoodPanel({ core, iso3 }: { core: Core; iso3: string }) {
  const { data, error } = useFood();
  const here = data?.countries[iso3];
  const country = nameOf(core, iso3).replace(/\.$/, "");
  if (!data && !error) return null;
  const well = here?.facts.filter((f) => !TABLE.includes(f.topic)) ?? [];
  return (
    <Panel icon="utensils" title="Food, water and staying well" className="wide food">
      {here ? <>
        <div className="dish">
          {here.photo && (
            <figure>
              <img src={`./dishes/${iso3}.webp`} alt={here.photo.dish} loading="lazy" width={720} height={540} />
              <figcaption className="source">{here.photo.dish}. Photo: <a href={here.photo.source_url}>{here.photo.author}</a>, {here.photo.licence}, cropped and made smaller</figcaption>
            </figure>
          )}
          <div><h3>What people eat</h3><Facts facts={here.facts.filter((f) => TABLE.includes(f.topic))} /></div>
        </div>
        <h3>Water, stomach, allergy and medicines</h3>
        <Facts facts={well} />
        {!well.some((f) => f.topic === "Emergency") && <p>We have no checked emergency number for {country}. Ask your hotel, and read the <a href={OFFICIAL}>official travel advice</a>.</p>}
      </> : <p>The food facts for {country} could not be loaded. The advice below is the same for every country.</p>}
      <div className="danger">
        <h3><Icon name="triangle-alert" size={18} /> Get help at once</h3>
        <Lines lines={DANGER} />
      </div>
      <details><summary>If you have an upset stomach</summary><Lines lines={CARE} />
        <p>Many people also take charcoal tablets, ginger or probiotics. We found no good evidence that these work, and charcoal can stop other medicines from working.</p></details>
      <details><summary>Before you eat, drink or travel</summary><Lines lines={BEFORE} /></details>
      <p className="source">General information, not medical advice. It was checked against its sources by AI reviewers, not by a health professional. Last checked on {data?.checked ?? CHECKED}. Local habits are customs, not treatments. With an allergy, never rely on this page: ask the cook every time.</p>
    </Panel>
  );
}

export function FoodCompare({ core, codes }: { core: Core; codes: string[] }) {
  const { data } = useFood();
  if (!data) return null;
  return (
    <Panel icon="utensils" title="Food and water" className="wide">
      <div className="tips-beside">
        {codes.map((iso3) => (
          <div key={iso3}>
            <h3><Flag iso3={iso3} /> {nameOf(core, iso3)}</h3>
            <ul className="tips short">
              {BESIDE.map((topic) => <li key={topic}><b>{topic}</b> {data.countries[iso3]?.facts.find((f) => f.topic === topic)?.text ?? "We have no checked fact yet."}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className="source">The country pages show more facts, with a source for each, and what to do when you are ill.</p>
    </Panel>
  );
}
