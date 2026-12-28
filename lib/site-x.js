/* Official TransformerPath X and LinkedIn accounts in the site header,
 * and the X account in the footer. Plain links: no SDK, no embed, no
 * tracking script.
 *
 * The same anchors live in _partials/header.html and _partials/footer.html.
 * build-dist.js calls ensureSiteX so a page that was not regenerated from
 * those partials still publishes the links.
 */
'use strict';

var ACCOUNT = 'https://x.com/transformerpath';

var ICON_PATH = 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z';

var HEADER_LINK = '<a class="tp-x-link" href="' + ACCOUNT + '" target="_blank" rel="noopener" aria-label="TransformerPath on X" title="TransformerPath on X"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="' + ICON_PATH + '"/></svg></a>';

var FOOTER_LINK = '<a class="tp-li-btn tp-x-follow" href="' + ACCOUNT + '" target="_blank" rel="noopener" aria-label="TransformerPath on X"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="' + ICON_PATH + '"/></svg>Follow us on X</a>';

var ACCOUNT_HREF = 'href="' + ACCOUNT + '"';

// No LinkedIn Company Page exists yet (creation blocked on government-ID
// workplace verification, parked 2026-12-23), so /company/transformerpath
// is a 404. Promote the TransformerPath Team profile instead. Swap LINKEDIN
// back to the Company Page URL if/when a Page is created and verified.
var LINKEDIN = 'https://www.linkedin.com/in/transformerpath-t-9bb2b9430/';
var LINKEDIN_ICON = 'M4.98 3.5a2.5 2.5 0 1 1 0 5.1 2.5 2.5 0 0 1 0-5.1zM3 9h4v12H3zM10 9h3.8v1.7h.05c.53-1 1.83-2 3.77-2 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.5c0-1.31-.02-3-1.83-3-1.83 0-2.11 1.43-2.11 2.9V21h-4z';
var HEADER_LINKEDIN = '<a class="tp-li-link" href="' + LINKEDIN + '" target="_blank" rel="noopener" aria-label="TransformerPath on LinkedIn" title="TransformerPath on LinkedIn"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="' + LINKEDIN_ICON + '"/></svg></a>';
var LINKEDIN_HREF = 'href="' + LINKEDIN + '"';

function masked(html) {
  return String(html || '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, function (block) {
      return block.replace(/./g, ' ');
    })
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, function (block) {
      return block.replace(/./g, ' ');
    });
}

function spans(html, tag) {
  var view = masked(html);
  var re = new RegExp('<' + tag + '\\b[^>]*>[\\s\\S]*?<\\/' + tag + '>', 'gi');
  var found = [];
  var match;
  while ((match = re.exec(view))) {
    found.push({
      start: match.index,
      end: match.index + match[0].length,
      html: html.slice(match.index, match.index + match[0].length)
    });
  }
  return found;
}

function headerWithAccount(block) {
  var next = block;
  if (next.indexOf(ACCOUNT_HREF) === -1) {
    if (next.indexOf('<span class="tpnav-utils">') !== -1) {
      next = next.replace('<span class="tpnav-utils">', '<span class="tpnav-utils">' + HEADER_LINK);
    } else if (next.indexOf('<div class="gl-top-links">') !== -1) {
      next = next.replace('<div class="gl-top-links">', '<div class="gl-top-links">' + HEADER_LINK);
    } else if (/\btpnav\b/.test(next) && next.indexOf('</nav>') !== -1) {
      next = next.replace('</nav>', HEADER_LINK + '</nav>');
    } else {
      next = next.replace(/<\/header>/i, HEADER_LINK + '</header>');
    }
  }
  if (next.indexOf(LINKEDIN_HREF) === -1) {
    if (next.indexOf(HEADER_LINK) !== -1) {
      next = next.replace(HEADER_LINK, HEADER_LINK + HEADER_LINKEDIN);
    } else if (next.indexOf('<span class="tpnav-utils">') !== -1) {
      next = next.replace('<span class="tpnav-utils">', '<span class="tpnav-utils">' + HEADER_LINKEDIN);
    } else if (next.indexOf('<div class="gl-top-links">') !== -1) {
      next = next.replace('<div class="gl-top-links">', '<div class="gl-top-links">' + HEADER_LINKEDIN);
    } else if (/\btpnav\b/.test(next) && next.indexOf('</nav>') !== -1) {
      next = next.replace('</nav>', HEADER_LINKEDIN + '</nav>');
    } else {
      next = next.replace(/<\/header>/i, HEADER_LINKEDIN + '</header>');
    }
  }
  return next;
}

function ensureHeaderAccount(html) {
  var source = String(html || '');
  var blocks = spans(source, 'header');
  if (!blocks.length) return source;
  var cursor = 0;
  var out = '';
  blocks.forEach(function (block) {
    out += source.slice(cursor, block.start);
    out += headerWithAccount(block.html);
    cursor = block.end;
  });
  out += source.slice(cursor);
  return out;
}

function ensureFooterAccount(html) {
  var source = String(html || '');
  var blocks = spans(source, 'footer');
  if (!blocks.length) return source;
  var cursor = 0;
  var out = '';
  blocks.forEach(function (block) {
    out += source.slice(cursor, block.start);
    out += footerWithAccount(block.html);
    cursor = block.end;
  });
  out += source.slice(cursor);
  return out;
}

function footerWithAccount(block) {
  if (block.indexOf(ACCOUNT_HREF) !== -1) return block;
  var linkedin = /(<a\b[^>]*\bdata-linkedin-follow\b[^>]*>[\s\S]*?<\/a>)/i;
  if (linkedin.test(block)) return block.replace(linkedin, '$1' + FOOTER_LINK);
  if (/<div class="copyright">/.test(block)) {
    return block.replace('<div class="copyright">', FOOTER_LINK + '\n    <div class="copyright">');
  }
  return block.replace(/<\/footer>/i, FOOTER_LINK + '</footer>');
}

function ensureSiteX(html) {
  // Normalise the official LinkedIn URL (footer + sameAs) on every
  // published page, including pages not regenerated from the partials.
  var source = String(html || '').replace(
    /https:\/\/www\.linkedin\.com\/company\/transformerpath\/?(?=["'])/g, LINKEDIN);
  return ensureFooterAccount(ensureHeaderAccount(source));
}

function chromeGaps(html) {
  var gaps = [];
  spans(html, 'header').forEach(function (block, index) {
    if (block.html.indexOf(ACCOUNT_HREF) === -1) gaps.push('header #' + (index + 1));
    if (block.html.indexOf(LINKEDIN_HREF) === -1) gaps.push('header LinkedIn #' + (index + 1));
  });
  spans(html, 'footer').forEach(function (block, index) {
    if (block.html.indexOf(ACCOUNT_HREF) === -1) gaps.push('footer #' + (index + 1));
  });
  return gaps;
}

module.exports = {
  ACCOUNT: ACCOUNT,
  LINKEDIN: LINKEDIN,
  HEADER_LINK: HEADER_LINK,
  HEADER_LINKEDIN: HEADER_LINKEDIN,
  FOOTER_LINK: FOOTER_LINK,
  ensureHeaderAccount: ensureHeaderAccount,
  ensureFooterAccount: ensureFooterAccount,
  ensureSiteX: ensureSiteX,
  chromeGaps: chromeGaps
};
