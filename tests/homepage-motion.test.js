/* Homepage motion guardrails: short GPU-only reveals, reduced-motion
   counters/parallax, fine-pointer-only parallax capped at 3px. */
const fs = require('fs');
const path = require('path');
const home = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (name, ok) => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); if (!ok) fail++; };

check('reveal is 450ms transform/opacity only',
  /\.js \.reveal \{ opacity:0; transform:translateY\(14px\); transition:opacity \.45s cubic-bezier\(\.16,1,\.3,1\), transform \.45s/.test(home));
check('reveal disabled under reduced motion',
  /@media \(prefers-reduced-motion: reduce\)\{ \.js \.reveal \{ opacity:1; transform:none; transition:none; \} \}/.test(home));
check('KPI counter honours reduced motion',
  /function countUp\(el\)\{[\s\S]{0,300}prefers-reduced-motion: reduce/.test(home));
check('parallax is fine-pointer + reduced-motion gated',
  home.includes("matchMedia('(pointer: fine)')") &&
  /Pointer parallax[\s\S]{0,600}prefers-reduced-motion: reduce/.test(home));
check('parallax capped at 3px via CSS vars',
  home.includes('transform:translate3d(var(--px,0px),var(--py,0px),0)') &&
  home.includes('*6;'));
check('no layout-property animation in reveal/parallax',
  !/\.reveal \{[^}]*transition:[^}]*(height|width|top|left)/.test(home));

process.exit(fail ? 1 : 0);
