'use strict';
(() => {
  const $ = (query, root = document) => root.querySelector(query);
  const $$ = (query, root = document) => [...root.querySelectorAll(query)];
  let toastTimer;
  function toast(message) {
    const node = $('.toast');
    if (!node) return;
    node.textContent = message;
    node.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { node.hidden = true; }, 4000);
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
      else {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.cssText = 'position:fixed;left:-9999px;top:0;';
        document.body.appendChild(area);
        area.select();
        const copied = document.execCommand('copy');
        area.remove();
        if (!copied) throw new Error('Copy unavailable');
      }
      toast('Скопійовано. Можна вставити в повідомлення.');
    } catch {
      toast('Автоматичне копіювання недоступне. Виділіть і скопіюйте текст вручну.');
    }
  }

  const menuToggle = $('.menu-toggle');
  const mobileMenu = $('#mobile-menu');
  function closeMenu(returnFocus = false) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Відкрити меню');
    mobileMenu.hidden = true;
    $('use', menuToggle).setAttribute('href', '#i-menu');
    if (returnFocus) menuToggle.focus();
  }
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const opened = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!opened));
      menuToggle.setAttribute('aria-label', opened ? 'Відкрити меню' : 'Закрити меню');
      mobileMenu.hidden = opened;
      $('use', menuToggle).setAttribute('href', opened ? '#i-menu' : '#i-close');
    });
    $$('a', mobileMenu).forEach(link => link.addEventListener('click', () => closeMenu()));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !mobileMenu.hidden) closeMenu(true);
    });
    window.matchMedia('(min-width:1101px)').addEventListener('change', event => {
      if (event.matches) closeMenu();
    });
  }

  const filters = $$('[data-filter]');
  filters.forEach(button => button.addEventListener('click', () => {
    const selected = button.dataset.filter;
    filters.forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    $$('.service-card[data-group]').forEach(card => {
      card.hidden = selected !== 'all' && card.dataset.group !== selected;
    });
  }));

  const serviceSelect = $('#request-service');
  if (serviceSelect) {
    const selected = new URLSearchParams(window.location.search).get('service');
    if (selected && [...serviceSelect.options].some(option => option.value === selected)) {
      serviceSelect.value = selected;
      serviceSelect.dispatchEvent(new Event('input', { bubbles: true }));
      serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
    $$('[data-prefill]').forEach(link => link.addEventListener('click', () => {
      serviceSelect.value = [...serviceSelect.options].some(option => option.value === link.dataset.prefill) ? link.dataset.prefill : 'consultation';
      serviceSelect.dispatchEvent(new Event('input', { bubbles: true }));
      serviceSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }));
  }
  const requestForm = $('#request-form');
  const requestDialog = $('#request-dialog');
  if (requestForm && requestDialog) {
    const error = $('.form-error', requestForm);
    const name = $('#client-name');
    const phone = $('#client-phone');
    const message = $('#client-message');
    let preparedText = '';
    requestForm.addEventListener('submit', event => {
      event.preventDefault();
      $$('[aria-invalid]', requestForm).forEach(input => input.removeAttribute('aria-invalid'));
      error.hidden = true;
      const errors = [];
      if (name.value.trim().length < 2) errors.push([name, 'Будь ласка, вкажіть ваше ім’я (щонайменше 2 символи).']);
      const digits = phone.value.replace(/\D/g, '');
      if (!/^\+[\d\s().-]+$/.test(phone.value.trim()) || digits.length < 8 || digits.length > 15) errors.push([phone, 'Вкажіть номер з кодом країни, починаючи з + (від 8 до 15 цифр).']);
      if (!serviceSelect.value) {
        const combobox = $('#request-service-combobox');
        const target = combobox && !combobox.hidden ? combobox : serviceSelect;
        errors.push([target, 'Оберіть документ, послугу або допомогу з вибором.']);
      }
      if (errors.length) {
        errors.forEach(([field]) => field.setAttribute('aria-invalid', 'true'));
        error.textContent = errors[0][1];
        error.hidden = false;
        errors[0][0].focus();
        return;
      }
      preparedText = `Добрий день! Звертаюся до DocWay.\n\nМене звати: ${name.value.trim()}.\nТелефон: ${phone.value.trim()}.\nЦікавить: ${serviceSelect.selectedOptions[0].textContent}.`;
      if (message.value.trim()) preparedText += `\n\nМоя ситуація: ${message.value.trim()}`;
      preparedText += '\n\nПрошу проконсультувати щодо порядку дій, вартості та орієнтовних строків.';
      $('#request-preview').textContent = preparedText;
      const tel = (document.querySelector('[data-docway-home]')?.dataset.phone || '380999648178').replace(/\D/g, '');
      $('#whatsapp-send').href = `https://wa.me/${tel}?text=${encodeURIComponent(preparedText)}`;
      requestDialog.showModal();
      document.body.classList.add('modal-open');
    });
    $$('input,select,textarea', requestForm).forEach(input => input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      error.hidden = true;
    }));
    $('[data-close-dialog]', requestDialog).addEventListener('click', () => requestDialog.close());
    requestDialog.addEventListener('close', () => document.body.classList.remove('modal-open'));
    requestDialog.addEventListener('click', event => {
      if (event.target !== requestDialog) return;
      const rect = requestDialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) requestDialog.close();
    });
    $('#copy-request').addEventListener('click', () => copyText(preparedText));
    $('button[type=submit]', requestForm).disabled = false;
  }

  const bar = $('.mobile-bar');
  const contact = $('#contact');
  if (bar && contact && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      bar.hidden = entries.some(entry => entry.isIntersecting);
    }, { threshold: 0.1 });
    observer.observe(contact);
  }
  $$('[data-copy-link]').forEach(button => button.addEventListener('click', () => copyText(window.location.href.split('#')[0])));

  if (document.body.dataset.page === 'catalog') {
    const searchForm = $('.catalog-search');
    const searchInput = $('#catalog-query');
    const clearButton = $('.search-clear');
    const categoryButtons = $$('.catalog-category');
    const cards = $$('#catalog-grid .article-card');
    const empty = $('#catalog-empty');
    const results = $('#result-count');
    const pagination = $('#catalog-pagination');
    const pageSize = 6;
    const normalize = value => value.toLocaleLowerCase('uk-UA').normalize('NFKC').replace(/[’ʼ`]/g, "'").replace(/\s+/g, ' ').trim();
    const validCategories = new Set(categoryButtons.map(button => button.dataset.category));
    let category = 'all';
    let currentPage = 1;
    let debounce;
    function readLocation() {
      const params = new URLSearchParams(window.location.search);
      searchInput.value = (params.get('q') || '').slice(0, 150);
      category = validCategories.has(params.get('category')) ? params.get('category') : 'all';
      currentPage = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);
    }
    function updateUrl() {
      const params = new URLSearchParams();
      if (searchInput.value.trim()) params.set('q', searchInput.value.trim());
      if (category !== 'all') params.set('category', category);
      if (currentPage > 1) params.set('page', String(currentPage));
      const search = params.toString();
      try { history.replaceState({}, '', window.location.pathname + (search ? '?' + search : '')); } catch {}
    }
    function paginationButton(label, page, options = {}) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      if (options.active) { button.classList.add('active'); button.setAttribute('aria-current', 'page'); }
      if (options.disabled) button.disabled = true;
      if (options.label) button.setAttribute('aria-label', options.label);
      button.addEventListener('click', () => {
        currentPage = page;
        render();
        results.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        results.setAttribute('tabindex', '-1');
        results.focus({ preventScroll: true });
      });
      return button;
    }
    function render(sync = true) {
      const tokens = normalize(searchInput.value).split(' ').filter(Boolean);
      const filtered = cards.filter(card => (category === 'all' || card.dataset.category === category) && tokens.every(token => normalize(card.dataset.search).includes(token)));
      const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
      currentPage = Math.min(currentPage, totalPages);
      const shown = new Set(filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize));
      cards.forEach(card => { card.hidden = !shown.has(card); });
      categoryButtons.forEach(button => {
        const active = button.dataset.category === category;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      empty.hidden = filtered.length !== 0;
      clearButton.hidden = !searchInput.value;
      if (filtered.length) results.textContent = `Показано ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filtered.length)} із ${filtered.length} матеріалів`;
      else results.textContent = 'Знайдено матеріалів: 0';
      pagination.replaceChildren();
      if (totalPages > 1) {
        pagination.append(paginationButton('Попередня', currentPage - 1, {disabled: currentPage === 1}));
        const shownPages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1].filter(page => page >= 1 && page <= totalPages));
        let previous = 0;
        for (const page of [...shownPages].sort((a, b) => a - b)) {
          if (previous && page - previous > 1) {
            const ellipsis = document.createElement('span');
            ellipsis.textContent = '…';
            ellipsis.setAttribute('aria-hidden', 'true');
            pagination.append(ellipsis);
          }
          pagination.append(paginationButton(String(page), page, {active: page === currentPage, label: `Сторінка ${page}`}));
          previous = page;
        }
        pagination.append(paginationButton('Наступна', currentPage + 1, {disabled: currentPage === totalPages}));
      }
      if (sync) updateUrl();
    }
    searchInput.addEventListener('input', () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => { currentPage = 1; render(); }, 140);
    });
    searchForm.addEventListener('submit', event => {
      event.preventDefault();
      window.clearTimeout(debounce);
      currentPage = 1;
      render();
    });
    clearButton.addEventListener('click', () => { searchInput.value = ''; currentPage = 1; render(); searchInput.focus(); });
    categoryButtons.forEach(button => button.addEventListener('click', () => { category = button.dataset.category; currentPage = 1; render(); }));
    $('#reset-catalog').addEventListener('click', () => { searchInput.value = ''; category = 'all'; currentPage = 1; render(); searchInput.focus(); });
    window.addEventListener('popstate', () => { readLocation(); render(false); });
    readLocation();
    render(false);
  }
})();
