// Keep the preview local to this tab, even on a shared GitHub Pages origin.
const key = 'dlite:brand';

export function selectedBrand() {
  try { return sessionStorage.getItem(key); }
  catch { return null; }
}

export function rememberBrand(slug: string) {
  try {
    if (slug) sessionStorage.setItem(key, slug);
    else sessionStorage.removeItem(key);
  } catch { /* Switching still works when storage is disabled. */ }
}
