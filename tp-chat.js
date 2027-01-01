/* TransformerPath site assistant.
   Automated, free to run: no AI provider, no API key, no third party.
   Questions are matched in the browser against the written answers below.
   Nothing typed is sent anywhere unless the visitor submits the request form,
   which posts to the existing Netlify "contact" form and the notify function. */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  var EMAIL = 'hello@transformerpath.com';

  /* k: phrases that select the answer. a: the answer. l: [label, path] links. */
  var TOPICS = [
    { id: 'hello', k: ['hello', 'hi', 'hey', 'good morning', 'good evening', 'salam'],
      a: 'Hello. Ask me about transformers, or ask for a quote.' },
    { id: 'bot', k: ['are you a bot', 'are you human', 'are you ai', 'are you real', 'who are you', 'what are you', 'chatbot', 'robot'],
      a: 'I am an automated assistant, not a person. I give prepared answers about transformers and this site, and I can pass your request to the TransformerPath team.' },
    { id: 'contact', k: ['contact', 'email you', 'talk to a person', 'talk to someone', 'speak to', 'human', 'phone number', 'whatsapp'],
      a: 'Email the team at ' + EMAIL + ', or use the request form here.', l: [['Contact page', '/contact.html']] },
    { id: 'what', k: ['what is a transformer', 'how does a transformer work', 'how transformer works', 'working principle'],
      a: 'A transformer moves AC power between circuits through a shared magnetic field. Alternating current in one winding creates changing flux in the core, which induces voltage in the other winding. The voltage ratio follows the turns ratio. It does not work on steady DC.',
      l: [['Learning hub', '/learn.html'], ['3D models', '/explorer.html']] },
    { id: 'sizing', k: ['size a transformer', 'sizing', 'what size', 'kva do i need', 'calculate kva', 'rating do i need', 'select rating', 'full load current'],
      a: 'Add up the connected load, apply a demand factor, divide by power factor to get kVA, allow for growth, then pick the next standard rating. Three-phase full-load current in amps = kVA x 1000 / (1.732 x line voltage). Harmonics, motor starting, altitude and high ambient can all call for a bigger unit or a derating, so have an engineer check the final choice.',
      l: [['Design calculator', '/calculator.html'], ['Engineering hub', '/tools.html']] },
    { id: 'cooling', k: ['cooling', 'onan', 'onaf', 'ofaf', 'odaf', 'ofwf', 'radiator'],
      a: 'The four letters describe cooling. ONAN: oil circulates naturally, air cools naturally. ONAF: fans force the air. OFAF: pumps force the oil and fans force the air. ODAF: the pumped oil is directed through the windings. Large units often carry two or three ratings, one per cooling stage.',
      l: [['Standards', '/standards.html']] },
    { id: 'drytype', k: ['dry type', 'cast resin', 'oil immersed', 'oil filled', 'oil or dry', 'dry or oil'],
      a: 'Oil-immersed units cool well, cover the highest ratings and voltages, and usually cost less for the same rating. Dry-type (including cast resin) units have no oil, so they are common indoors and where fire risk matters, mostly up to around 36 kV. Site rules, fire protection and environment usually decide.',
      l: [['Manufacturers', '/manufacturers.html']] },
    { id: 'vector', k: ['vector group', 'dyn11', 'ynd11', 'dyn5', 'yyn0', 'phase shift', 'clock number'],
      a: 'A vector group states how the windings are connected and the phase shift between them. In Dyn11, the HV winding is delta, the LV winding is star with neutral brought out, and the number 11 means LV leads HV by 30 degrees. Units run in parallel need compatible phase shifts.' },
    { id: 'parallel', k: ['parallel', 'paralleling'],
      a: 'For parallel operation match the voltage ratio and tap position, phase displacement (vector group), phase sequence and frequency, and keep short-circuit impedances close (a common rule is within 10%). A rating ratio much beyond 2:1 is usually avoided.' },
    { id: 'impedance', k: ['impedance', 'percent z', 'short circuit', 'fault current'],
      a: 'Percent impedance is the share of rated voltage needed to drive rated current with the other winding shorted. Higher impedance limits fault current but raises voltage drop. A quick estimate of fault current on an infinite source is full-load current / (impedance % / 100).' },
    { id: 'losses', k: ['losses', 'no load loss', 'load loss', 'core loss', 'copper loss', 'efficiency', 'capitalisation', 'capitalization', 'tco'],
      a: 'No-load (core) loss is there whenever the unit is energised. Load (winding) loss rises with the square of the load. Buyers often price both over the life of the unit (loss capitalisation) and compare quotes on total cost, not purchase price alone.',
      l: [['Design calculator', '/calculator.html']] },
    { id: 'tap', k: ['tap changer', 'tapchanger', 'oltc', 'detc', 'on load tap', 'off circuit tap', 'taps'],
      a: 'Tap changers adjust the turns ratio to hold voltage. An on-load tap changer (OLTC) switches while carrying load. A de-energised tap changer (DETC) may only be moved with the transformer switched off.',
      l: [['On-load tap changers', '/oltc.html']] },
    { id: 'bushing', k: ['bushing', 'bushings'],
      a: 'A bushing takes a live conductor through the earthed tank. Lower voltages often use solid porcelain types. High voltages use condenser bushings (OIP, RIP or RIS) that grade the electric stress.',
      l: [['About bushings', '/bushing.html'], ['Parts and suppliers', '/components.html']] },
    { id: 'dga', k: ['dga', 'dissolved gas', 'acetylene', 'gas in oil', 'oil test', 'oil analysis'],
      a: 'Dissolved gas analysis reads the gases in the oil to spot faults early. Broadly, hydrogen can point to partial discharge, ethylene to overheating, acetylene to arcing, and carbon oxides to paper insulation ageing. Use IEC 60599 or IEEE C57.104, look at the trend, and have a specialist confirm before acting.',
      l: [['Engineering hub', '/tools.html'], ['Testing labs', '/laboratories.html']] },
    { id: 'buchholz', k: ['buchholz', 'gas relay', 'protection', 'differential protection', 'pressure relief', 'relay trip', 'tripped'],
      a: 'Common protection includes a Buchholz relay (gas and oil surge, conservator units), pressure relief, oil and winding temperature trips, differential and overcurrent relays. After a trip do not re-energise until qualified staff have found the cause.',
      l: [['Service and repair', '/services.html']] },
    { id: 'temp', k: ['temperature rise', 'overheating', 'hot spot', 'overload', 'loading', 'ambient', 'altitude', 'derating'],
      a: 'For oil-immersed units, IEC 60076-2 normal limits are 60 K top-oil rise and 65 K average winding rise (ON and OF cooling), based on standard ambient conditions. Hotter sites or altitude above 1000 m need lower rises or a derating. Short-term overloading follows IEC 60076-7.',
      l: [['Standards', '/standards.html']] },
    { id: 'tests', k: ['routine test', 'type test', 'factory acceptance', 'fat', 'testing', 'commissioning', 'megger', 'insulation resistance'],
      a: 'Routine factory tests under IEC 60076 include winding resistance, ratio and phase displacement, impedance and load loss, no-load loss and current, and dielectric tests. Type tests include temperature rise and lightning impulse. Site commissioning repeats the key checks before energising.',
      l: [['Testing labs', '/laboratories.html']] },
    { id: 'standards', k: ['standard', 'standards', 'iec', 'ieee', 'ansi', 'iec 60076', 'c57'],
      a: 'Power transformers are mainly covered by the IEC 60076 series or the IEEE C57 series. Dry-type units are in IEC 60076-11. Your utility or project specification takes priority where it adds requirements.',
      l: [['Standards and codes', '/standards.html']] },
    { id: 'ctvt', k: ['current transformer', 'voltage transformer', 'instrument transformer', 'ct ratio', 'potential transformer'],
      a: 'Instrument transformers scale current (CT) or voltage (VT) down for meters and relays. Never open-circuit a CT secondary under load: it can produce a dangerous voltage.' },
    { id: 'auto', k: ['autotransformer', 'auto transformer'],
      a: 'An autotransformer shares part of its winding between input and output. It is smaller and has lower losses when the ratio is close, but gives no electrical isolation.',
      l: [['Autotransformer sizing', '/autotransformer-sizing.html']] },
    { id: 'earthing', k: ['earthing transformer', 'grounding transformer', 'zigzag', 'zig zag', 'neutral earthing'],
      a: 'An earthing (grounding) transformer, often zigzag connected, provides a neutral point on a delta or unearthed system so earth faults can be detected and limited. Quotes need system voltage, fault current and duration.' },
    { id: 'lead', k: ['lead time', 'lead times', 'delivery time', 'how long', 'waiting time', 'shortage'],
      a: 'Lead time depends on rating, voltage, factory slots and key parts such as core steel, bushings and tap changers. Check the published figures and their sources, then confirm a slot in writing with the maker.',
      l: [['Lead times', '/article-lead-times.html'], ['Bottlenecks', '/bottlenecks/']] },
    { id: 'makers', k: ['manufacturer', 'manufacturers', 'supplier', 'suppliers', 'who makes', 'factory', 'factories', 'vendor', 'directory'],
      a: 'The directory lets you look up transformer makers, parts suppliers, labs and repair firms. If you tell us what you need, the team can review it.',
      l: [['Directory', '/directory.html'], ['Manufacturers', '/manufacturers.html']], q: true },
    { id: 'repair', k: ['repair', 'service', 'refurbish', 'rewind', 'maintenance', 'rental', 'emergency', 'failed transformer', 'leak'],
      a: 'For repair, refurbishment or a temporary unit, use the service and rental listings. For a live fault or oil leak, keep people clear and call your utility or a qualified service firm first.',
      l: [['Service and repair', '/services.html'], ['Rental and emergency', '/rental-emergency.html']], q: true },
    { id: 'tenders', k: ['tender', 'tenders', 'bid', 'bids', 'procurement'],
      a: 'See open transformer tenders, or sign up for free tender alerts.',
      l: [['Tenders', '/tenders.html'], ['Tender alerts', '/tender-alerts.html']] },
    { id: 'jobs', k: ['job', 'jobs', 'career', 'vacancy', 'hiring', 'work with you'],
      a: 'Transformer and HV/MV roles are on the jobs page.', l: [['Jobs', '/jobs.html']] },
    { id: 'learn', k: ['learn', 'course', 'training', 'study', 'book', 'books', 'student'],
      a: 'The learning hub has design chapters and study material.', l: [['Learning hub', '/learn.html'], ['Books', '/books.html']] },
    { id: 'listing', k: ['list my company', 'add my company', 'claim profile', 'claim my', 'advertise', 'sponsor', 'verified profile', 'wrong information', 'correction'],
      a: 'You can list or claim a company, correct a listing, or sponsor from these pages.',
      l: [['List a company', '/list-company.html'], ['Verified profiles', '/verified.html'], ['Sponsorship', '/sponsor.html']] },
    { id: 'plans', k: ['pricing plan', 'pricing plans', 'subscription', 'your plans', 'is it free', 'membership'],
      a: 'This assistant and the quote request are free. Paid plans are listed on the pricing page.', l: [['Pricing plans', '/pricing.html']] },
    { id: 'thanks', k: ['thanks', 'thank you', 'shukran'], a: 'You are welcome.' }
  ];

  var QUOTE = /\b(quote|quotation|rfq|price|prices|cost|how much|buy|buying|purchase|order|enquiry|inquiry|supply me|we need|i need|looking for|require|required)\b/i;
  var KVA_QUESTION = /kva do i need|what size|rating do i need/i;

  function normalise(s) {
    return ' ' + String(s || '').toLowerCase().replace(/[^a-z0-9%]+/g, ' ').trim() + ' ';
  }

  function match(text) {
    var t = normalise(text), best = null, score = 0;
    TOPICS.forEach(function (topic) {
      var s = 0;
      topic.k.forEach(function (k) {
        var n = normalise(k);
        if (t.indexOf(n) !== -1) s += n.trim().split(' ').length * 2 + n.length / 100;
      });
      if (topic.id === 'hello' && t.trim().split(' ').length > 4) s = 0;
      if (s > score) { score = s; best = topic; }
    });
    return best;
  }

  function wantsQuote(text) {
    if (KVA_QUESTION.test(text)) return false;
    return QUOTE.test(text);
  }

  if (window.TP_CHAT_TEST) { window.TP_CHAT = { match: match, wantsQuote: wantsQuote, topics: TOPICS }; return; }

  var CSS = '#tp-chat-btn{position:fixed;left:18px;bottom:18px;z-index:900;min-height:44px;padding:10px 16px;border-radius:999px;border:1px solid #f5a623;background:#0d1b2e;color:#fff;font:700 .9rem/1 var(--font-sans,system-ui,sans-serif);box-shadow:0 4px 14px rgba(0,0,0,.28);cursor:pointer}'
    + '#tp-chat{position:fixed;left:18px;bottom:72px;z-index:9000;width:min(370px,calc(100vw - 24px));height:min(560px,calc(100vh - 96px));height:min(560px,calc(100dvh - 96px));display:flex;flex-direction:column;background:var(--card,#fff);color:var(--text,#16202e);border:1px solid var(--border,#ccd3dd);border-radius:14px;box-shadow:0 16px 40px rgba(0,0,0,.35);overflow:hidden;font:14px/1.45 var(--font-sans,system-ui,sans-serif)}'
    + '#tp-chat[hidden]{display:none}'
    + '#tp-chat header{position:static;display:flex;align-items:center;gap:8px;padding:10px 12px;margin:0;background:#0d1b2e;color:#fff}'
    + '#tp-chat header div{flex:1}#tp-chat header strong{display:block}#tp-chat header span{font-size:12px;opacity:.8}'
    + '#tp-chat header button{background:none;border:0;color:#fff;font-size:1.5rem;min-width:44px;min-height:44px;cursor:pointer}'
    + '#tp-chat-log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}'
    + '.tp-chat-m{max-width:90%;padding:9px 12px;border-radius:12px;border:1px solid var(--border,#ccd3dd);white-space:pre-wrap;overflow-wrap:anywhere;flex:none}'
    + '.tp-chat-m.me{align-self:flex-end;background:#f5a623;border-color:#f5a623;color:#0d1b2e}'
    + '.tp-chat-m a{display:inline-block;margin:6px 12px 0 0;font-weight:700;text-decoration:underline;color:inherit}'
    + '#tp-chat button.tp-chip{font:600 13px/1.2 inherit;padding:8px 12px;min-height:36px;border-radius:999px;border:1px solid #f5a623;background:transparent;color:inherit;cursor:pointer}'
    + '.tp-chat-chips{display:flex;flex-wrap:wrap;gap:6px;flex:none}'
    + '#tp-chat-ask{display:flex;gap:8px;padding:10px;margin:0;border-top:1px solid var(--border,#ccd3dd)}'
    + '#tp-chat input,#tp-chat textarea{box-sizing:border-box;width:100%;margin:0;font:inherit;font-size:16px;padding:9px 10px;border-radius:8px;border:1px solid #8a94a6;background:var(--bg,#fff);color:var(--text,#16202e)}'
    + '#tp-chat .tp-send{flex:none;min-height:42px;padding:8px 14px;border:0;border-radius:8px;background:#f5a623;color:#0d1b2e;font-weight:800;cursor:pointer}'
    + '.tp-chat-form{display:flex;flex-direction:column;gap:7px;flex:none;border:1px solid var(--border,#ccd3dd);border-radius:12px;padding:12px;margin:0}'
    + '.tp-chat-form label{font-size:12px;font-weight:700;margin:0}.tp-chat-form label.tp-ok{display:flex;gap:8px;align-items:flex-start;font-weight:400}.tp-chat-form label.tp-ok input{width:auto;margin-top:3px}'
    + '.tp-chat-hp{position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden}'
    + 'html.tp-pwa-standalone #tp-chat-btn{bottom:84px}html.tp-pwa-standalone #tp-chat{bottom:136px;height:min(500px,calc(100dvh - 160px))}'
    + '@media print{#tp-chat-btn,#tp-chat{display:none}}';

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text) n.textContent = text;
    return n;
  }

  function build() {
    if (document.getElementById('tp-chat-btn')) return;
    var style = el('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var btn = el('button', { type: 'button', id: 'tp-chat-btn', 'aria-expanded': 'false', 'aria-controls': 'tp-chat' }, 'Ask a question');
    var box = el('section', { id: 'tp-chat', role: 'dialog', 'aria-label': 'TransformerPath automated assistant', 'data-clarity-mask': 'true' });
    box.hidden = true;
    var head = el('header');
    var title = el('div');
    title.appendChild(el('strong', {}, 'TransformerPath assistant'));
    title.appendChild(el('span', {}, 'Automated, not a person. It can be wrong.'));
    var close = el('button', { type: 'button', 'aria-label': 'Close assistant' }, '\u00d7');
    head.appendChild(title);
    head.appendChild(close);
    var log = el('div', { id: 'tp-chat-log', 'aria-live': 'polite' });
    var ask = el('form', { id: 'tp-chat-ask' });
    var input = el('input', { type: 'text', maxlength: '500', placeholder: 'Type your question', 'aria-label': 'Your question', autocomplete: 'off' });
    ask.appendChild(input);
    ask.appendChild(el('button', { type: 'submit', 'class': 'tp-send' }, 'Send'));
    box.appendChild(head);
    box.appendChild(log);
    box.appendChild(ask);
    document.body.appendChild(box);
    document.body.appendChild(btn);

    function scroll(node) {
      log.scrollTop = node ? Math.max(0, node.offsetTop - log.offsetTop - 8) : log.scrollHeight;
    }

    function say(text, links, me) {
      var m = el('div', { 'class': 'tp-chat-m' + (me ? ' me' : '') }, text);
      if (links && links.length) {
        m.appendChild(el('br'));
        links.forEach(function (l) { m.appendChild(el('a', { href: l[1] }, l[0])); });
      }
      log.appendChild(m);
      scroll();
      return m;
    }

    function chips(list) {
      var row = el('div', { 'class': 'tp-chat-chips' });
      list.forEach(function (c) {
        var b = el('button', { type: 'button', 'class': 'tp-chip' }, c[0]);
        b.addEventListener('click', c[1]);
        row.appendChild(b);
      });
      log.appendChild(row);
      scroll();
    }

    function quoteForm(need) {
      var old = log.querySelector('.tp-chat-form');
      if (old) { scroll(old); return; }
      var f = el('form', { 'class': 'tp-chat-form' });
      function field(name, label, attrs, area) {
        var id = 'tp-chat-' + name;
        f.appendChild(el('label', { 'for': id }, label));
        var a = { id: id, name: name, maxlength: area ? '1500' : '160' };
        if (area) a.rows = '3';
        Object.keys(attrs || {}).forEach(function (k) { a[k] = attrs[k]; });
        var n = el(area ? 'textarea' : 'input', a);
        f.appendChild(n);
        return n;
      }
      var hp = el('p', { 'class': 'tp-chat-hp', 'aria-hidden': 'true' });
      var trap = el('input', { name: 'bot-field', tabindex: '-1', autocomplete: 'off' });
      hp.appendChild(trap);
      f.appendChild(hp);
      field('name', 'Your name *', { required: '', autocomplete: 'name' });
      field('email', 'Work email *', { required: '', type: 'email', autocomplete: 'email' });
      field('company', 'Company', { autocomplete: 'organization' });
      field('country', 'Delivery country *', { required: '', autocomplete: 'country-name' });
      var needBox = field('need', 'What do you need? *', { required: '' }, true);
      needBox.value = need || '';
      field('rating', 'Rating and voltage', { placeholder: 'e.g. 1000 kVA, 11/0.415 kV' });
      field('quantity', 'Quantity', {});
      var ok = el('label', { 'class': 'tp-ok' });
      ok.appendChild(el('input', { type: 'checkbox', required: '' }));
      var okText = el('span', {}, 'TransformerPath may use these details to reply to me. Suppliers do not get them without my agreement. ');
      okText.appendChild(el('a', { href: '/privacy.html' }, 'Privacy'));
      ok.appendChild(okText);
      f.appendChild(ok);
      var send = el('button', { type: 'submit', 'class': 'tp-send' }, 'Send request');
      f.appendChild(send);
      var status = el('div', { role: 'status' });
      f.appendChild(status);

      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (trap.value) return;
        var v = {};
        ['name', 'email', 'company', 'country', 'need', 'rating', 'quantity'].forEach(function (k) {
          v[k] = f.querySelector('[name="' + k + '"]').value.trim();
        });
        if (!v.name || !v.email || !v.country || !v.need) { status.textContent = 'Please fill in the fields marked *.'; return; }
        var now = new Date();
        var ref = 'TPC-' + (now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()) + '-' + Math.floor(1000 + Math.random() * 9000);
        var message = 'Reference: ' + ref + '\nCompany: ' + (v.company || 'not given') + '\nDelivery country: ' + v.country
          + '\nRating and voltage: ' + (v.rating || 'not given') + '\nQuantity: ' + (v.quantity || 'not given')
          + '\nPage: ' + location.pathname + '\nReply consent: yes\n\n' + v.need;
        var row = { 'form-name': 'contact', 'bot-field': '', name: v.name, email: v.email, topic: 'Quote request (site assistant)', message: message };
        send.disabled = true;
        status.textContent = 'Sending...';
        fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(row).toString() })
          .then(function (r) {
            if (!r.ok) throw new Error('failed');
            fetch('/.netlify/functions/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ form: 'chat-quote', reference: ref, name: v.name, email: v.email, message: message }) }).catch(function () {});
            try { if (window.TP_EVENT) window.TP_EVENT('rfq_submitted', { entry_source: 'site_assistant' }); } catch (x) {}
            f.remove();
            say('Thanks. Your request is sent to TransformerPath. Reference ' + ref + '. This is not a quote or an order. Suppliers have not been contacted.');
          })
          .catch(function () {
            send.disabled = false;
            status.textContent = 'That did not send. Please try again, or email ' + EMAIL + '.';
          });
      });
      log.appendChild(f);
      scroll(f);
    }

    function reply(text) {
      var topic = match(text);
      var quote = wantsQuote(text) && (!topic || ['makers', 'repair', 'hello', 'earthing', 'drytype', 'auto', 'ctvt', 'bushing', 'tap'].indexOf(topic.id) !== -1);
      if (quote) {
        var intro = say('I can take this as a request. I cannot give prices here. Fill in the details below and the TransformerPath team will review it.');
        quoteForm(text);
        scroll(intro);
        return;
      }
      if (topic) {
        var m = say(topic.a, topic.l);
        if (topic.q || topic.id === 'contact') chips([['Send a request', function () { quoteForm(''); }]]);
        scroll(m);
        return;
      }
      say('I do not have a prepared answer for that. You can search the site, or send your question to the team.',
        [['Search the site for this', '/search.html?q=' + encodeURIComponent(text)]]);
      chips([['Send it to the team', function () { quoteForm(text); }]]);
    }

    var greeted = false;
    function open(show) {
      box.hidden = !show;
      btn.setAttribute('aria-expanded', show ? 'true' : 'false');
      if (!show) { btn.focus(); return; }
      if (!greeted) {
        greeted = true;
        say('Hello. I am an automated assistant. Ask about transformers or this site, or request a quote.');
        chips([
          ['Request a quote', function () { quoteForm(''); }],
          ['What size do I need?', function () { pose('What size transformer do I need?'); }],
          ['Oil or dry type?', function () { pose('Oil or dry type?'); }],
          ['Lead times', function () { pose('Lead times'); }]
        ]);
      }
      if (window.matchMedia && window.matchMedia('(pointer:fine)').matches) input.focus();
    }

    function pose(text) { say(text, null, true); reply(text); }

    ask.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      input.value = '';
      pose(text);
    });
    btn.addEventListener('click', function () { open(box.hidden); });
    close.addEventListener('click', function () { open(false); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') open(false); });
  }

  if (/\/(admin|admin-student-reviews|review|supplier-inbox|offline)(\.html)?$/.test(location.pathname)) return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
