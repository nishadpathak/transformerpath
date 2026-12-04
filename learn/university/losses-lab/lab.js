'use strict';
const byId = id => document.getElementById(id);
const inputs = ['winding','eff-a','eff-b'].map(byId);
const feedback = byId('feedback');
function expected(apparentKva, powerFactor) {
  const fraction = apparentKva / 10;
  const winding = 240 * fraction ** 2;
  const output = apparentKva * 1000 * powerFactor;
  return {winding, efficiency:100 * output / (output + winding + 120)};
}
const a = expected(5,1), b = expected(5,.8);
const labels = ['winding loss','load A efficiency','load B efficiency'];
const answers = [a.winding,a.efficiency,b.efficiency];
byId('check').addEventListener('click', () => {
  if (inputs.some(i => !i.value || !i.validity.valid)) {
    feedback.textContent = 'Enter a valid number in all three boxes.';
    return;
  }
  const misses = labels.filter((_,i) => Math.abs(answers[i]-inputs[i].valueAsNumber) > [0.05,0.02,0.02][i]);
  feedback.textContent = misses.length ? 'Recheck ' + misses.join(', ') + '. Use the same load fraction for both cases and real output in the efficiency equation.' :
    'All three calculations match. Now explain why efficiency changes while the winding loss stays the same.';
});
inputs.forEach(i=>i.addEventListener('input',()=>{feedback.textContent='';}));
byId('reset').addEventListener('click',()=>{inputs.forEach(i=>{i.value='';});feedback.textContent='';inputs[0].focus();});
byId('answer-controls').hidden=false;
byId('print').hidden=false;
byId('print').addEventListener('click',()=>window.print());
