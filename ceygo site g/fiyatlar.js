window.CEYGO_PRICES = {
  updated: '21.12.2026',
  operators: {
    'ZES':            { ac: '10,99', dc: '12,99 – 16,49' },
    'Trugo':          { ac: '9,95',  dc: '12,00 – 14,98' },
    'Eşarj':          { ac: '9,90',  dc: '9,90 – 14,90' },
    'Astor':          { ac: '8,99',  dc: '10,90' },
    'Voltrun':        { ac: '10,90', dc: '13,90' },
    'Beefull':        { ac: '9,90',  dc: '13,99' },
    'Tesla':          { ac: null,    dc: '13,00 (Tesla dışı araç)' },
    'Sharz.net':      { ac: null,    dc: null },
    'Oncharge':       { ac: null,    dc: null },
    'Shell Recharge': { ac: null,    dc: null }
  }
};
window.ceygoPriceText = function (operator) {
  const p = window.CEYGO_PRICES.operators[operator];
  const parts = [];
  if (p && p.ac) parts.push('AC ' + p.ac + ' TL/kWh');
  if (p && p.dc) parts.push('DC ' + p.dc + ' TL/kWh');
  return parts.length
    ? parts.join(' · ') + ' (' + window.CEYGO_PRICES.updated + ')'
    : 'Fiyat için operatör uygulamasına bakın';
};
