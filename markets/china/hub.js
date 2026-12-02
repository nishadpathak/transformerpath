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
  const tr = (en, zh) => window.TPChinaLocale?.translate(en, zh) ?? en;
  const aliases = { jiangsu:'江苏', shandong:'山东', zhejiang:'浙江', guangdong:'广东', hebei:'河北', shanghai:'上海', beijing:'北京', henan:'河南', sichuan:'四川', anhui:'安徽', chongqing:'重庆', qingdao:'青岛', nanjing:'南京', suzhou:'苏州', yueqing:'乐清', guangzhou:'广州' };
  rows.forEach((row) => {
    for (const [latin, han] of Object.entries(aliases)) if (row.text.includes(latin)) row.text += ' ' + han;
    // Taizhou can refer to two cities; do not infer Chinese characters without a province.
    if (row.text.includes('taizhou') && row.text.includes('jiangsu')) row.text += ' 泰州';
    if (row.text.includes('taizhou') && row.text.includes('zhejiang')) row.text += ' 台州';
  });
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
    select('results').textContent = count + tr(count === 1 ? ' directory entry' : ' directory entries', ' 条目录记录');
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
      button.textContent = on ? tr('Shortlisted', '已加入候选名单') : tr('Shortlist', '加入候选名单');
      const name = button.closest('[data-china-name]').dataset.chinaName;
      button.setAttribute('aria-label', tr('Shortlist ' + name, '将 ' + name + ' 加入候选名单'));
    });
    const rfq = new URL('/rfq.html', window.location.origin);
    if (tr(false, true)) rfq.searchParams.set('lang', 'zh-Hans');
    if (selected.size) rfq.searchParams.set('suppliers', Array.from(selected.keys()).join(','));
    select('rfq').href = rfq.pathname + rfq.search;
    select('clear').hidden = !selected.size;
    select('list-status').textContent = message || tr(selected.size + ' of ' + limit + ' selected.', '已选 ' + selected.size + ' 家，最多 ' + limit + ' 家。');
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
    updateShortlist(tr('Shortlist cleared.', '已清空候选名单。'));
    select('rfq').focus();
  });
  rows.forEach(({ button, title }) => {
    if (!button) return;
    button.addEventListener('click', () => {
      const slug = button.dataset.chinaSelect;
      if (selected.has(slug)) selected.delete(slug);
      else if (selected.size >= limit) {
        updateShortlist(tr('Shortlist full. Remove a supplier or clear the list before adding another.', '候选名单已满。请移除一家供应商，或清空后再添加。'));
        return;
      } else selected.set(slug, title);
      updateShortlist();
    });
    button.hidden = false;
  });
  hub.querySelector('[data-china-controls]').hidden = false;
  hub.querySelector('[data-china-shortlist]').hidden = false;
  document.addEventListener('tp:china-language', () => { updateFilters(); updateShortlist(); });
  updateFilters();
  updateShortlist();
})();
