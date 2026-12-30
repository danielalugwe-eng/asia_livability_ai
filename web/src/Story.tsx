// The picture, landmarks and short history of one country, for the map card and the country page.
import type { ReactNode } from "react";
import { Flag } from "./components";
import Icon from "./Icon";
import type { Country } from "./lib/data";
import { showDrafts } from "./lib/view";

type Place = Country["places"][number];
type Photo = NonNullable<Place["photo"]>;

const path = (iso3: string, photo: Photo) => `./photos/${iso3}/${photo.file}`;
const Credit = ({ photo }: { photo: Photo }) => <>Photo: <a href={photo.source_url}>{photo.author}</a>, {photo.licence}</>;
const pictured = (country: Country) => country.places.find((p) => p.photo);

export function Cover({ country }: { country: Country }) {
  const place = pictured(country);
  if (!place) return null;
  return (
    <figure className="cover">
      <img src={path(country.iso3, place.photo!)} alt={`${place.name}, ${country.name}`} />
      <figcaption><b>{place.name}</b> <small><Credit photo={place.photo!} /></small></figcaption>
    </figure>
  );
}

export function Landmarks({ country, short = false }: { country: Country; short?: boolean }) {
  return (
    <ul className={short ? "marks short" : "marks"}>
      {(short ? country.places.slice(0, 3) : country.places).map((place) => (
        <li key={place.name}>
          {place.photo && <img src={path(country.iso3, place.photo)} alt="" loading="lazy" />}
          <div>
            <b>{place.name}</b>
            <p>{place.description}</p>
            {!short && <p className="source">{place.photo && <><Credit photo={place.photo} /> · </>}<a href={place.source_url}>Source</a></p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Everything about a country in one short scroll. */
export function Story({ country, money, tips }: { country: Country; money: ReactNode; tips: ReactNode }) {
  const { history, places } = country;
  if (!history.text && !places.length) return <><p className="hint">Pictures, landmarks and history are under review.</p>{money}{tips}</>;
  const draft = showDrafts && [history, ...places].some((part) => part.status === "draft");
  return (
    <>
      <Cover country={country} />
      {money}
      {tips}
      {draft && <p><strong className="draft">Draft</strong></p>}
      {history.text && <><h3><Icon name="history" size={18} /> Short history <Flag iso3={country.iso3} /></h3><p>{history.text}</p></>}
      {places.length > 0 && <><h3><Icon name="landmark" size={18} /> Landmarks</h3><Landmarks country={country} short /></>}
    </>
  );
}
