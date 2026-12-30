import { NavLink, useLocation } from "react-router";

/** Find has three parts. The first one is about whole countries. */
export function FindTabs() {
  const { search } = useLocation();
  return (
    <nav className="tabs" aria-label="Ways to find a place">
      {[["/find", "Three countries"], ["/find/places", "Cities that fit"], ["/find/check", "Check my list"]].map(([pathname, text]) => <NavLink key={pathname} end to={{ pathname, search }}>{text}</NavLink>)}
    </nav>
  );
}
