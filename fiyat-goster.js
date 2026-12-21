(function () {
  const ops = Object.keys(window.CEYGO_PRICES.operators);
  const lower = (s) => s.toLocaleLowerCase('tr');
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function decorate(root) {
    root.querySelectorAll('.operator-badge').forEach((badge) => {
      const box = badge.parentElement;
      if (box.querySelector(':scope > .ceygo-price')) return;
      const op = ops.find((o) => lower(badge.textContent).includes(lower(o)));
      if (!op) return;
      badge.after(el('div', 'ceygo-price', window.ceygoPriceText(op)));
    });
  }
  ['station-list', 'drawer-content'].forEach((id) => {
    const target = document.getElementById(id);
    if (!target) return;
    decorate(target);
    const observer = new MutationObserver(() => {
      observer.disconnect();
      decorate(target);
      observer.observe(target, { childList: true, subtree: true });
    });
    observer.observe(target, { childList: true, subtree: true });
  });
  const list = document.getElementById('price-list');
  if (list) ops.forEach((op) => {
    const li = el('li');
    li.append(el('strong', '', op + ': '), window.ceygoPriceText(op));
    list.append(li);
  });
})();
