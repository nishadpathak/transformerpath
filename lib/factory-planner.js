'use strict';
const stages = [
  ['Assembly only','Buy finished cores, coils and tanks. Plan incoming inspection, active-part assembly, drying, oil filling and final tests. Confirm who owns dimensional fit and interface drawings.'],
  ['Assembly and winding','Buy finished cores and tanks. Add conductor handling, winding machines, insulation preparation and coil checks to the assembly scope. Confirm conductor dimensions, winding mass and tooling.'],
  ['Integrated production','Add core processing and tank fabrication to winding and assembly. Specify steel widths, stacking patterns, welding, leak tests and surface treatment. Identify any processes still subcontracted.']
];
function totals(values) {
  if (values.length !== 4 || !values.every(v => Number.isFinite(v) && v >= 0)) return null;
  const [a,b,c,d] = values;
  if (![a,c].every(Number.isSafeInteger) || (a===0)!==(b===0) || (c===0)!==(d===0) || !Number.isSafeInteger(a+c) || !Number.isFinite((a*b+c*d)*12)) return null;
  return {units:a+c, monthly:a*b+c*d, annual:(a*b+c*d)*12};
}
function mount(stages, totals) {
  const form = document.getElementById('tp-plant');
  const inputs = Array.from(form.querySelectorAll('input'));
  const select = form.querySelector('select');
  const button = form.querySelector('button');
  const output = form.querySelector('output');
  const format = n => n.toLocaleString('en-US',{maximumFractionDigits:6});
  function refresh() {
    const chosen = stages[select.selectedIndex];
    if (select.dataset.previous !== select.value) {
      form.querySelectorAll('details').forEach((el,i) => {el.open = i === select.selectedIndex;});
      select.dataset.previous = select.value;
    }
    const t = totals(inputs.map(el => el.validity.valid ? el.valueAsNumber : NaN));
    button.disabled = !t || !t.units;
    output.textContent = !t ? 'Enter whole unit counts and positive average ratings. Use two zeros for an unused line.' : !t.units ? 'Enter at least one production line.' :
      format(t.units)+' units/month · '+format(t.monthly)+' MVA/month · '+format(t.annual)+' MVA/year at 12 equal months';
    if (button.disabled) return '';
    return ['Transformer factory enquiry — oil-filled units',chosen[0],chosen[1],
      ...['Distribution','Power'].map((label,i) => label+': '+inputs[i*2].value+' units/month at '+inputs[i*2+1].value+' MVA average'),
      output.textContent,'Site and target start date: ____','Largest individual unit, voltage class and transport dimensions: ____',
      'Confirm shifts, drying cycles, test-bay hours, utilities, bottlenecks and exclusions.',
      'Itemise equipment, civil works, design rights, training, commissioning, spares and ramp-up support. Name the responsible party for each.',
      'Provide a comparable operating reference and acceptance criteria for a trial batch.'].join('\n');
  }
  form.addEventListener('input',refresh);
  form.addEventListener('submit',e=>e.preventDefault());
  button.addEventListener('click',()=>{
    const brief = refresh();
    if (!brief) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([brief],{type:'text/plain;charset=utf-8'}));
    link.download = 'transformer-factory-brief.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
  refresh();
  form.hidden = false;
}
function render(){
  return `<section id="factory-planner" style="background:var(--card);padding:clamp(14px,3vw,26px);margin:20px 0;border:1px solid var(--border);border-radius:14px">
  <h2 style="margin-top:0">How do I plan a transformer factory?</h2>
  <p>For oil-filled transformers, start with the monthly product mix and decide which parts to buy. Size machines for the largest workpiece and check throughput against drying and testing time. Annual MVA output is not an individual transformer rating.</p>
  <form id="tp-plant" hidden>
  <label>Production scope <select style="max-width:100%;padding:8px">${stages.map(s=>'<option>'+s[0]+'</option>').join('')}</select></label>
  ${stages.map(s=>'<details style="margin:10px 0"><summary>'+s[0]+'</summary><p>'+s[1]+'</p></details>').join('')}
  <p>Example targets — replace both values with zero for an unused line. Enter 500 kVA as 0.5 MVA.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:12px">
  ${['Distribution','Power'].map((name,i)=>'<fieldset style="min-width:0;border:1px solid var(--border);border-radius:10px"><legend>'+name+'</legend>'+['Units per month','Average unit rating (MVA)'].map((label,j)=>'<label style="display:block;margin:6px 0">'+label+'<input style="display:block;width:100%;box-sizing:border-box;padding:8px" type="number" required min="0" step="'+(j?'0.000001':'1')+'" value="'+[[100,0.5],[2,25]][i][j]+'"></label>').join('')+'</fieldset>').join('')}
  </div>
  <output aria-live="polite" style="display:block;margin:16px 0;font-weight:bold;color:var(--accent)"></output>
  <button type="button" class="btn btn-amber" data-track="factory_brief_download_click">Download enquiry brief (.txt)</button>
  <p>Planning targets only. The brief is generated in your browser and is not sent to suppliers.</p></form>
  <details><summary>How should I compare turnkey offers?</summary><p>Ask who owns the design files, who trains operators and who corrects a failed trial batch. Compare references for the same product mix, not just total floor area. Ask for demonstrated throughput, shift count and test capacity.</p><p>For design software, run one reference design with your stock sizes, machine limits and material prices. Compare material cost separately from the tender’s cost of losses.</p></details>
  <p><a href="/materials.html">Source materials</a> · <a href="/software.html">Compare software</a> · <a href="/laboratories.html">Find testing laboratories</a></p>
  </section><script>(${mount.toString()})(${JSON.stringify(stages)},${totals.toString()});</script>`;
}
module.exports={render,totals};
