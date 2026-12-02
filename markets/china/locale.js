(function () {
  'use strict';
  const hub = document.querySelector('main[data-market="china"]');
  const rfq = document.querySelector('[data-china-locale="rfq"]');
  const seller = document.querySelector('[data-china-locale="seller"]');
  const panel = document.querySelector('[data-china-switch]');
  if (!panel) return;
  const roots = hub ? [hub.querySelector('h1'), ...hub.querySelectorAll('.china-hero,.china-section')] : [rfq || seller, ...(seller ? document.querySelectorAll('[data-china-seller-copy]') : [])];
  const entries = new Map(Object.entries(window.TPChinaStrings || {}));
  const original = new WeakMap();
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'btn btn-outline';
  toggle.style.minHeight = '44px';
  panel.prepend(toggle);
  let chinese = new URLSearchParams(location.search).get('lang') === 'zh-Hans';
  function translate(en, zh) {
    return chinese ? zh : en;
  }
  function textPair(text) {
    if (entries.has(text)) return entries.get(text);
    if (text.startsWith('Manufacturer’s ') && text.endsWith(' plant page')) return (entries.get(text.slice(15, -11)) || text.slice(15, -11)) + '工厂的厂家资料';
    if (/^[0-9]+ directory entr(?:y|ies)$/.test(text)) return text.split(' ')[0] + ' 条目录记录';
    const m = text.match(/^Shortlist attached: (\d+) suppliers?\. The shortlist will be included with the RFQ for review\.$/);
    if (m) return '已附上 ' + m[1] + ' 家候选供应商，将随询价单提交审核。';
    return null;
  }
  function updateRoot(root) {
    if (!root) return;
    root.lang = translate('en', 'zh-Hans');
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.parentElement.closest('script, style, [data-china-select], #china-results, #china-list-status, textarea') ?
          NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      const source = original.get(node) ?? node.nodeValue;
      const en = source.trim();
      const zh = textPair(en) ?? (node.parentElement.matches('#china-product option') && en.includes(' / ') && /[\p{Script=Han}]/u.test(en) ? en.split(' / ').at(-1) : null);
      if (zh === null) continue;
      if (node.parentElement instanceof HTMLOptionElement && !node.parentElement.hasAttribute('value')) {
        node.parentElement.value = node.parentElement.value;
      }
      original.set(node, source);
      if (node.nodeValue !== (chinese ? source.replace(en, zh) : source)) node.nodeValue = chinese ? source.replace(en, zh) : source;
    }
    root.querySelectorAll('[placeholder],[aria-label]').forEach((el) => {
      if (el.hasAttribute('data-china-select')) return;
      ['placeholder','aria-label'].forEach((attr) => {
        const current = el.getAttribute(attr);
        if (current === null) return;
        const storeKey = 'tpOriginal' + (attr === 'placeholder' ? 'Placeholder' : 'Aria');
        const source = el.dataset[storeKey] ?? current;
        const zh = textPair(source);
        if (zh !== null) {
          el.dataset[storeKey] = source;
          el.setAttribute(attr, translate(source, zh));
        }
      });
    });
  }
  function sync() {
    roots.forEach(updateRoot);
    toggle.textContent = translate('简体中文', 'English');
    toggle.lang = translate('zh-Hans', 'en');
    toggle.setAttribute('aria-label', translate('Switch to Simplified Chinese', '切换到英语'));
    if (hub) hub.querySelectorAll('[data-china-local-link]').forEach((a) => {
      if (!a.dataset.tpLocalePath) a.dataset.tpLocalePath = a.getAttribute('href');
      const url = new URL(a.dataset.tpLocalePath, location.origin);
      if (chinese) url.searchParams.set('lang', 'zh-Hans');
      a.href = url.pathname + url.search + url.hash;
    });
    document.dispatchEvent(new Event('tp:china-language'));
  }
  window.TPChinaLocale = { translate, refresh: sync, text: function (en) { return translate(en, textPair(en) || en); } };
  toggle.addEventListener('click', () => {
    chinese = !chinese;
    const url = new URL(location.href);
    if (chinese) url.searchParams.set('lang', 'zh-Hans'); else url.searchParams.delete('lang');
    history.replaceState(history.state, '', url);
    sync();
  });
  sync();
})();
