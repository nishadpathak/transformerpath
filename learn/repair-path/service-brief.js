'use strict';

document.querySelectorAll('[data-service-brief]').forEach((panel) => {
  const inputs = Array.from(panel.querySelectorAll('[data-brief-field]'));
  const result = panel.querySelector('[data-brief-result]');
  const preview = panel.querySelector('[data-brief-preview]');
  const status = panel.querySelector('[data-brief-status]');
  const local = panel.querySelector('[data-brief-local]');
  const title = panel.querySelector('h2').textContent.trim();
  if (!inputs.length || !result || !preview || !status || !local) return;

  local.hidden = false;

  const invalidate = () => {
    const hadDraft = !result.hidden;
    result.hidden = true;
    preview.value = '';
    if (hadDraft) status.textContent = 'Details changed. Build a fresh draft to include them.';
  };

  inputs.forEach((field) => field.addEventListener('input', invalidate));

  panel.querySelector('[data-brief-generate]').addEventListener('click', () => {
    const items = inputs.map((field) => {
      const value = field.value.trim();
      return [field.dataset.briefField, value || 'Unknown / not supplied'];
    });
    if (!inputs.some((field) => field.value.trim())) {
      status.textContent = 'Add at least one detail to build your draft.';
      inputs[0].focus();
      return;
    }
    const missing = inputs.filter((field) => !field.value.trim()).length;
    preview.value = [
      title.toUpperCase(),
      'Draft for quote scoping only. Not an order, test instruction, acceptance or operating clearance.',
      '',
      ...items.map(([label, value]) => label + ': ' + value),
      '',
      'Please confirm which work you can quote, what is excluded, what evidence you need, and whether your timing and commercial terms are firm or provisional.',
      'Any records listed here are references only. Share documents separately through an approved channel.'
    ].join('\n');
    result.hidden = false;
    status.textContent = missing ? 'Draft built. ' + missing + ' item(s) are marked unknown or not supplied.' : 'Draft built. Review it before sharing.';
    preview.focus();
  });

  panel.querySelector('[data-brief-clear]').addEventListener('click', () => {
    inputs.forEach((field) => { field.value = ''; });
    invalidate();
    status.textContent = 'Form and draft cleared.';
    inputs[0].focus();
  });

  panel.querySelector('[data-brief-download]').addEventListener('click', () => {
    if (!preview.value || result.hidden) return;
    const blob = new Blob([preview.value], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = panel.dataset.serviceBrief + '-service-brief.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'Download requested. Nothing was sent.';
  });
});
