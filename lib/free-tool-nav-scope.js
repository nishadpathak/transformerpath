'use strict';
// These explicitly free workflows must not appear to carry a plan price.
// Preserve the destination and all other menu items; price pages stay unchanged.
const FREE_TOOL_FILES = new Set(['supplier-passport.html','request-urgent.html','component-availability.html','autotransformer.html']);
const LABELS = new Map([
 ['Plans ($199 / $599)','Plans'],
 ['Tenders CSV ($99)','Tenders CSV'],
 ['Learning ($199)','Learning'],
 ['Engineering Pro ($599)','Engineering Pro']
]);
function headerFor(file,header) {
  if(!FREE_TOOL_FILES.has(String(file).replace(/^\.\//,''))) return header;
  return header.replace(/(<a\b[^>]*>)([^<]+)(<\/a>)/g,(all,open,label,close)=>LABELS.has(label)?open+LABELS.get(label)+close:all);
}
module.exports={headerFor,FREE_TOOL_FILES};
