const fs=require('fs');const assert=require('assert');
for(const f of ['_partials/header.html','_partials/header-standalone.html','_partials/footer.html','index.html']){
  const s=fs.readFileSync(f,'utf8');
  assert(s.includes('brand/logo-mark.svg'),f+' uses uploaded logo');
  assert(!s.includes('<svg class="logo-mark"'),f+' old svg logo gone');
}
// SVG wrappers embed the uploaded logo PNG as data URI (text-pushable);
// binary icon set is regenerated from brand/logo-source.jpg when a
// binary-capable push route is available.
for(const f of ['brand/logo-mark.svg','brand/favicon.svg']){
  const s=fs.readFileSync(f,'utf8');
  assert(s.length>5000 && s.includes('data:image/png;base64,'),f+' embeds uploaded logo');
}
console.log('logo-uploaded ok');
