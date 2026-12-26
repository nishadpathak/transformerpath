const fs=require('fs');const assert=require('assert');
for(const f of ['_partials/header.html','_partials/header-standalone.html','_partials/footer.html','index.html']){
  const s=fs.readFileSync(f,'utf8');
  assert(s.includes('brand/logo-mark.png'),f+' uses uploaded logo');
  assert(!s.includes('<svg class="logo-mark"'),f+' old svg logo gone');
}
for(const f of ['brand/logo-mark.png','brand/logo-1024.png','brand/social-profile-1080.png','brand/favicon-32.png','brand/apple-touch-icon.png','brand/icon-512.png','brand/icon-maskable-512.png','brand/og-image.png','brand/favicon.ico','brand/favicon.svg'])
  assert(fs.statSync(f).size>500,f+' exists');
assert(fs.readFileSync('brand/favicon.svg','utf8').includes('#f5a623'), 'favicon.svg carries the amber grid-path glyph');
assert(!fs.readFileSync('brand/favicon.svg','utf8').includes('data:image/png'), 'favicon.svg is the vector glyph, not the retired coil raster');
console.log('logo-uploaded ok');
