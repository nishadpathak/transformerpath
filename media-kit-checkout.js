/* Show a checkout button only when sponsor-checkout.json names a real
 * Stripe Payment Link. An empty or non-Stripe value stays hidden. */
(function () {
  function realLink(value) {
    var href = String(value || '').trim();
    return /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+$/.test(href) ? href : '';
  }

  function mount(doc) {
    var products = (doc && doc.products) || {};
    document.querySelectorAll('[data-sponsor-checkout]').forEach(function (el) {
      var id = el.getAttribute('data-sponsor-checkout');
      var spec = products[id] || {};
      var href = realLink(spec.stripe_payment_link);
      if (!href) {
        el.hidden = true;
        el.setAttribute('hidden', '');
        el.innerHTML = '';
        return;
      }
      el.hidden = false;
      el.removeAttribute('hidden');
      var a = document.createElement('a');
      a.className = 'btn btn-amber';
      a.href = href;
      a.rel = 'nofollow';
      a.textContent = spec.label ? ('Pay for ' + spec.label) : 'Pay';
      el.innerHTML = '';
      el.appendChild(a);
    });
  }

  function boot() {
    if (typeof fetch !== 'function') {
      mount({ products: {} });
      return;
    }
    fetch('/data/sponsor-checkout.json', { credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : { products: {} }; })
      .then(mount)
      .catch(function () { mount({ products: {} }); });
  }

  if (typeof module === 'object' && module && module.exports) {
    module.exports = { realLink: realLink };
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();
