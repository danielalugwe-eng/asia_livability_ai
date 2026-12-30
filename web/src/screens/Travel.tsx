import { useRef } from "react";
import { CountrySelect } from "../components";
import Icon from "../Icon";
import { loadCountry, useLoaded, type Core } from "../lib/data";
import { factLabel, nameOf, showDrafts, useChoices, yearAfter } from "../lib/view";
import { Problem } from "../App";
import Draft from "../Draft";
import { Distance, Finder } from "../PlacesPanel";
import { PlaceCard, PlaceSearch, useAllPlaces } from "../PlaceSearch";
import { placeAt } from "../lib/places";

export default function Travel({ core }: { core: Core }) {
  const { params, set: change, chosen } = useChoices(core);
  const picked = useRef(false); // the reader chose a place here, and did not come with a link
  const set: typeof change = (next) => { if (next.at) picked.current = true; change(next); };
  const onMap = params.get("p"); // the country chosen on the map
  const iso3 = core.scores.some((r) => r.iso3 === onMap) ? onMap! : chosen[0] ?? "";
  const { data, error } = useLoaded(async () => (iso3 ? loadCountry(iso3) : null), iso3);
  const spots = useAllPlaces(core, true);
  const place = placeAt(spots.all, iso3, params.get("at"));
  return (
    <>
      <h1>Places</h1>
      <p className="lead">Regions, islands, cities, airports and landmarks in each country, and how far away they are.</p>
      <p className="notice">Check your government’s travel advice before you plan a trip.</p>
      <div className="choose">
        <PlaceSearch core={core} label="Search any place in Asia" onPick={(p) => set({ p: p.iso3, at: p.kind === "country" ? null : p.id })} />
        <CountrySelect core={core} value={iso3} label="Country" onChange={(v) => set(v ? { p: v, at: null } : { p: null, c: null, at: null })} />
      </div>
      {spots.error ? <Problem message={spots.error} /> : spots.data === undefined ? <p>Loading places…</p> : spots.data === null ? <p>The list of cities and airports is not available.</p> : (
        <>
          {place && <PlaceCard key={place.id} core={core} data={spots.data} all={spots.all} place={place} written={data} focus={picked.current} set={set} />}
          {iso3 && <Finder key={iso3} core={core} data={spots.data} iso3={iso3} set={set} />}
          <Distance core={core} data={spots.data} named={spots.all} from={params.get("from")} to={params.get("to")} set={set} />
        </>
      )}
      {iso3 && <h2><Icon name="landmark" /> Landmarks</h2>}
      {error ? <Problem message={error} /> : !iso3 ? <p className="hint">Choose a country to see its places.</p> : data === undefined ? <p>Loading…</p> : !data?.places.length ? (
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
