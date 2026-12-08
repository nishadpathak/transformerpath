'use strict';
(() => {
  const filters = document.getElementById('chart-filters');
  const market = document.getElementById('chart-market');
  const topic = document.getElementById('chart-topic');
  const status = document.getElementById('chart-results');
  const empty = document.getElementById('chart-empty');
  const groups = [...document.querySelectorAll('.chart-group')];
  const charts = [...document.querySelectorAll('figure[data-market]')];
  if (!filters || !market || !topic || !status || !empty || !charts.length) return;
  const targetOf = (link) => document.getElementById(link.hash.slice(1));
  function filter() {
    let count = 0;
    for (const chart of charts) {
      const matches = (!market.value || chart.dataset.market.split(' ').includes(market.value)) &&
        (!topic.value || chart.dataset.topic === topic.value);
      chart.hidden = !matches;
      if (matches) count++;
    }
    for (const group of groups) {
      group.hidden = !group.querySelector('figure:not([hidden])');
      for (const link of group.querySelectorAll('nav a[href^="#"]')) {
        const figure = targetOf(link)?.closest('figure');
        link.hidden = Boolean(figure?.hidden);
      }
    }
    empty.hidden = count > 0;
    status.textContent = `${count} of ${charts.length} charts shown. Comparisons show all their original markets.`;
  }
  function clear() {
    market.value = '';
    topic.value = '';
    filter();
  }
  market.addEventListener('change', filter);
  topic.addEventListener('change', filter);
  document.getElementById('chart-reset').addEventListener('click', clear);
  for (const link of document.querySelectorAll('.chart-intro nav a[href^="#"]')) {
    link.addEventListener('click', () => {
      if (targetOf(link)?.closest('[hidden]')) clear();
    });
  }
  filters.hidden = false;
  filter();
})();
