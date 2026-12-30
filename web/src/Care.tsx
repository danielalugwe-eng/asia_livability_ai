// Where to be careful, and where not to go. Every warning links to its source.
import { Flag, Panel } from "./components";
import Icon from "./Icon";
import { adviceLevel, isOld } from "./lib/care";
import { loadCare, useLoaded, type Core } from "./lib/data";
import { nameOf } from "./lib/view";

/** The lines that are the same for every country. Where there is little room, the other ones come first. */
const SHARED = ["Belongings", "Personal safety"];
const ALL_ADVICE = "https://www.gov.uk/foreign-travel-advice";
const useCare = () => useLoaded(loadCare, "care");

/** One line with the official advice. A missing file must never look like "no warning". */
export function CareLevel({ iso3 }: { iso3: string }) {
  const { data, error } = useCare();
  const here = data?.countries[iso3];
  if (!data && !error) return null;
  const { mark, text } = here ? adviceLevel(here.stay_out) : { mark: "some", text: "not loaded, so read the official page" };
  return <p className={`care-level ${mark}`}><Icon name={mark === "none" ? "shield-check" : "triangle-alert"} size={18} /><span>UK travel advice: {text}</span></p>;
}

/** Two lines for the map card, the most serious first. */
export function CareLines({ iso3 }: { iso3: string }) {
  const cautions = useCare().data?.countries[iso3]?.cautions.filter((c) => !SHARED.includes(c.topic)).slice(0, 2);
  return (
    <>
      <h3><Icon name="triangle-alert" size={18} /> Take care</h3>
      <CareLevel iso3={iso3} />
      {cautions && <ul className="tips short">{cautions.map((c) => <li key={c.text}><b>{c.topic}</b> {c.text}</li>)}</ul>}
    </>
  );
}

export function CarePanel({ iso3 }: { iso3: string }) {
  const { data, error } = useCare();
  const here = data?.countries[iso3];
  if (error) return <Panel icon="triangle-alert" title="Take care" className="wide"><p>The warnings could not be loaded. Read the <a href={ALL_ADVICE}>official travel advice</a> before you go.</p></Panel>;
  if (!here) return null;
  const other = ["Roads", "Nature", "Health"];
  const groups = [["Out and about", here.cautions.filter((c) => !other.includes(c.topic))], ["Roads, nature and health", here.cautions.filter((c) => other.includes(c.topic))]] as const;
  const places = (advice: "all" | "essential") => here.stay_out.filter((s) => s.advice === advice);
  return (
    <Panel icon="triangle-alert" title="Take care" className="wide">
      <CareLevel iso3={iso3} />
      {([["all", "Do not go"], ["essential", "Only go if you must"]] as const).map(([advice, title]) => places(advice).length > 0 && (
        <div key={advice}>
          <h3>{title}</h3>
          <ul className="stay-out">{places(advice).map((s) => <li key={s.where}>{s.where}</li>)}</ul>
        </div>
      ))}
      {groups.map(([title, list]) => list.length > 0 && (
        <div key={title}>
          <h3>{title}</h3>
          <ul className="tips">
            {list.map((c) => <li key={c.text}><b>{c.topic}</b><p>{c.text}</p><a href={c.source_url} aria-label={`Source: ${c.topic}, ${c.text}`}>Source</a></li>)}
          </ul>
        </div>
      ))}
      <p className="source">
        Last checked on {data.checked}. {isOld(data.checked) && <strong>This check is more than 30 days old, so it may be out of date. </strong>}
        This is general advice in our own words, based on advice for British travellers. It is no judgement of a country or its people. Things change fast: read the <a href={here.advice_url}>official travel advice</a> and your own government’s before you go.
      </p>
    </Panel>
  );
}

export function CareCompare({ core, codes }: { core: Core; codes: string[] }) {
  const care = useCare().data;
  return (
    <Panel icon="triangle-alert" title="Take care" className="wide">
      <div className="tips-beside">
        {codes.map((iso3) => {
          const first = care?.countries[iso3]?.cautions.find((c) => !SHARED.includes(c.topic));
          return (
            <div key={iso3}>
              <h3><Flag iso3={iso3} /> {nameOf(core, iso3)}</h3>
              <CareLevel iso3={iso3} />
              {first && <ul className="tips short"><li><b>{first.topic}</b> {first.text}</li></ul>}
            </div>
          );
        })}
      </div>
      <p className="source">The country pages show more warnings, with a source for each.</p>
    </Panel>
  );
}
