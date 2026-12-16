/* Sub-lessons for chapters 3–7. */
'use strict';

var N = require('./course-math').N;
var render = require('./sublesson-render').render;
function L(text, color) { return { text: text, color: color || '#e8edf4' }; }

var specs = [
  {
    n: 3, slug: 'decisions', short: 'Core flux decisions',
    description: 'Why the designer picks volts per turn and a flux density before ordering steel, and why the course band 1.55 to 1.70 tesla is a teaching choice.',
    learn: [
      'Separate a chosen flux density from the saturation density on the steel datasheet.',
      'See what changes in core area when the same volts per turn is kept and B moves.',
      'Refuse to call the course band a limit from IEC 60076 or IEEE C57.'
    ],
    derivation: [
      'For sinusoidal flux, the rms volts per turn are 4.44 f B A, with B the peak density in teslas and A the net core area in square metres. Rearranged, A = E_t / (4.44 f B). Frequency and volts per turn come from the specification and the turn choice. B is the designer’s choice inside the capability of the grade. A higher B uses less steel and pushes the core closer to saturation, which raises magnetizing current and no-load loss. The loss number itself is a steel-curve result, not a figure this page calculates.',
      'Grain-oriented silicon steel saturates near 2 T. The exact knee is the grade datasheet. This course’s examples use 1.55–1.70 T so the arithmetic stays below that knee. That band is a choice of the course. It is not printed here as a universal standard limit.'
    ],
    svg: {
      label: 'Core area falls as the chosen flux density rises',
      lines: [L('B = 1.55 T → A = ' + N.area155 + ' m²'), L('B = 1.65 T → A = ' + N.area + ' m²', '#f5a623'), L('B = 1.70 T → A = ' + N.area170 + ' m²', '#9fb0c4')],
      caption: 'Same 11 V per turn and 50 Hz. Only the chosen peak density changes.'
    },
    tradeoff: [
      'A smaller core is lighter and usually cheaper in steel, and it runs closer to saturation. A larger core at a lower B has more no-load loss mass and a quieter magnetizing current, at the cost of mass and tank size. No-load loss is not computed from B alone on this page. It needs the grade’s loss curve at that density and the core mass. Those are maker data.'
    ],
    decision: [
      'Freeze 11 V per turn and 50 Hz, then pick a teaching density and publish the area. For the running example the choice is 1.65 T, which gives net area ' + N.area + ' m². Record 1.55 T and 1.70 T beside it so a reviewer can see the area moving. Do not order steel at a density taken from a different grade’s headline.'
    ],
    mistakes: [
      'Calling 1.65 T a standard design flux.',
      'Using gross core area in the volts-per-turn equation. The equation wants the net steel area.',
      'Treating “near 2 T” as the density to design at. That is the saturation neighbourhood, not the working point.'
    ],
    checks: [
      'E_t, f and B are named before A is printed.',
      'The band is described as a course choice.',
      'The grade’s saturation is left to the datasheet.',
      'Net area and gross area are not given the same symbol.'
    ],
    examples: [
      {
        title: 'area at the course densities',
        paras: ['E_t = 11 V, f = 50 Hz. A = 11 / (4.44 × 50 × B).'],
        lines: [
          'At 1.55 T, A = ' + N.area155 + ' m².',
          'At 1.65 T, A = ' + N.area + ' m².',
          'At 1.70 T, A = ' + N.area170 + ' m².'
        ]
      },
      {
        title: 'why 1.65 T is not “the” answer',
        paras: ['Moving from 1.55 T to 1.70 T at fixed volts per turn reduces the net area. The ratio of the two areas is the inverse ratio of the densities, because A is proportional to 1/B.'],
        lines: [
          '1.70 / 1.55 = ' + (1.70 / 1.55).toFixed(4) + ', the density ratio.',
          'The area ratio A(1.55) / A(1.70) matches that density ratio within the five-decimal print.',
          'No-load loss does not follow that ratio. It follows the grade curve and the mass.'
        ]
      }
    ],
    formulas: [
      'A = E_t / (4.44 f B), sinusoidal flux, peak B, net area.',
      'At 11 V, 50 Hz and 1.65 T, A = ' + N.area + ' m².',
      'Saturation near 2 T is a textbook property of this class of steel. The grade datasheet governs.'
    ],
    summary: [
      'Area is fixed once volts per turn, frequency and B are chosen.',
      '1.55–1.70 T is a course band, not a clause.',
      'The working density stays below the saturation neighbourhood.'
    ],
    quiz: [
      { q: 'What net area does 11 V, 50 Hz and 1.65 T give?', a: N.area + ' m².' },
      { q: 'Why does area fall when B rises?', a: 'A = E_t / (4.44 f B). E_t and f are held, so A is inverse to B.' },
      { q: 'Is 1.70 T a standard maximum?', a: 'No. It is the top of this course’s teaching band. The grade datasheet and the loss curve decide a real design.' },
      { q: 'What does “near 2 T” describe?', a: 'The saturation neighbourhood of grain-oriented silicon steel, not the density to put in the area formula.' }
    ]
  },
  {
    n: 3, slug: 'practice', short: 'Core area arithmetic',
    description: 'Compute net core area, gross area with a stated stacking factor, and the flux in webers for the 1000 kVA lesson core at 1.65 tesla.',
    learn: [
      'Recompute A from 11 V, 50 Hz and 1.65 T and match the course string.',
      'Apply a stacking factor only after saying it is an assumed input.',
      'Convert B × A into webers and keep the unit.'
    ],
    derivation: [
      'Net area is the steel that carries the flux. Stacking factor is the fraction of the built core that is steel rather than insulation and gaps between laminations. If the stacking factor is k_s, gross area is A / k_s. This course uses 0.97 only as a stated example factor. A real core uses the factor of the stack as built, from the steel and the insulation coat.',
      'Peak flux Φ = B × A when B is uniform over the net area. That is the ideal of the volts-per-turn equation. Joints, holes and stepping make the local density higher than this average. The average is what the equation fixes. The local peak is a drawing check, not a second value of A.'
    ],
    svg: {
      label: 'Net area and a stated stacking factor',
      lines: [L('Net A = ' + N.area + ' m²'), L('Example k_s = 0.97', '#f5a623'), L('Gross = ' + N.gross + ' m²', '#9fb0c4')],
      caption: '0.97 is an assumed stacking factor for the example. It is not a required build factor.'
    },
    tradeoff: [
      'A higher stacking factor puts more steel in the same gross section, which helps the tank, and it demands flatter plates and a coating that still insulates the laminations. Chasing 0.97 on a stack that will build at a lower factor understates the gross limb and the tank opening. The honest trade-off is to print the assumed factor beside the gross area and to replace it when the steel order names a different one.'
    ],
    decision: [
      'Publish net area ' + N.area + ' m² at 1.65 T, then gross area ' + N.gross + ' m² at the stated factor 0.97. Mark 0.97 as assumed. Do not let a later mass calculation use the gross area as if it were all steel. Mass uses net area, the magnetic path length and the density of steel, and the path length is still a drawing dimension this page does not invent.'
    ],
    mistakes: [
      'Multiplying by 0.97 instead of dividing when going from net to gross.',
      'Quoting flux in teslas and area in square metres and then calling the product a voltage.',
      'Dropping the stacking factor into a specification as if IEC 60076 required 0.97.'
    ],
    checks: [
      'Net area matches 11 / (4.44 × 50 × 1.65).',
      'The stacking factor is labelled assumed.',
      'Gross = net / factor, not net × factor.',
      'Φ = B × A is in webers.'
    ],
    examples: [
      {
        title: 'net area and flux',
        paras: ['B = 1.65 T and A = ' + N.area + ' m² are the running choice.'],
        lines: [
          'A = 11 / (4.44 × 50 × 1.65) = ' + N.area + ' m².',
          'Φ = 1.65 × ' + N.area + ' = ' + N.flux + ' Wb.',
          '4.44 × 50 × 1.65 × ' + N.area + ' returns 11 V within the print of the course check ' + N.coreCheck + ' V.'
        ]
      },
      {
        title: 'gross area at an assumed factor',
        paras: ['The factor 0.97 is stated for this sheet only.'],
        lines: [
          'Gross = ' + N.area + ' / 0.97 = ' + N.gross + ' m².',
          'Steel area remains ' + N.area + ' m².',
          'Replace 0.97 when the steel order names another factor. Do not keep the gross area out of habit.'
        ]
      }
    ],
    formulas: [
      'A = E_t / (4.44 f B).',
      'Φ = B A, webers when B is in teslas and A is in square metres.',
      'Gross area = net area / stacking factor, and the factor is an input.'
    ],
    summary: [
      'The running net area is ' + N.area + ' m².',
      'Flux at that area is ' + N.flux + ' Wb.',
      '0.97 is assumed, so the gross area is provisional.'
    ],
    quiz: [
      { q: 'What is Φ at 1.65 T on the running area?', a: N.flux + ' Wb.' },
      { q: 'How is gross area obtained from net area?', a: 'Divide by the stacking factor. At the assumed 0.97, gross is ' + N.gross + ' m².' },
      { q: 'Why does the volts check print ' + N.coreCheck + ' V?', a: 'It is 4.44 × 50 × 1.65 × the printed area, and it returns the 11 V per turn within rounding.' },
      { q: 'May a mass calculation use the gross area as steel?', a: 'No. Mass uses the net steel area. Gross includes the non-steel fraction.' }
    ]
  },
  {
    n: 3, slug: 'review', short: 'Core review',
    description: 'Review the core sheet for a swapped net and gross area, a density treated as a standard limit, and a no-load loss that was never calculated from a curve.',
    learn: [
      'Catch a core sheet that designs at the saturation headline.',
      'Refuse a no-load loss that is not tied to a grade curve.',
      'Keep the running 1.65 T choice traceable to the area formula.'
    ],
    derivation: [
      'The only identity this chapter owns is A = E_t / (4.44 f B) and Φ = B A. Everything else on a core sheet is either an input (grade, stacking factor, path length) or a result from the grade curve (loss per kilogram, magnetizing volt-amperes). A reviewer who cannot point from the printed area back to E_t, f and B does not have a core calculation. A reviewer who sees a no-load loss with no curve and no mass has a guess.',
      'The running example states no-load loss as 1.4 kW later, as an input to the thermal and efficiency pages. That 1.4 kW is not the output of this core page. Saying so on the review keeps the chapters from pretending the steel curve was integrated.'
    ],
    svg: {
      label: 'What the core page does and does not fix',
      lines: [L('Fixes: A = ' + N.area + ' m²'), L('Input: stacking factor 0.97', '#f5a623'), L('Does not fix: no-load loss', '#9fb0c4')],
      caption: 'Area is calculated. Loss per kilogram is not on this page.'
    },
    tradeoff: [
      'Publishing a round no-load loss early makes the efficiency chapter easy to read. It also freezes a number the steel order can still change. The reviewer’s trade-off is to let efficiency use 1.4 kW only with the label “stated input”, and to send the core page back if someone has started to treat 1.4 kW as the result of 1.65 T.'
    ],
    decision: [
      'Sign the area ' + N.area + ' m² and the flux ' + N.flux + ' Wb. Do not sign a watt-per-kilogram figure. Ask for the grade name and the curve if a loss is required. If the stacking factor is still 0.97, keep the word “assumed” on the gross area ' + N.gross + ' m².'
    ],
    mistakes: [
      'Designing at 2 T because the datasheet mentions saturation there.',
      'Inverting the stacking factor.',
      'Deriving 1.4 kW from the area formula. The area formula has no watts in it.'
    ],
    checks: [
      'A recomputes from E_t, f and B.',
      'B is inside the course band or the deviation is explained.',
      'Gross and net are labelled.',
      'No watt figure is presented as a curve result unless the curve is cited as an input.'
    ],
    examples: [
      {
        title: 'the identity the reviewer recomputes',
        paras: ['Use the printed strings, not a fresh rounding.'],
        lines: [
          '11 / (4.44 × 50 × 1.65) = ' + N.area + ' m².',
          '1.65 × ' + N.area + ' = ' + N.flux + ' Wb.',
          'Gross at assumed 0.97 is ' + N.gross + ' m².'
        ]
      },
      {
        title: 'a loss figure that must stay labelled',
        paras: ['Later chapters use 1.4 kW no-load and 10.5 kW load as stated inputs for the same 1000 kVA unit.'],
        lines: [
          '1.4 kW is not an output of A = E_t / (4.44 f B).',
          'It may be used downstream only as a stated input.',
          'Changing B changes area. It does not, on this page, change the 1.4 kW.'
        ]
      }
    ],
    formulas: [
      'A = E_t / (4.44 f B) = ' + N.area + ' m² at the running point.',
      'Φ = B A = ' + N.flux + ' Wb.',
      'No-load loss is a curve and a mass, not this identity.'
    ],
    summary: [
      'The core page owns area and flux.',
      'Stacking factor 0.97 is assumed.',
      '1.4 kW is not a core-page result.'
    ],
    quiz: [
      { q: 'Which identity fixes the area?', a: 'A = E_t / (4.44 f B). At the running point that is ' + N.area + ' m².' },
      { q: 'Where does 1.4 kW come from?', a: 'It is a stated input used later. This page does not calculate it.' },
      { q: 'What is wrong with designing at the saturation headline?', a: 'Saturation near 2 T is where magnetizing current climbs. The working density is chosen below that, in this course at 1.55–1.70 T.' },
      { q: 'Gross area at 0.97 is what?', a: N.gross + ' m², and 0.97 is assumed.' }
    ]
  }
];

module.exports = specs.map(render);
