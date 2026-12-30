import { Component, lazy, Suspense, useEffect, type ReactNode } from "react";
import { NavLink, Route, Routes, useLocation } from "react-router";
import Icon, { type IconName } from "./Icon";
import { loadCore, useLoaded } from "./lib/data";
import Changes from "./screens/Changes";
import Compare from "./screens/Compare";
import Explore from "./screens/Explore";
import Find from "./screens/Find";
import Method from "./screens/Method";
import { nameOf } from "./lib/view";

// The chart library is large, so it loads only on the screens that draw charts.
const CountryScreen = lazy(() => import("./screens/Country"));
const Travel = lazy(() => import("./screens/Travel"));
const Forecast = lazy(() => import("./screens/Forecast"));

const SCREENS: [string, string, IconName][] = [
  ["/", "Explore", "compass"], ["/find", "Find", "search"], ["/compare", "Compare", "scale"], ["/travel", "Places", "map-pin"],
  ["/forecast", "Forecast", "trending-up"], ["/method", "Method", "book-open"],
];

export function Problem({ message }: { message: string }) {
  return (
    <div role="alert" className="notice">
      <h2>Something is wrong with the data</h2>
      <p>{message}</p>
    </div>
  );
}

class Boundary extends Component<{ children: ReactNode }, { error?: string }> {
  state: { error?: string } = {};
  static getDerivedStateFromError(error: Error) {
    return { error: error.message };
  }
  render() {
    return this.state.error ? <Problem message={this.state.error} /> : this.props.children;
  }
}

/** A followed link disappears with its screen. The keyboard then continues from the new heading, not from the top. */
let arrived = false;
function Arrive() {
  useEffect(() => {
    const heading = document.querySelector<HTMLElement>("main h1");
    if (arrived && heading && document.activeElement === document.body) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    arrived = true;
  }, []);
  return null;
}

export default function App() {
  const { data: core, error } = useLoaded(loadCore, "core");
  const { pathname, search } = useLocation();
  // Weights and year travel with the reader from screen to screen.
  const to = (path: string) => ({ pathname: path, search });
  const screen = SCREENS.find(([path]) => path === pathname)?.[1] ?? (pathname === "/changes" ? "Changes" : core && pathname.startsWith("/country/") ? nameOf(core, pathname.slice(9)) : null);
  useEffect(() => { document.title = `${screen ? `${screen} · ` : ""}Asia Livability`; }, [screen]);
  return (
    <>
      <header>
        <p className="brand"><Icon name="globe" size={24} /> Asia Livability</p>
        <nav aria-label="Screens">
          {SCREENS.map(([path, text, icon]) => (
            <NavLink key={path} to={to(path)} end={path === "/"}><Icon name={icon} /><span>{text}</span></NavLink>
          ))}
        </nav>
      </header>
      <main key={pathname} className={pathname === "/" ? "full" : undefined}>
        {core?.manifest.sample && <p className="notice">Sample data. These countries and numbers are invented.</p>}
        {error ? (
          <Problem message={error} />
        ) : !core ? (
          <p>Loading data…</p>
        ) : (
          <Boundary>
            <Suspense fallback={<p>Loading…</p>}>
            <Routes>
              <Route path="/" element={<Explore core={core} />} />
              <Route path="/country/:iso3" element={<CountryScreen core={core} />} />
              <Route path="/find" element={<Find core={core} />} />
              <Route path="/compare" element={<Compare core={core} />} />
              <Route path="/forecast" element={<Forecast core={core} />} />
              <Route path="/travel" element={<Travel core={core} />} />
              <Route path="/changes" element={<Changes core={core} />} />
              <Route path="/method" element={<Method core={core} />} />
              <Route path="*" element={<p>Page not found.</p>} />
            </Routes>
            <Arrive />
            </Suspense>
          </Boundary>
        )}
      </main>
    </>
  );
}
