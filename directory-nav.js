(function () {
  'use strict';
  if (!document.querySelector('script[src*="tp-crosslinks.js"]')) {
    var cross = document.createElement('script');
    cross.src = '/tp-crosslinks.js';
    cross.defer = true;
    document.head.appendChild(cross);
  }
  var path = window.location.pathname.replace(/\/+$/, '') || '/';
  // Carry the directory entry point only along the current purchase journey.
  var placement = new URLSearchParams(location.search).get('tp_placement') || '';
  var allowed = /^(directory_promotion|directory_claim|directory_nav|country_directory|company_profile|specialist_directory)$/;
  if (!allowed.test(placement)) placement = '';
  function tagLink(link) {
    if (!link || !link.href) return;
    var url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !/^\/(?:list-company(?:\.html)?|sponsor(?:\.html)?|checkout|pricing(?:\.html)?|claim-profile(?:\.html)?|claim-listing)(?:\/|$)/.test(url.pathname)) return;
    var source = placement;
    if (path === '/directory.html' || path === '/directory') {
      if (link.closest('.directory-local-nav')) source = 'directory_nav';
      else source = url.hash === '#directory-promotion' ? 'directory_promotion' : 'directory_claim';
    } else if (/^\/directory\/country\//.test(path)) source = 'country_directory';
    else if (path === '/company.html' || /^\/manufacturers\/(?!country$|capability$)[^/]+$/.test(path) || /^\/(company|companies)\//.test(path)) source = 'company_profile';
    else if (/^\/(components|manufacturers|laboratories|machinery|services|logistics|rental-emergency)(?:\.html|\/|$)/.test(path)) source = 'specialist_directory';
    if (!source || url.searchParams.get('tp_placement') === source) return;
    url.searchParams.set('tp_placement', source);
    link.href = url.href;
  }
  function tagClicked(event) {
    if (event.target.closest) tagLink(event.target.closest('a[href]'));
  }
  document.addEventListener('click', tagClicked, true);
  document.addEventListener('contextmenu', tagClicked, true);
  document.addEventListener('auxclick', tagClicked, true);
  var isDirectory = /^\/(directory|manufacturers|components|machinery|laboratories|services|rental-emergency|buyers-guide|buyers|epc|markets|buy-early|spare-capacity|lead-times|bottlenecks|rfq)(?:\.html|\/|$)/i.test(path);
  if (!isDirectory || document.querySelector('.directory-local-nav')) return;
  var links = [
    { href: '/directory.html', label: 'Directory', match: /^\/directory(?:\.html)?$/i },
    { href: '/manufacturers.html', label: 'Manufacturers', match: /^\/manufacturers(?:\.html|\/)/i },
    { href: '/components.html', label: 'Components & materials', match: /^\/components(?:\.html|\/)/i },
    { href: '/machinery.html', label: 'Machinery', match: /^\/machinery(?:\.html|\/)/i },
    { href: '/laboratories.html', label: 'Testing labs', match: /^\/laboratories(?:\.html|\/)/i },
    { href: '/services.html', label: 'Services & repair', match: /^\/services(?:\.html|\/)/i },
    { href: '/rental-emergency.html', label: 'Rental & emergency', match: /^\/rental-emergency(?:\.html|\/)/i },
    { href: '/buyers-guide.html', label: 'Buyers & utilities', match: /^\/(buyers-guide|buyers)(?:\.html|\/)/i },
    { href: '/epc.html', label: 'EPC & substations', match: /^\/epc(?:\.html|\/)/i },
    { href: '/markets.html', label: 'Markets', match: /^\/markets(?:\.html|\/)/i }
  ];
  var nav = document.createElement('nav');
  nav.className = 'directory-local-nav';
  nav.setAttribute('aria-label', 'Directory sections');
  nav.innerHTML = '<div class="directory-local-inner"><div class="directory-local-primary">' +
    links.map(function (item) {
      var active = item.match.test(path);
      return '<a href="' + item.href + '"' + (active ? ' class="is-active" aria-current="page"' : '') + '>' + item.label + '</a>';
    }).join('') +
    '</div><div class="directory-local-actions"><span>Shortlist</span><a href="/compare.html">Compare</a><a href="/rfq.html">Post an RFQ</a><a href="/list-company.html">Add or claim listing</a></div></div>';
  var style = document.createElement('style');
  style.textContent = '.directory-local-nav{border-top:1px solid var(--border);border-bottom:1px solid var(--border);background:rgba(13,27,46,.96);position:relative;z-index:2}.directory-local-inner{max-width:1180px;margin:0 auto;padding:8px 20px;display:flex;gap:16px;align-items:center;justify-content:space-between}.directory-local-primary,.directory-local-actions{display:flex;gap:4px;align-items:center;flex-wrap:wrap}.directory-local-nav a{color:var(--muted);text-decoration:none;padding:7px 9px;border-radius:4px;white-space:nowrap;font-size:.78rem}.directory-local-nav a:hover,.directory-local-nav a:focus-visible{color:var(--ink);background:rgba(245,166,35,.1)}.directory-local-nav a.is-active{color:var(--ink);background:rgba(245,166,35,.16);box-shadow:inset 0 -2px var(--accent)}.directory-local-actions{border-left:1px solid var(--border);padding-left:12px}.directory-local-actions span{color:var(--accent);font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-right:2px}@media(max-width:900px){.directory-local-inner{align-items:flex-start;flex-direction:column;gap:4px}.directory-local-actions{border-left:0;border-top:1px solid var(--border);padding:5px 0 0;width:100%}}@media(max-width:560px){.directory-local-inner{padding:7px 14px}.directory-local-primary,.directory-local-actions{flex-wrap:nowrap;overflow-x:auto;width:100%;scrollbar-width:none}.directory-local-primary::-webkit-scrollbar,.directory-local-actions::-webkit-scrollbar{display:none}.directory-local-nav a{font-size:.74rem;padding:7px 8px}}';
  document.head.appendChild(style);
  var header = document.querySelector('header');
  if (header && header.parentNode) header.parentNode.insertBefore(nav, header.nextSibling);
})();
