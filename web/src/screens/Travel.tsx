import { CountrySelect } from "../components";
import { loadCountry, useLoaded, type Core } from "../lib/data";
import { factLabel, nameOf, showDrafts, useChoices, yearAfter } from "../lib/view";
import { Problem } from "../App";
import Draft from "../Draft";

export default function Travel({ core }: { core: Core }) {
  const { set, chosen } = useChoices(core);
  const iso3 = chosen[0] ?? "";
  const { data, error } = useLoaded(async () => (iso3 ? loadCountry(iso3) : null), iso3);
  return (
    <>
      <h1>Travel</h1>
      <p className="lead">Landmarks and places in each country.</p>
      <p className="notice">Check your government’s travel advice before you plan a trip.</p>
      <CountrySelect core={core} value={iso3} label="Country" onChange={(v) => set({ c: v || null })} />
      {error ? <Problem message={error} /> : !iso3 ? <p className="hint">Choose a country.</p> : data === undefined ? <p>Loading…</p> : !data?.places.length ? (
        <p>{data && !showDrafts ? `Places for ${nameOf(core, iso3)} are under review.` : `No places recorded yet for ${nameOf(core, iso3)}.`}</p>
      ) : (
        <div className="cards">{data.places.map((place) => (
          <article key={place.name} className="panel">
            <Draft status={place.status}>
              <h2>{place.name}</h2>
              {place.photo && (
                <figure>
                  <img src={`./photos/${iso3}/${place.photo.file}`} alt={place.name} loading="lazy" />
                  <figcaption className="source">Photo: <a href={place.photo.source_url}>{place.photo.author}</a>, {place.photo.licence}</figcaption>
                </figure>
              )}
              <p>{place.description}</p>
              <p>Fee: {place.fee ?? "Not available"} · Season: {place.season ?? "Not available"}</p>
              <p className="source"><a href={place.source_url}>Source</a> · checked {place.checked} · <strong>{factLabel(yearAfter(place.checked))}</strong></p>
            </Draft>
          </article>
        ))}</div>
      )}
    </>
  );
}
