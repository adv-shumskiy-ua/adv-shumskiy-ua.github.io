'use strict';
(() => {
  const header = document.querySelector('.site-header');
  const toggle = header.querySelector('.menu-toggle');
  const nav = document.getElementById('main-nav');
  let compact;
  const topLinks = [...nav.querySelectorAll('.nav-list > li > a')];
  const groups = [...nav.querySelectorAll('.nav-group > a')];
  const expanded = link => link.getAttribute('aria-expanded') === 'true';
  const panel = link => document.getElementById(link.getAttribute('aria-controls'));

  function setOpen(link, open) {
    link.setAttribute('aria-expanded', String(open));
    if (link === toggle) {
      toggle.setAttribute('aria-label', open ? 'Закрити меню' : 'Відкрити меню');
      document.body.classList.toggle('nav-open', open);
      if (open) nav.scrollTop = 0;
    }
    if (!open) {
      for (const child of panel(link).querySelectorAll('[aria-expanded="true"]')) {
        child.setAttribute('aria-expanded', 'false');
      }
    }
  }

  function show(link) {
    for (const other of link.parentElement.parentElement.querySelectorAll(':scope > li > [aria-expanded="true"]')) {
      if (other !== link) setOpen(other, false);
    }
    setOpen(link, true);
    if (compact) link.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    else panel(link).scrollTop = 0;
  }

  // The CSS container switches layout for either a narrow header or larger text.
  function updateLayout() {
    const collapsed = toggle.offsetWidth > 0;
    if (compact === collapsed) return;
    compact = collapsed;
    setOpen(toggle, false);
    for (const link of nav.querySelectorAll('a[aria-controls]')) {
      if (compact || topLinks.includes(link)) {
        link.setAttribute('role', 'button');
        link.setAttribute('aria-expanded', 'false');
      } else {
        link.removeAttribute('role');
        link.removeAttribute('aria-expanded');
      }
    }
  }
  updateLayout();
  header.classList.add('nav-ready');
  new ResizeObserver(updateLayout).observe(toggle);
  toggle.addEventListener('click', () => setOpen(toggle, !expanded(toggle)));

  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    if (link.getAttribute('href') === '#') event.preventDefault();
    if (link.hasAttribute('aria-expanded')) {
      if (expanded(link)) setOpen(link, false);
      else show(link);
    } else if (groups.includes(link)) {
      panel(link).querySelector('a').focus();
    } else {
      const trigger = link.closest('.nav-panel')?.previousElementSibling;
      if (compact) toggle.focus();
      else if (trigger) trigger.focus();
      setOpen(toggle, false);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const open = [...nav.querySelectorAll('[aria-expanded="true"]')].pop();
      const target = open || (expanded(toggle) && toggle);
      if (target) {
        setOpen(target, false);
        target.focus();
      }
      return;
    }
    const link = event.target;
    if (!nav.contains(link) || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === ' ' && link.hasAttribute('aria-expanded')) {
      event.preventDefault();
      link.click();
    }
    if (!compact && topLinks.includes(link)) {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (step) {
        event.preventDefault();
        const i = (topLinks.indexOf(link) + step + topLinks.length) % topLinks.length;
        topLinks[i].focus();
      } else if (event.key === 'ArrowDown' && link.hasAttribute('aria-expanded')) {
        event.preventDefault();
        show(link);
        panel(link).querySelector('a').focus();
      }
    }
  });
  for (const type of ['pointerdown', 'focusin']) {
    document.addEventListener(type, event => {
      if (toggle.contains(event.target)) return;
      if (!nav.contains(event.target)) {
        if (expanded(toggle) || nav.querySelector('[aria-expanded="true"]')) setOpen(toggle, false);
      } else if (type === 'focusin' && !compact) {
        for (const link of topLinks) {
          if (expanded(link) && !link.parentElement.contains(event.target)) setOpen(link, false);
        }
      }
    });
  }
})();
;
/* The two aircraft follow the paths already drawn in the illustration. */
(() => {
  'use strict';
  const trigger = document.querySelector('.hero-art-trigger');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const order = ['drats-extract', 'court-decision', 'birth-certificate', 'criminal-record-extract'];
  const papers = order.map(key => trigger.querySelector('[data-document="' + key + '"]'));
  const planes = [
    { id: 'hero-flight-route', duration: 40000, phase: .5 },
    { id: 'hero-flight-route-secondary', duration: -48000, phase: .505 }
  ].map((config, index) => {
    const route = document.getElementById(config.id);
    const plane = trigger.querySelectorAll('.hero-plane-motion')[index];
    return { ...config, route, plane, length: route.getTotalLength(), initial: plane.getAttribute('transform') };
  });

  function fly({ route, plane, length, duration, phase }, time) {
    const offset = ((phase + time / duration) % 1 + 1) % 1 * length;
    const point = route.getPointAtLength(offset);
    const ahead = route.getPointAtLength((offset + Math.sign(duration) + length) % length);
    const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
    plane.setAttribute('transform', 'translate(' + point.x + ' ' + point.y + ') rotate(' + angle + ')');
  }

  let visible = false;
  let elapsed = 0;
  let previous, frame, hovered;
  const pulses = new Map();

  function updatePapers() {
    for (const paper of papers) {
      const start = pulses.get(paper);
      if (start !== undefined && elapsed >= start + 700) pulses.delete(paper);
      paper.classList.toggle('is-paper-raised', paper === hovered || (pulses.has(paper) && elapsed >= start));
    }
  }

  // On smaller devices reduce SVG repaint work; both flight paths remain animated.
  const minFrameDuration = matchMedia('(max-width: 700px)').matches ? 1000 / 30 : 1000 / 45;
  function tick(now) {
    if (now - previous >= minFrameDuration) {
      elapsed += Math.max(0, now - previous);
      previous = now;
      for (const plane of planes) fly(plane, elapsed);
      if (pulses.size) updatePapers();
    }
    frame = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    const state = reduced.matches ? 'reduced' : document.hidden ? 'hidden' : visible ? 'running' : 'offscreen';
    trigger.dataset.motionState = state;
    trigger.disabled = reduced.matches;
    if (state === 'running') {
      if (frame == null) {
        previous = performance.now();
        frame = requestAnimationFrame(tick);
      }
    } else {
      cancelAnimationFrame(frame);
      frame = null;
      hovered = null;
      pulses.clear();
      updatePapers();
      if (reduced.matches) {
        elapsed = 0;
        for (const { plane, initial } of planes) plane.setAttribute('transform', initial);
      }
    }
  }

  // Track actual pointer movement so a rising edge cannot trigger a hover loop.
  function hover(paper) {
    if (paper === hovered) return;
    hovered = paper;
    updatePapers();
  }
  trigger.addEventListener('pointermove', event => {
    if (frame != null && event.pointerType !== 'touch') hover(event.target.closest('[data-document]'));
  });
  trigger.addEventListener('pointerleave', () => hover(null));
  trigger.addEventListener('pointercancel', () => hover(null));
  trigger.addEventListener('click', event => {
    if (frame == null) return;
    const paper = event.detail && event.target.closest('[data-document]');
    if (paper) pulses.set(paper, elapsed);
    else papers.forEach((item, i) => pulses.set(item, elapsed + i * 110));
    updatePapers();
  });

  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    syncPlayback();
  }).observe(trigger);
  document.addEventListener('visibilitychange', syncPlayback);
  reduced.addEventListener('change', syncPlayback);
  syncPlayback();
})();
;
'use strict';
(() => {
  const controls = document.querySelector('.document-filters');
  const filters = controls.querySelectorAll('[data-document-filter]');
  const cards = [...document.querySelectorAll('[data-document-card]')];
  const status = document.querySelector('#document-result-count');
  const discover = document.querySelector('.document-discover');
  const more = document.querySelector('.document-more');
  const openLabel = more.textContent;
  const desktop = matchMedia('(min-width: 1200px)');
  const tablet = matchMedia('(min-width: 640px)');
  let category = '';
  let expanded = false;

  function render() {
    const limit = desktop.matches ? 8 : tablet.matches ? 6 : 1;
    let visible = 0;
    for (const card of cards) {
      const desktopOnly = card.hasAttribute('data-document-initial-desktop-only') && !desktop.matches;
      const show = category ? card.dataset.documentGroup === category
        : expanded || (!desktopOnly && visible < limit);
      card.hidden = !show;
      if (show) visible++;
    }
    for (const filter of filters) {
      filter.setAttribute('aria-pressed', String(filter.dataset.documentFilter === category));
    }
    discover.hidden = !category;
    more.hidden = Boolean(category) || (!expanded && cards.length === visible);
    more.setAttribute('aria-expanded', String(expanded));
    more.textContent = expanded ? 'Згорнути всі категорії' : openLabel;
    status.textContent = 'Показано документів: ' + visible + ' із ' + cards.length;
  }

  for (const filter of filters) {
    filter.addEventListener('click', () => {
      const group = filter.dataset.documentFilter;
      category = category === group ? '' : group;
      render();
    });
  }

  // Both controls reveal links before the current keyboard position.
  function showAll() {
    const firstNew = cards.find(card => card.hidden);
    category = '';
    expanded = true;
    render();
    (firstNew || cards[0]).focus();
  }

  discover.addEventListener('click', showAll);
  more.addEventListener('click', () => {
    if (!expanded) return showAll();
    const top = more.getBoundingClientRect().top;
    expanded = false;
    render();
    // Keep the control in place when rows above it disappear.
    window.scrollBy({ top: more.getBoundingClientRect().top - top, behavior: 'instant' });
  });

  function onResize() {
    const focused = document.activeElement;
    render();
    if (cards.includes(focused) && focused.hidden) more.focus();
  }
  desktop.addEventListener('change', onResize);
  tablet.addEventListener('change', onResize);
  render();
  controls.hidden = false;
})();
;
'use strict';
(() => {
  const dialog = document.querySelector('#document-example-dialog');
  if (!dialog.showModal) return;
  const action = dialog.querySelector('a');
  for (const tile of document.querySelectorAll('.certificate-tile')) {
    tile.setAttribute('aria-haspopup', 'dialog');
    tile.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const sample = tile.querySelector('img').cloneNode();
      sample.loading = 'eager';
      dialog.querySelector('h3').textContent = sample.alt;
      dialog.querySelector('.document-example-media').replaceChildren(sample);
      action.dataset.prefill = tile.dataset.service;
      dialog.showModal();
      document.body.classList.add('modal-open');
    });
  }
  action.addEventListener('click', () => dialog.close());
})();
;
/* The native select is the single source of labels, icons and submitted values. */
(() => {
  'use strict';

  const root = document.getElementById('document-picker');
  const select = document.getElementById('request-service');
  const button = document.getElementById('request-service-combobox');
  const value = document.getElementById('request-service-value');
  const list = document.getElementById('request-service-list');
  const template = document.getElementById('document-option-template');
  const header = document.querySelector('.site-header');
  const bar = document.querySelector('.mobile-bar');
  const choices = Array.from(select.options).slice(1);
  if (!choices.length) return;

  function setIcon(node, option) {
    node.querySelector('use').setAttribute('href', '#i-' + (option.dataset.icon || 'certificate'));
  }
  const items = choices.map(option => {
    const item = template.content.firstElementChild.cloneNode(true);
    item.id = 'document-option-' + option.value;
    item.dataset.value = option.value;
    item.querySelector('span').textContent = option.textContent;
    setIcon(item, option);
    list.append(item);
    return item;
  });

  function sync() {
    const selected = select.selectedOptions[0] || select.options[0];
    value.textContent = selected.textContent;
    button.classList.toggle('is-placeholder', !selected.value);
    setIcon(button, selected);
    items.forEach(item => item.setAttribute('aria-selected', String(item.dataset.value === selected.value)));
  }

  let active = -1;
  let query = '';
  let timer;

  function highlight(index) {
    items[active]?.classList.remove('is-active');
    active = Math.max(0, Math.min(index, items.length - 1));
    const item = items[active];
    item.classList.add('is-active');
    button.setAttribute('aria-activedescendant', item.id);
    // Scroll the list only, so navigating by keyboard never moves the form.
    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }

  function positionList() {
    if (list.hidden) return;
    const rect = button.getBoundingClientRect();
    const viewport = window.visualViewport;
    const top = viewport?.offsetTop || 0;
    const bottom = top + (viewport?.height || window.innerHeight);
    const above = rect.top - Math.max(top, header?.getBoundingClientRect().bottom || 0) - 16;
    const footer = bar?.getBoundingClientRect();
    const below = Math.min(bottom, footer?.height ? footer.top : bottom) - rect.bottom - 16;
    const upwards = below < 280 && above > below;
    list.classList.toggle('opens-up', upwards);
    list.style.maxHeight = Math.max(88, Math.min(380, upwards ? above : below)) + 'px';
  }

  function open() {
    list.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    positionList();
    highlight(select.selectedIndex - 1);
  }

  function close() {
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-activedescendant');
    clearTimeout(timer);
    query = '';
  }

  function choose(index) {
    select.value = items[index].dataset.value;
    close();
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  const normalize = text => text.toLocaleLowerCase('uk-UA').replace(/[’‘ʼ`´']/g, '');
  const names = choices.map(option => normalize(option.textContent));
  function typeAhead(letter) {
    const wasClosed = list.hidden;
    if (wasClosed) open();
    clearTimeout(timer);
    query += normalize(letter);
    if (query.length > 1 && [...query].every(char => char === query[0])) query = query[0];
    const start = wasClosed || query.length > 1 ? 0 : active + 1;
    for (let offset = 0; offset < names.length; offset++) {
      const index = (start + offset) % names.length;
      if (names[index].startsWith(query)) {
        highlight(index);
        break;
      }
    }
    timer = setTimeout(() => { query = ''; }, 700);
  }

  button.addEventListener('click', () => list.hidden ? open() : close());
  button.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.isComposing) return;
    const key = event.key;
    if (key === 'Tab') {
      if (!list.hidden) choose(active);
      return;
    }
    if (key === 'Escape' && !list.hidden) {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (key === 'Enter' || key === ' ' || (key === 'ArrowUp' && event.altKey && !list.hidden)) {
      event.preventDefault();
      if (list.hidden) open();
      else choose(active);
      return;
    }
    const moves = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 };
    if (key in moves || key === 'Home' || key === 'End') {
      event.preventDefault();
      query = '';
      const wasClosed = list.hidden;
      if (wasClosed) open();
      if (key === 'Home') highlight(0);
      else if (key === 'End') highlight(items.length - 1);
      else if (!wasClosed && !event.altKey) highlight(active + moves[key]);
    } else if (!event.altKey && key.length === 1) {
      event.preventDefault();
      typeAhead(key);
    }
  });

  // Keep keyboard focus on the combobox without interfering with touch scrolling.
  list.addEventListener('mousedown', event => {
    if (event.target.closest('.document-option')) event.preventDefault();
  });
  list.addEventListener('click', event => {
    const index = items.indexOf(event.target.closest('.document-option'));
    if (index < 0) return;
    choose(index);
    button.focus({ preventScroll: true });
  });
  for (const type of ['pointerdown', 'focusin']) {
    document.addEventListener(type, event => {
      if (!list.hidden && !root.contains(event.target)) close();
    });
  }
  for (const type of ['resize', 'scroll']) {
    window.addEventListener(type, positionList, { passive: true });
    window.visualViewport?.addEventListener(type, positionList, { passive: true });
  }
  select.addEventListener('change', sync);
  window.addEventListener('pageshow', sync);
  sync();
  select.hidden = true;
  button.hidden = false;
  document.getElementById('request-service-label').htmlFor = button.id;
})();
;
(() => {
  'use strict';

  const form = document.getElementById('request-form');
  const service = document.getElementById('request-service');
  const picker = document.getElementById('request-service-combobox');
  const name = document.getElementById('client-name');
  const phone = document.getElementById('client-phone');
  const message = document.getElementById('client-message');
  const dialog = document.getElementById('request-dialog');
  const preview = document.getElementById('request-preview');
  const send = document.getElementById('whatsapp-send');
  const whatsapp = send.href;
  const status = dialog.querySelector('.toast');

  function prefill(value) {
    if (!value || !Array.from(service.options).some(option => option.value === value)) return;
    service.value = value;
    service.dispatchEvent(new Event('input', { bubbles: true }));
    service.dispatchEvent(new Event('change', { bubbles: true }));
  }
  prefill(new URLSearchParams(location.search).get('service'));
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-prefill]');
    if (link) prefill(link.dataset.prefill);
  });

  // Keep errors next to their fields, including when the controls stack on mobile.
  function showError(field, reason) {
    const target = field === service && !picker.hidden ? picker : field;
    const error = document.getElementById(field.id + '-error');
    error.hidden = !reason;
    error.textContent = reason;
    if (reason) {
      target.setAttribute('aria-invalid', 'true');
      target.setAttribute('aria-describedby', error.id);
    } else {
      target.removeAttribute('aria-invalid');
      target.removeAttribute('aria-describedby');
    }
  }
  for (const field of [name, phone, service]) {
    field.addEventListener('input', () => showError(field, ''));
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const digits = phone.value.trim().replace(/[\s().-]/g, '');
    showError(name, name.value.trim().length < 2 ? 'Вкажіть ім’я з двох або більше символів.' : '');
    showError(phone, /^\+[1-9]\d{7,14}$/.test(digits) ? '' : 'Вкажіть +, код країни та номер, разом від 8 до 15 цифр.');
    showError(service, service.value ? '' : 'Оберіть документ, послугу або допомогу з вибором.');
    const invalid = form.querySelector('[aria-invalid="true"]');
    if (invalid) {
      invalid.focus();
      return;
    }

    const lines = [
      'Добрий день! Звертаюся до DocWay.', '',
      'Мене звати: ' + name.value.trim() + '.',
      'Телефон: ' + phone.value.trim() + '.',
      'Цікавить: ' + service.selectedOptions[0].textContent + '.'
    ];
    if (message.value.trim()) lines.push('', 'Моя ситуація: ' + message.value.trim());
    lines.push('', 'Прошу проконсультувати щодо порядку дій, вартості та орієнтовних строків.');
    preview.textContent = lines.join('\n');
    const destination = new URL(whatsapp);
    destination.searchParams.set('text', preview.textContent);
    send.href = destination.href;
    dialog.showModal();
    document.body.classList.add('modal-open');
    dialog.scrollTop = preview.scrollTop = 0;
  });
  form.querySelector('[type="submit"]').disabled = false;

  // Both the document samples and the message preview use native dialogs.
  for (const modal of document.querySelectorAll('dialog')) {
    modal.querySelector('[data-close-dialog]').addEventListener('click', () => modal.close());
    modal.addEventListener('click', event => {
      if (event.target !== modal) return;
      const rect = modal.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) modal.close();
    });
    modal.addEventListener('close', () => document.body.classList.remove('modal-open'));
  }
  dialog.addEventListener('close', () => {
    status.textContent = preview.textContent = '';
    send.href = whatsapp;
  });

  document.getElementById('copy-request').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(preview.textContent);
      if (dialog.open) status.textContent = 'Текст звернення скопійовано.';
    } catch {
      if (!dialog.open) return;
      preview.focus();
      window.getSelection().selectAllChildren(preview);
      status.textContent = 'Текст виділено. Виберіть «Копіювати» або натисніть Ctrl+C чи ⌘C.';
    }
  });

  // The fixed actions are needed only between the hero buttons and the form.
  const bar = document.querySelector('.mobile-bar');
  const header = document.querySelector('.site-header');
  const actions = document.querySelector('.hero-actions');
  const contact = document.getElementById('contact');
  function updateBar() {
    const hidden = actions.getBoundingClientRect().bottom > header.getBoundingClientRect().bottom
      || contact.getBoundingClientRect().top <= window.innerHeight;
    if (bar.hidden !== hidden) bar.hidden = hidden;
  }
  window.addEventListener('scroll', updateBar, { passive: true });
  window.addEventListener('resize', updateBar);
  window.addEventListener('pageshow', updateBar);
  // Expanding a category or FAQ can move the form even without a scroll.
  if ('ResizeObserver' in window) new ResizeObserver(updateBar).observe(document.querySelector('main'));
  updateBar();
})();
