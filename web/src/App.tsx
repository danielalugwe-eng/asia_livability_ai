import { Component, lazy, Suspense, type ReactNode } from "react";
import { NavLink, Route, Routes, useLocation } from "react-router";
import { loadCore, useLoaded } from "./lib/data";
import Changes from "./screens/Changes";
import Compare from "./screens/Compare";
import Explore from "./screens/Explore";
import Method from "./screens/Method";
import Travel from "./screens/Travel";

// The chart library is large, so it loads only on the screens that draw charts.
const CountryScreen = lazy(() => import("./screens/Country"));
const Forecast = lazy(() => import("./screens/Forecast"));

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

export default function App() {
  const { data: core, error } = useLoaded(loadCore, "core");
  const { pathname, search } = useLocation();
  // Weights and year travel with the reader from screen to screen.
  const to = (path: string) => ({ pathname: path, search });
  return (
    <>
      <header>
        <p className="brand">Asia Livability</p>
        <nav aria-label="Screens">
          <NavLink to={to("/")} end>Explore</NavLink>
          <NavLink to={to("/compare")}>Compare</NavLink>
          <NavLink to={to("/forecast")}>Forecast</NavLink>
          <NavLink to={to("/travel")}>Travel</NavLink>
          <NavLink to={to("/changes")}>What changed</NavLink>
          <NavLink to={to("/method")}>Data and method</NavLink>
        </nav>
      </header>
      <main>
        {core?.manifest.sample && <p className="notice">Sample data. These countries and numbers are invented.</p>}
        {error ? (
          <Problem message={error} />
        ) : !core ? (
          <p>Loading data…</p>
        ) : (
          <Boundary key={pathname}>
            <Suspense fallback={<p>Loading…</p>}>
            <Routes>
              <Route path="/" element={<Explore core={core} />} />
              <Route path="/country/:iso3" element={<CountryScreen core={core} />} />
              <Route path="/compare" element={<Compare core={core} />} />
              <Route path="/forecast" element={<Forecast core={core} />} />
              <Route path="/travel" element={<Travel core={core} />} />
              <Route path="/changes" element={<Changes core={core} />} />
              <Route path="/method" element={<Method core={core} />} />
              <Route path="*" element={<p>Page not found.</p>} />
            </Routes>
            </Suspense>
          </Boundary>
        )}
      </main>
    </>
  );
}
