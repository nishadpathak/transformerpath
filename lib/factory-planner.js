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
function loadPlan(units, rows) {
  if (!units.some(n=>n>0) || !units.every(n=>Number.isSafeInteger(n)&&n>=0)) return null;
  if (!rows.length || rows.some(r=>r.length!==3 || !r.every(n=>Number.isFinite(n)&&n>=0) || !r[2] || units.some((n,i)=>n && !r[i]))) return null;
  const loads = rows.map(([a,b,h])=>{
    const required = units[0]*a + units[1]*b;
    return {required,available:h,ratio:required/h};
  });
  return loads.every(r=>Number.isFinite(r.ratio)&&r.ratio>0) ? loads : null;
}
function costPlan(rows) {
  if (rows.length!==2 || rows.some(r=>r.length!==4 || !r.every(n=>Number.isFinite(n)&&n>=0) || !r[0])) return null;
  const totals = rows.map(([equipment,installation,extras,annual])=>equipment+installation+extras+5*annual);
  return totals.every(Number.isFinite) ? totals : null;
}
function toolsMarkup(){
  const groups = (names,labels)=>names.map(name=>'<fieldset style="min-width:0;border:1px solid var(--border);border-radius:10px;padding:12px"><legend>'+name+'</legend>'+labels.map(label=>'<label style="display:block;margin:.5rem 0">'+label+'<input type="number" step="any" min="0" style="display:block;box-sizing:border-box;width:100%;padding:8px"></label>').join('')+'<div data-result></div></fieldset>').join('');
  const grid='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:12px';
  return `<details id="tp-bays" style="margin:16px 0"><summary><strong>Can the plant meet the monthly target?</strong></summary>
  <p>Enter average equipment-hours per unit for the mix above. For shared batches, divide cycle hours by units per batch. Enter net monthly hours across parallel stations after downtime. Use zero for an unused product line.</p>
  <div style="${grid}">${groups(['Assembly','Drying','Final testing'],['Hours / distribution unit','Hours / power unit','Available hours / month'])}</div>
  <p role="status"></p><p>This checks three stations only. Confirm batch compatibility, staffing, rework and unmodelled processes separately.</p></details>
  <details id="tp-offers" style="margin:16px 0"><summary><strong>Which offer costs less over five years?</strong></summary>
  <p>Use the same currency, production volume and scope. Include freight and civil works once. Enter 0 only for a confirmed zero or an included item. Compare technical acceptance criteria before price.</p>
  <div style="${grid}">${groups(['Offer A','Offer B'],['Equipment price','Installation and commissioning','Other one-time costs','Annual operating costs'])}</div>
  <p role="status"></p><p>Undiscounted comparison at constant annual cost. No financing, resale value or escalation. Offer figures stay out of the supplier brief.</p></details>`;
}
function mount(stages, totals, loadPlan, costPlan) {
  const form = document.getElementById('tp-plant');
  const inputs = Array.from(form.querySelectorAll('input')).slice(0,4);
  const select = form.querySelector('select');
  const button = form.querySelector('button');
  const output = form.querySelector('output');
  const format = n => n.toLocaleString('en-US',{maximumFractionDigits:6});
  const bays = form.querySelector('#tp-bays');
  const offers = form.querySelector('#tp-offers');
  const fields = box => Array.from(box.querySelectorAll('fieldset'));
  const values = box => fields(box).map(field=>Array.from(field.querySelectorAll('input'),el=>el.validity.valid?el.valueAsNumber:NaN));
  function analyse(t) {
    const loads = t && loadPlan([inputs[0].valueAsNumber,inputs[2].valueAsNumber],values(bays));
    const lines = [];
    fields(bays).forEach((field,i)=>{
      const result = field.querySelector('[data-result]');
      result.textContent = '';
      if (!loads) return;
      const r = loads[i];
      const meter = document.createElement('progress');
      meter.max = 100;
      meter.value = Math.min(100,100*r.ratio);
      meter.style.width = '100%';
      meter.setAttribute('aria-hidden','true');
      const line = field.querySelector('legend').textContent + ': ' + format(r.required) + ' / ' + format(r.available) + ' h (' + format(100*r.ratio) + '%)' + (r.ratio>1?' — short by '+format(r.required-r.available)+' h':'');
      lines.push(line);
      result.append(meter,document.createTextNode(line));
    });
    const peak = loads && Math.max(...loads.map(r=>r.ratio));
    bays.querySelector('[role=status]').textContent = !loads ? 'Complete all station inputs to check capacity.' :
      (peak>1?'Target exceeds available hours. ':'Target fits these three stations. ') + 'Highest load: ' + fields(bays).filter((f,i)=>loads[i].ratio===peak).map(f=>f.querySelector('legend').textContent).join(' and ')+'.';
    const costs = costPlan(values(offers));
    fields(offers).forEach((field,i)=>{field.querySelector('[data-result]').textContent = costs ? 'Five-year cost: '+format(costs[i]) : '';});
    offers.querySelector('[role=status]').textContent = !costs ? 'Complete both offers to compare costs.' : costs[0]===costs[1] ? 'Equal five-year cost.' : 'Offer '+(costs[0]<costs[1]?'A':'B')+' costs '+format(Math.abs(costs[0]-costs[1]))+' less over five years.';
    return lines;
  }
  function refresh() {
    const chosen = stages[select.selectedIndex];
    if (select.dataset.previous !== select.value) {
      form.querySelectorAll('details[data-stage]').forEach((el,i) => {el.open = i === select.selectedIndex;});
      select.dataset.previous = select.value;
    }
    const t = totals(inputs.map(el => el.validity.valid ? el.valueAsNumber : NaN));
    const stationLines = analyse(t);
    button.disabled = !t || !t.units;
    output.textContent = !t ? 'Enter whole unit counts and positive average ratings. Use two zeros for an unused line.' : !t.units ? 'Enter at least one production line.' :
      format(t.units)+' units/month · '+format(t.monthly)+' MVA/month · '+format(t.annual)+' MVA/year at 12 equal months';
    if (button.disabled) return '';
    return ['Transformer factory enquiry — oil-filled units',chosen[0],chosen[1],
      ...['Distribution','Power'].map((label,i) => label+': '+inputs[i*2].value+' units/month at '+inputs[i*2+1].value+' MVA average'),
      output.textContent,...stationLines,'Site and target start date: ____','Largest individual unit, voltage class and transport dimensions: ____',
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
  ${stages.map(s=>'<details data-stage style="margin:10px 0"><summary>'+s[0]+'</summary><p>'+s[1]+'</p></details>').join('')}
  <p>Example targets — replace both values with zero for an unused line. Enter 500 kVA as 0.5 MVA.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,215px),1fr));gap:12px">
  ${['Distribution','Power'].map((name,i)=>'<fieldset style="min-width:0;border:1px solid var(--border);border-radius:10px"><legend>'+name+'</legend>'+['Units per month','Average unit rating (MVA)'].map((label,j)=>'<label style="display:block;margin:6px 0">'+label+'<input style="display:block;width:100%;box-sizing:border-box;padding:8px" type="number" required min="0" step="'+(j?'0.000001':'1')+'" value="'+[[100,0.5],[2,25]][i][j]+'"></label>').join('')+'</fieldset>').join('')}
  </div>
  <output aria-live="polite" style="display:block;margin:16px 0;font-weight:bold;color:var(--accent)"></output>
  ${toolsMarkup()}
  <button type="button" class="btn btn-amber" data-track="factory_brief_download_click">Download enquiry brief (.txt)</button>
  <p>Planning targets only. The brief is generated in your browser and is not sent to suppliers.</p></form>
  <details><summary>How should I compare turnkey offers?</summary><p>Ask who owns the design files, who trains operators and who corrects a failed trial batch. Compare references for the same product mix, not just total floor area. Ask for demonstrated throughput, shift count and test capacity.</p><p>For design software, run one reference design with your stock sizes, machine limits and material prices. Compare material cost separately from the tender’s cost of losses.</p></details>
  <p><a href="/materials.html">Source materials</a> · <a href="/software.html">Compare software</a> · <a href="/laboratories.html">Find testing laboratories</a></p>
  </section><script>(${mount.toString()})(${JSON.stringify(stages)},${totals.toString()},${loadPlan.toString()},${costPlan.toString()});</script>`;
}
module.exports={render,totals,loadPlan,costPlan};
