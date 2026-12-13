import type { AppRoute } from "../types/player";

interface AppNavigatorProps {
  activeRoute: AppRoute;
  onSelectRoute: (route: AppRoute) => void;
}

const NAV_ITEMS: Array<{ route: AppRoute; label: string }> = [
  { route: "home", label: "Start" },
  { route: "library", label: "Bibliothek" },
  { route: "search", label: "Suche" },
  { route: "settings", label: "Einstellungen" }
];

export function AppNavigator({ activeRoute, onSelectRoute }: AppNavigatorProps) {
  return (
    <nav className="bottom-nav" aria-label="Hauptnavigation">
      {NAV_ITEMS.map((item) => {
        const isActive = activeRoute === item.route;
        return (
          <button
            key={item.route}
            type="button"
            className={`nav-btn ${isActive ? "is-active" : ""}`}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onSelectRoute(item.route)}
          >
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
