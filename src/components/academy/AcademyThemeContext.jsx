import { createContext, useContext, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
  ACADEMY_ANCHORS,
  ACADEMY_ROUTES,
  DEFAULT_ACADEMY_SLUG,
  normalizeAcademyTheme,
  themeCssVars,
} from "@/lib/academyTheme";

// Contexte par défaut : académie de référence (Simon Academy), sans surcharge de
// thème — les variables CSS globales portent déjà son identité.
const DEFAULT_CONTEXT = {
  academy: null,
  theme: null,
  isDefault: true,
  embedded: false,
  nav: null,
  brand: null,
  link: (kind) => ACADEMY_ROUTES[kind] ?? null,
};

const AcademyThemeContext = createContext(DEFAULT_CONTEXT);

export function useAcademyTheme() {
  return useContext(AcademyThemeContext);
}

export function AcademyThemeProvider({ academy, theme: providedTheme, nav = null, brand = null, embedded = false, children }) {
  const theme = useMemo(() => providedTheme ?? normalizeAcademyTheme(academy ?? {}), [providedTheme, academy]);
  const isDefault = !academy || academy.slug === DEFAULT_ACADEMY_SLUG;

  const value = useMemo(
    () => ({
      academy,
      theme,
      isDefault,
      embedded,
      nav,
      brand,
      link: (kind) => {
        if (isDefault) return ACADEMY_ROUTES[kind] ?? null;
        const anchor = ACADEMY_ANCHORS[kind];
        return anchor ? { hash: anchor } : null;
      },
    }),
    [academy, theme, isDefault, embedded, nav, brand]
  );

  return (
    <AcademyThemeContext.Provider value={value}>
      <div style={themeCssVars(theme)}>{children}</div>
    </AcademyThemeContext.Provider>
  );
}

// Lien d'académie : routes réelles pour Simon Academy, ancres internes pour les
// autres académies (le visiteur ne sort jamais de l'académie consultée).
export function AcademyLink({ kind, params, children, ...rest }) {
  const { link, academy, isDefault } = useAcademyTheme();
  const target = link(kind);
  if (!target) return <span {...rest}>{children}</span>;
  if (isDefault) {
    return (
      <Link to={target} params={params} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <Link to="/a/$slug" params={{ slug: academy.slug }} hash={target.hash} {...rest}>
      {children}
    </Link>
  );
}