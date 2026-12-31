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
  const other = document.querySelector<HTMLAnchorElement>('nav a[href$=".html"]:not([aria-current])')!;
  let index = entries(document);
  let loaded = false;
  let unavailable = false;
  function filter() {
    const terms = input.value.toLowerCase().trim().split(/\s+/);
    const matches = index.filter(entry => terms.every(word => entry.text.includes(word) || entry.product.toLowerCase().includes(word)));
    results.replaceChildren();
    if (unavailable) results.append('Showing this guide only. Reopen search to retry the other guide.');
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
    try {
      const response = await fetch(other.href);
      if (!response.ok) throw new Error();
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
      index = [...entries(document), ...entries(doc)];
      loaded = true;
      unavailable = false;
    } catch {
      unavailable = true;
    }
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
