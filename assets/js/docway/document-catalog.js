/* Document discovery; existing app.js owns consultation links and form prefills. */
(() => {
  'use strict';

  document.querySelectorAll('[data-document-catalog]').forEach(root => {
    const controls = root.querySelector('[data-catalog-controls]');
    const status = root.querySelector('[data-document-status]');
    const empty = root.querySelector('[data-document-empty]');
    const more = root.querySelector('[data-document-more]');
    const discover = root.querySelector('[data-document-discover]');
    const filters = [...root.querySelectorAll('[data-document-filter]')];
    const cards = [...root.querySelectorAll('[data-document-card]')].map(node => ({
      node,
      group: node.dataset.documentGroup || '',
      initialDesktopOnly: node.hasAttribute('data-document-initial-desktop-only')
    }));
    if (!controls || !status || !empty || !more || !filters.length) return;
    // Counts are computed from the editable repeater, never hard-coded.
    filters.forEach(button => {
      const node=button.querySelector('.document-filter-count');
      if (node) node.textContent=String(cards.filter(c => c.group===button.dataset.documentFilter).length);
    });

    const collapsedLabel = more.textContent.trim() || 'Переглянути всі категорії';
    const configuredLimit = Number.parseInt(root.dataset.initialLimit, 10);
    const fallbackLimit = Number.isFinite(configuredLimit) ? Math.max(0, configuredLimit) : 0;
    const compactViewport = window.matchMedia('(max-width:1199px)');
    function readInitialLimit() {
      // A zero HTML limit marks the complete catalog, regardless of its grid columns.
      if (fallbackLimit === 0) return 0;
      const value = getComputedStyle(root).getPropertyValue('--document-initial-limit');
      const limit = Number.parseInt(value, 10);
      return Number.isFinite(limit) && limit > 0 ? limit : fallbackLimit;
    }
    let initialLimit = readInitialLimit();
    const categories = new Set(filters.map(button => button.dataset.documentFilter));
    let category = 'all';
    let expanded = false;

    function render() {
      const matching = cards.filter(card => category === 'all' || card.group === category);
      const limited = initialLimit > 0 && !expanded && category === 'all';
      const visible = limited
        ? matching.filter(card => !card.initialDesktopOnly || !compactViewport.matches).slice(0, initialLimit)
        : matching;
      const shown = new Set(visible.map(card => card.node));

      cards.forEach(card => { card.node.hidden = !shown.has(card.node); });
      filters.forEach(button => {
        const active = button.dataset.documentFilter === category;
        button.setAttribute('aria-pressed', String(active));
        button.classList.toggle('active', active);
      });
      empty.hidden = matching.length !== 0;
      if (discover) discover.hidden = category === 'all';
      more.hidden = !(initialLimit > 0 && category === 'all' && matching.length > initialLimit);
      more.setAttribute('aria-expanded', String(expanded));
      const moreLabel = expanded ? 'Згорнути всі категорії' : collapsedLabel;
      if (more.textContent !== moreLabel) more.textContent = moreLabel;

      let message;
      if (!matching.length) message = 'У цій категорії документів немає';
      else if (visible.length < matching.length) message = `Показано ${visible.length} із ${matching.length} категорій`;
      else if (category !== 'all') message = `У вибраній категорії: ${matching.length}`;
      else message = `Усі категорії: ${matching.length}`;
      if (status.textContent !== message) status.textContent = message;
    }

    filters.forEach(button => button.addEventListener('click', () => {
      const selected = button.dataset.documentFilter;
      category = categories.has(selected) && selected !== category ? selected : 'all';
      render();
    }));

    discover?.addEventListener('click', () => {
      const previouslyVisible = new Set(cards.filter(card => !card.node.hidden).map(card => card.node));
      category = 'all';
      expanded = initialLimit > 0;
      render();
      // The invitation disappears after activation; focus the newly revealed catalog.
      const firstNew = cards.find(card => !card.node.hidden && !previouslyVisible.has(card.node));
      const target = firstNew || cards.find(card => !card.node.hidden);
      target?.node.focus();
    });

    more.addEventListener('click', () => {
      if (expanded) {
        const previousButtonTop = more.getBoundingClientRect().top;
        expanded = false;
        render();
        more.focus({ preventScroll: true });
        // Preserve the button's viewport position while removing rows in this frame.
        // An instant adjustment avoids a long page scroll and respects reduced motion.
        const offset = more.getBoundingClientRect().top - previousButtonTop;
        if (offset) window.scrollBy({ top: offset, behavior: 'instant' });
        return;
      }
      const previouslyVisible = new Set(cards.filter(card => !card.node.hidden).map(card => card.node));
      expanded = true;
      render();
      const firstNew = cards.find(card => !card.node.hidden && !previouslyVisible.has(card.node));
      // Cards precede this button; move focus so newly revealed links are not skipped.
      if (firstNew) firstNew.node.focus();
    });

    if (fallbackLimit > 0) {
      const updateInitialLimit = () => {
        const nextLimit = readInitialLimit();
        if (nextLimit === initialLimit) return;
        const focusedCard = cards.find(card => card.node.contains(document.activeElement));
        initialLimit = nextLimit;
        render();
        // A smaller initial selection may hide a focused link; keep focus on a visible control.
        if (focusedCard?.node.hidden && !more.hidden) more.focus({ preventScroll: true });
      };
      ['(max-width:639px)', '(max-width:1199px)'].forEach(query => {
        window.matchMedia(query).addEventListener('change', updateInitialLimit);
      });
    }

    render();
    controls.hidden = false;
  });
})();
