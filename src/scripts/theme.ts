export type Theme = 'light' | 'dark';
export type ThemePreference = Theme | 'system';

const root = document.documentElement;
const darkQuery = matchMedia('(prefers-color-scheme: dark)');
const THEME_COLOR: Record<Theme, string> = { light: '#f3f0e8', dark: '#161311' };

/**
 * The reader's choice. The page shows it in data-theme, which is always set (Base.astro sets it
 * before the first frame), so a change of the system theme shows only when this script fades it in.
 */
let wanted: ThemePreference = 'system';
try {
  const stored = localStorage.getItem('theme');
  if (stored === 'light' || stored === 'dark') wanted = stored;
} catch {}

export const currentTheme = (): Theme => (wanted === 'system' ? (darkQuery.matches ? 'dark' : 'light') : wanted);
export const themePreference = (): ThemePreference => wanted;

function syncThemeColor() {
  const colour = THEME_COLOR[currentTheme()];
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => (meta.content = colour));
}

/** Puts the wanted theme on the page; whatever paints in theme colours listens for themechange. */
function render() {
  root.dataset.theme = currentTheme();
  syncThemeColor();
  dispatchEvent(new Event('themechange'));
}

let crossfade: ViewTransition | undefined;

/** A new look comes in as the browser cross-fades a still of the page into it, quickly, either way. */
function fade() {
  crossfade?.skipTransition();
  if (!('startViewTransition' in document) || document.hidden) return render();
  const transition = (crossfade = document.startViewTransition(render));
  transition.finished.finally(() => {
    if (crossfade === transition) crossfade = undefined;
  });
}

export function setTheme(pref: ThemePreference) {
  const from = root.dataset.theme;
  wanted = pref;
  try {
    if (pref === 'system') localStorage.removeItem('theme');
    else localStorage.setItem('theme', pref);
  } catch {}
  if (currentTheme() === from) render();
  else fade();
}

/** The header toggle flips the look; choosing what the system already shows clears the override. */
export function toggleTheme() {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next === (darkQuery.matches ? 'dark' : 'light') ? 'system' : next);
}

darkQuery.addEventListener('change', () => {
  if (wanted === 'system' && root.dataset.theme !== currentTheme()) fade();
});

syncThemeColor();
