(function () {
  'use strict';

  const hub = document.getElementById('china-directory');
  if (!hub) return;
  const select = (id) => hub.querySelector('#china-' + id);
  const rows = Array.from(hub.querySelectorAll('.china-row')).map((row) => ({
    element: row,
    categories: JSON.parse(row.dataset.chinaCategories),
    text: row.textContent.toLowerCase(),
    kind: row.dataset.chinaKind,
    title: row.dataset.chinaName,
    button: row.querySelector('[data-china-select]')
  }));
  const selected = new Map();
  const limit = 4;
  const query = select('query');
  const type = select('type');
  const product = select('product');

  const pageSize = 20;
  let visibleLimit = pageSize;

  function updateFilters() {
    const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let count = 0;
    rows.forEach((row) => {
      const match = (!type.value || type.value === row.kind) &&
        (!product.value || row.categories.includes(product.value)) &&
        terms.every((term) => row.text.includes(term));
      if (match) count += 1;
      row.element.hidden = !match || count > visibleLimit;
    });
    select('results').textContent = count + (count === 1 ? ' directory entry' : ' directory entries');
    hub.querySelector('[data-china-empty]').hidden = count > 0;
    select('more').hidden = count <= visibleLimit;
  }

  function updateShortlist(message) {
    const list = select('picked');
    list.replaceChildren();
    for (const name of selected.values()) {
      const item = document.createElement('li');
      item.textContent = name;
      list.append(item);
    }
    rows.forEach(({ button }) => {
      if (!button) return;
      const on = selected.has(button.dataset.chinaSelect);
      button.setAttribute('aria-pressed', String(on));
      button.textContent = on ? 'Shortlisted' : 'Shortlist';
    });
    const rfq = new URL('/rfq.html', window.location.origin);
    if (selected.size) rfq.searchParams.set('suppliers', Array.from(selected.keys()).join(','));
    select('rfq').href = rfq.pathname + rfq.search;
    select('clear').hidden = !selected.size;
    select('list-status').textContent = message || selected.size + ' of ' + limit + ' selected.';
  }

  function resetPage() {
    visibleLimit = pageSize;
    updateFilters();
  }
  query.addEventListener('input', resetPage);
  type.addEventListener('change', resetPage);
  product.addEventListener('change', resetPage);
  select('more').addEventListener('click', () => {
    const alreadyVisible = rows.filter((row) => !row.element.hidden).length;
    visibleLimit += pageSize;
    updateFilters();
    const firstNew = rows.filter((row) => !row.element.hidden)[alreadyVisible]?.element;
    if (firstNew) {
      firstNew.tabIndex = -1;
      firstNew.focus();
    }
  });
  select('reset').addEventListener('click', () => {
    query.value = '';
    type.value = '';
    product.value = '';
    resetPage();
    query.focus();
  });
  select('clear').addEventListener('click', () => {
    selected.clear();
    updateShortlist('Shortlist cleared.');
    select('rfq').focus();
  });
  rows.forEach(({ button, title }) => {
    if (!button) return;
    button.addEventListener('click', () => {
      const slug = button.dataset.chinaSelect;
      if (selected.has(slug)) selected.delete(slug);
      else if (selected.size >= limit) {
        updateShortlist('Shortlist full. Remove a supplier or clear the list before adding another.');
        return;
      } else selected.set(slug, title);
      updateShortlist();
    });
    button.hidden = false;
  });
  hub.querySelector('[data-china-controls]').hidden = false;
  hub.querySelector('[data-china-shortlist]').hidden = false;
  updateFilters();
  updateShortlist();
})();
