/* Select-only document picker. The native select remains the form's value. */
(() => {
  'use strict';

  const root = document.getElementById('document-picker');
  const select = document.getElementById('request-service');
  const button = document.getElementById('request-service-combobox');
  const popup = document.getElementById('request-service-popup');
  const list = document.getElementById('request-service-list');
  const label = document.getElementById('request-service-label');
  const valueLabel = document.getElementById('request-service-value');
  if (!root || !select || !button || !popup || !list || !label || !valueLabel) return;

  const nativeOptions = new Map([...select.options].map(option => [option.value, option]));
  const options = [...list.querySelectorAll('.document-option[role="option"]')]
    .filter(option => option.id && nativeOptions.has(option.dataset.value)
      && !nativeOptions.get(option.dataset.value).disabled
      && option.getAttribute('aria-disabled') !== 'true');
  if (!options.length) return;

  const iconUse = button.querySelector('.document-selected-icon use');
  const nativeWrapper = select.closest('.select-wrap');
  const placeholder = valueLabel.textContent.trim()
    || nativeOptions.get('')?.textContent.trim()
    || 'Оберіть документ або послугу';
  const normalize = value => String(value || '').normalize('NFC')
    .toLocaleLowerCase('uk-UA').replace(/[’‘ʼ`´']/g, '').trim();
  const names = options.map(option => normalize(nativeOptions.get(option.dataset.value).textContent));
  let opened = false;
  let activeIndex = -1;
  let typeBuffer = '';
  let typeTimer;
  let positionFrame;

  function selectedIndex() {
    return options.findIndex(option => option.dataset.value === select.value);
  }

  function clearTypeBuffer() {
    window.clearTimeout(typeTimer);
    typeBuffer = '';
  }

  function syncSelection() {
    const selected = nativeOptions.get(select.value);
    const hasValue = Boolean(select.value && selected);
    valueLabel.textContent = hasValue ? selected.textContent.trim() : placeholder;
    const selectedNode = options.find(option => option.dataset.value === select.value);
    const icon = selected?.dataset.icon || selectedNode?.dataset.icon || 'certificate';
    if (iconUse) iconUse.setAttribute('href', '#i-' + (/^[a-z][a-z0-9-]*$/.test(icon) ? icon : 'certificate'));
    root.classList.toggle('has-value', hasValue);
    button.classList.toggle('is-placeholder', !hasValue);
    options.forEach(option => {
      const chosen = hasValue && option.dataset.value === select.value;
      option.setAttribute('aria-selected', String(chosen));
      option.classList.toggle('is-selected', chosen);
    });
    button.disabled = select.disabled;
    if (hasValue) button.removeAttribute('aria-invalid');
  }

  function keepActiveVisible() {
    if (!opened || activeIndex < 0) return;
    const optionRect = options[activeIndex].getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    const top = listRect.top + list.clientTop;
    const bottom = top + list.clientHeight;
    if (optionRect.top < top) list.scrollTop -= top - optionRect.top;
    else if (optionRect.bottom > bottom) list.scrollTop += optionRect.bottom - bottom;
  }

  function positionPopup() {
    if (!opened) return;
    const rect = button.getBoundingClientRect();
    const viewport = window.visualViewport;
    let topLimit = (viewport?.offsetTop || 0) + 10;
    let bottomLimit = (viewport?.offsetTop || 0) + (viewport?.height || window.innerHeight) - 10;
    const header = document.querySelector('.site-header');
    if (header) {
      const headerRect = header.getBoundingClientRect();
      if (headerRect.height && headerRect.top <= topLimit) topLimit = Math.max(topLimit, headerRect.bottom + 8);
    }
    const mobileBar = document.querySelector('.mobile-bar');
    if (mobileBar && !mobileBar.hidden) {
      const barRect = mobileBar.getBoundingClientRect();
      if (barRect.height && barRect.bottom >= bottomLimit) bottomLimit = Math.min(bottomLimit, barRect.top - 8);
    }
    const below = Math.max(0, bottomLimit - rect.bottom - 8);
    const above = Math.max(0, rect.top - topLimit - 8);
    const opensUp = below < 280 && above > below;
    const available = opensUp ? above : below;
    const maxHeight = Math.max(96, Math.min(380, available));
    root.classList.toggle('opens-up', opensUp);
    root.style.setProperty('--document-popup-height', `${Math.floor(maxHeight)}px`);
    popup.style.maxHeight = `${Math.floor(maxHeight)}px`;
    // Keep the list itself scrollable so keyboard navigation never scrolls the page.
    const pixels = value => Number.parseFloat(value) || 0;
    const popupStyle = getComputedStyle(popup);
    const listStyle = getComputedStyle(list);
    const siblings = [...popup.children].filter(child => child !== list);
    const siblingHeight = siblings.reduce((height, child) => {
      const style = getComputedStyle(child);
      return height + child.getBoundingClientRect().height + pixels(style.marginTop) + pixels(style.marginBottom);
    }, 0);
    const chrome = siblingHeight + pixels(popupStyle.paddingTop) + pixels(popupStyle.paddingBottom)
      + pixels(popupStyle.borderTopWidth) + pixels(popupStyle.borderBottomWidth)
      + pixels(listStyle.marginTop) + pixels(listStyle.marginBottom)
      + pixels(popupStyle.rowGap) * siblings.length;
    list.style.maxHeight = `${Math.max(32, Math.floor(maxHeight - chrome))}px`;
  }

  function setActive(index) {
    activeIndex = Math.min(options.length - 1, Math.max(0, index));
    options.forEach((option, optionIndex) => option.classList.toggle('is-active', optionIndex === activeIndex));
    if (opened) button.setAttribute('aria-activedescendant', options[activeIndex].id);
    keepActiveVisible();
  }

  function openPicker(index = selectedIndex()) {
    if (select.disabled) return;
    opened = true;
    root.classList.add('is-open');
    popup.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    positionPopup();
    setActive(index < 0 ? 0 : index);
  }

  function closePicker(returnFocus = false) {
    opened = false;
    popup.hidden = true;
    root.classList.remove('is-open', 'opens-up');
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-activedescendant');
    options.forEach(option => option.classList.remove('is-active'));
    activeIndex = -1;
    clearTypeBuffer();
    if (returnFocus) button.focus({ preventScroll: true });
  }

  function choose(index, returnFocus = true) {
    const option = options[index];
    if (!option) { closePicker(returnFocus); return; }
    select.value = option.dataset.value;
    syncSelection();
    closePicker(returnFocus);
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function typeAhead(character) {
    const wasOpened = opened;
    if (!opened) openPicker();
    window.clearTimeout(typeTimer);
    typeBuffer += normalize(character);
    const characters = [...typeBuffer];
    const repeated = characters.length > 1 && characters.every(letter => letter === characters[0]);
    const query = repeated ? characters[0] : typeBuffer;
    const start = !wasOpened || (query.length > 1 && !repeated) ? 0 : (activeIndex + 1) % options.length;
    for (let offset = 0; offset < options.length; offset += 1) {
      const index = (start + offset) % options.length;
      if (names[index].startsWith(query)) { setActive(index); break; }
    }
    typeTimer = window.setTimeout(() => { typeBuffer = ''; }, 700);
  }

  button.addEventListener('click', () => {
    if (opened) closePicker();
    else { clearTypeBuffer(); openPicker(); }
  });
  button.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || select.disabled || event.isComposing) return;
    const key = event.key;
    if (event.altKey) {
      if (key === 'ArrowDown') { event.preventDefault(); if (!opened) openPicker(); }
      else if (key === 'ArrowUp' && opened) { event.preventDefault(); choose(activeIndex); }
      return;
    }
    if (key === 'Tab') {
      if (opened) choose(activeIndex, false);
      return;
    }
    if (key === 'Escape') {
      if (opened) { event.preventDefault(); event.stopPropagation(); closePicker(true); }
      return;
    }
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (opened) choose(activeIndex);
      else { clearTypeBuffer(); openPicker(); }
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'].includes(key)) {
      event.preventDefault();
      clearTypeBuffer();
      const wasOpened = opened;
      if (!opened) openPicker();
      if (key === 'Home') setActive(0);
      else if (key === 'End') setActive(options.length - 1);
      else if (key === 'ArrowDown' && wasOpened) setActive(activeIndex + 1);
      else if (key === 'ArrowUp') setActive(wasOpened ? activeIndex - 1 : 0);
      else if (key === 'PageDown') setActive(activeIndex + 10);
      else if (key === 'PageUp') setActive(activeIndex - 10);
      return;
    }
    if (key.length === 1 && !event.altKey) {
      event.preventDefault();
      typeAhead(key);
    }
  });
  button.addEventListener('keyup', event => {
    if (event.key === ' ') event.preventDefault();
  });

  // Mouse interaction keeps focus on the combobox; touch keeps native scrolling.
  popup.addEventListener('mousedown', event => {
    if (event.target.closest('.document-option')) event.preventDefault();
  });
  list.addEventListener('click', event => {
    const option = event.target.closest('.document-option[role="option"]');
    const index = options.indexOf(option);
    if (index >= 0) choose(index);
  });
  document.addEventListener('pointerdown', event => {
    if (opened && !root.contains(event.target)) closePicker();
  });
  document.addEventListener('focusin', event => {
    if (opened && !root.contains(event.target)) closePicker();
  });

  function onNativeChange() {
    syncSelection();
    if (opened) setActive(Math.max(0, selectedIndex()));
  }
  select.addEventListener('input', onNativeChange);
  select.addEventListener('change', onNativeChange);
  select.addEventListener('invalid', event => {
    event.preventDefault();
    button.setAttribute('aria-invalid', 'true');
    button.focus({ preventScroll: true });
  });
  select.form?.addEventListener('reset', () => {
    queueMicrotask(() => { closePicker(); syncSelection(); button.removeAttribute('aria-invalid'); });
  });

  function schedulePosition(event) {
    if (!opened) return;
    if (event?.target instanceof Node && popup.contains(event.target)) return;
    if (positionFrame) return;
    positionFrame = window.requestAnimationFrame(() => {
      positionFrame = undefined;
      positionPopup();
    });
  }
  window.addEventListener('resize', schedulePosition, { passive: true });
  document.addEventListener('scroll', schedulePosition, { passive: true, capture: true });
  window.visualViewport?.addEventListener('resize', schedulePosition, { passive: true });
  window.visualViewport?.addEventListener('scroll', schedulePosition, { passive: true });

  syncSelection();
  button.hidden = false;
  select.hidden = true;
  if (nativeWrapper && root.contains(nativeWrapper)) nativeWrapper.hidden = true;
  label.htmlFor = button.id;
  root.classList.add('is-enhanced');
})();
