export type Theme = "light" | "dark" | "system";

export const THEME_KEY = "invite.theme";

const THEMES: readonly Theme[] = ["light", "dark", "system"];

/** The host's chosen appearance. Light until they pick another in Profile. */
export function getTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return THEMES.find((t) => t === stored) ?? "light";
  } catch {
    return "light";
  }
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be blocked (private mode); the choice then lasts for this page only.
  }
}

let stopFollowing: (() => void) | undefined;

/**
 * Paints the `dark` class on the document for this theme. "system" follows the device and keeps
 * following until another call or `release`. Returns `release`, which clears the class.
 */
export function applyTheme(theme: Theme): () => void {
  stopFollowing?.();
  stopFollowing = undefined;

  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const paint = () => {
    const dark = theme === "dark" || (theme === "system" && media.matches);
    document.documentElement.classList.toggle("dark", dark);
  };
  paint();

  if (theme === "system") {
    media.addEventListener("change", paint);
    stopFollowing = () => media.removeEventListener("change", paint);
  }
  return release;
}

function release() {
  stopFollowing?.();
  stopFollowing = undefined;
  document.documentElement.classList.remove("dark");
}
