/* Homepage motion guardrails: VISIBLE motion (hero aurora/sweep/rise on
   load incl. phones, 44px/.85s reveals, 10px parallax, pulsing counters),
   GPU-only, everything off under prefers-reduced-motion. */
const fs = require('fs');
const path = require('path');
const home = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (name, ok) => { console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); if (!ok) fail++; };

check('reveal is visible: 44px rise + scale, .85s transform/opacity only',
  /\.js \.reveal \{ opacity:0; transform:translateY\(44px\) scale\(\.96\); transition:opacity \.85s cubic-bezier\(\.16,1,\.3,1\), transform \.85s/.test(home));
check('reveal disabled under reduced motion',
  /@media \(prefers-reduced-motion: reduce\)\{ \.js \.reveal \{ opacity:1; transform:none; transition:none; \} \}/.test(home));
check('hero aurora + light sweep animate on load (phone-visible)',
  home.includes('@keyframes tpAurora') && home.includes('@keyframes tpSweep') &&
  /\.hero-stage::before\{[\s\S]{0,600}animation:tpAurora 11s/.test(home));
check('hero copy rises in stagger on load',
  home.includes('@keyframes tpHeroRise') &&
  /\.hero-stage__copy > \*\{ animation:tpHeroRise \.9s/.test(home) &&
  home.includes('nth-child(8){ animation-delay:1s; }'));
check('proof numbers shimmer + scroll cue bounces',
  home.includes('@keyframes tpShimmer') && home.includes('class="hero-scroll-cue"') &&
  home.includes('@keyframes tpCue'));
check('all hero motion off under reduced motion',
  /\.hero-stage__copy > \*, \.hero-stage__lead strong, \.hero-scroll-cue \{ animation:none; \}/.test(home));
check('KPI counter honours reduced motion and pulses while counting',
  /function countUp\(el\)\{[\s\S]{0,300}prefers-reduced-motion: reduce/.test(home) &&
  home.includes('@keyframes tpCountPop'));
check('parallax is fine-pointer + reduced-motion gated',
  home.includes("matchMedia('(pointer: fine)')") &&
  /Pointer parallax[\s\S]{0,600}prefers-reduced-motion: reduce/.test(home));
check('parallax capped at 10px via CSS vars',
  home.includes('transform:translate3d(var(--px,0px),var(--py,0px),0)') &&
  home.includes('*20;'));
check('card hover lift waits for reveal to settle (motion-done)',
  home.includes('.block .card.motion-done') && home.includes("classList.add('motion-done')"));
check('no layout-property animation in reveal/parallax/hero',
  !/\.(reveal|hero-stage)[^{]*\{[^}]*transition:[^}]*(height|width|top|left)/.test(home) &&
  !/@keyframes tp(Aurora|Sweep|HeroRise|Cue)\{[^}]*\b(width|height|top|left)\s*:/.test(home));

process.exit(fail ? 1 : 0);
