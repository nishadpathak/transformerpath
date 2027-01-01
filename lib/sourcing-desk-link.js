'use strict';
/* Published pages keep their own footer copies. The shared footer partial
 * is the source of the link; this stamp puts the same link on every
 * published site footer so the Sourcing Desk is reachable site-wide. */

const HREF = 'https://sourcing.transformerpath.com';
const LABEL = 'Sourcing Desk: transformer spares and accessories';
const LINK = '<a href="' + HREF + '">' + LABEL + '</a>';

function ensureSourcingFooter(html) {
  const source = String(html || '');
  const match = source.match(/<footer\b[\s\S]*?<\/footer>/i);
  if (!match) return source;
  const footer = match[0];
  if (footer.indexOf(HREF) !== -1) return source;
  let nextFooter = footer;
  if (/<a href\s*=\s*["'][^"']*rfq\.html["'][^>]*>RFQ Board<\/a>/i.test(footer)) {
    nextFooter = footer.replace(
      /(<a href\s*=\s*["'][^"']*rfq\.html["'][^>]*>RFQ Board<\/a>)/i,
      '$1' + LINK
    );
  } else if (/footer-col-label">DIRECTORY<\/p>/i.test(footer)) {
    nextFooter = footer.replace(
      /(<p class="footer-col-label">DIRECTORY<\/p>)/i,
      '$1' + LINK
    );
  } else {
    return source;
  }
  return source.replace(footer, nextFooter);
}

module.exports = { ensureSourcingFooter, HREF, LABEL };
