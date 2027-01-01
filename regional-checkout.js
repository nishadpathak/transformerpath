/* Reveal a regional or tender-alert checkout only for a real Stripe Payment Link. */
(function () {
  function realLink(value) {
    var href = String(value || '').trim();
    return /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]+$/.test(href) ? href : '';
  }
  function mount(doc) {
    var products = (doc && doc.products) || {};
    document.querySelectorAll('[data-regional-checkout]').forEach(function (el) {
      var id = el.getAttribute('data-regional-checkout');
      var spec = products[id] || {};
      var href = realLink(spec.stripe_payment_link);
      var closed = el.parentNode && el.parentNode.querySelector('[data-regional-closed="' + id + '"]');
      if (!closed && el.parentNode) closed = el.parentNode.querySelector('.regional-checkout-closed');
      if (!href) {
        el.hidden = true;
        el.setAttribute('hidden', '');
        el.innerHTML = '';
        if (closed) closed.hidden = false;
        return;
      }
      el.hidden = false;
      el.removeAttribute('hidden');
      if (closed) closed.hidden = true;
      var a = document.createElement('a');
      a.className = 'btn btn-amber btn-sm';
      a.href = href;
      a.rel = 'nofollow';
      a.textContent = 'Checkout';
      el.innerHTML = '';
      el.appendChild(a);
    });
  }
  function boot() {
    fetch('/data/regional-checkout.json', { credentials: 'same-origin' })
      .then(function (res) { return res.ok ? res.json() : { products: {} }; })
      .then(mount)
      .catch(function () { mount({ products: {} }); });
  }
  if (typeof module === 'object' && module && module.exports) module.exports = { realLink: realLink };
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();
