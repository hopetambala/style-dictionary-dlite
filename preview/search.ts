// Index the actual rendered guides so newly documented commands are searchable.
function entries(doc: Document) {
  const product = doc.querySelector('nav [aria-current="page"]')!;
  const path = product.getAttribute('href')!;
  return Array.from(doc.querySelectorAll('main section'), section => ({
    product: product.textContent!,
    href: path + '#' + section.id,
    title: section.querySelector('h2')!.textContent!,
    text: section.textContent!.toLowerCase(),
  }));
}

export function setupSearch() {
  const dialog = document.querySelector('dialog')!;
  const input = dialog.querySelector('input')!;
  const results = document.getElementById('results')!;
  const others = Array.from(document.querySelectorAll<HTMLAnchorElement>('.masthead nav a:not([aria-current])'));
  let index = entries(document);
  let loaded = false;
  let unavailable = false;
  function filter() {
    const terms = input.value.toLowerCase().trim().split(/\s+/);
    const matches = index.filter(entry => terms.every(word => entry.text.includes(word) || entry.product.toLowerCase().includes(word)));
    results.replaceChildren();
    if (unavailable) results.append('Some guides could not load. Reopen search to retry.');
    if (!matches.length) results.append('No matching sections. Try “build” or “theme”.');
    for (const entry of matches) {
      const link = document.createElement('a');
      link.textContent = entry.title;
      const product = document.createElement('small');
      product.textContent = entry.product;
      link.append(product);
      link.href = entry.href;
      link.addEventListener('click', () => dialog.close());
      results.append(link);
    }
    results.scrollTop = 0;
  }

  async function open() {
    if (dialog.open) return;
    input.value = '';
    dialog.showModal();
    filter();
    if (loaded) return;
    const pages = await Promise.allSettled(others.map(async link => {
      const response = await fetch(link.href);
      if (!response.ok) throw new Error();
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      return entries(doc);
    }));
    index = [...entries(document), ...pages.flatMap(page => page.status === 'fulfilled' ? page.value : [])];
    unavailable = pages.some(page => page.status === 'rejected');
    loaded = !unavailable;
    filter();
  }

  input.addEventListener('input', filter);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const first = results.querySelector('a');
      if (e.key === 'Enter') first?.click();
      else first?.focus();
    }
  });
  document.getElementById('search')!.addEventListener('click', open);
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      open();
    }
  });
}
