/* Directory search and navigation. All institution records are rendered in HTML. */
(() => {
  'use strict';

  const form = document.querySelector('.directory-controls');
  const grid = document.getElementById('directory-grid');
  if (!form || !grid) return;

  const queryInput = document.getElementById('directory-query');
  const regionSelect = document.getElementById('directory-region');
  const typeButtons = [...document.querySelectorAll('.directory-type')];
  const count = document.getElementById('directory-count');
  const empty = document.getElementById('directory-empty');
  const pagination = document.getElementById('directory-pagination');
  const clearButton = form.querySelector('.directory-search-clear');
  const resetButton = document.getElementById('directory-reset');
  const emptyResetButton = document.getElementById('directory-empty-reset');
  if (!queryInput || !regionSelect || !count || !empty || !pagination) return;

  const PAGE_SIZE = 6;
  const types = new Set(typeButtons.map(button => button.dataset.type));
  const regions = new Set([...regionSelect.options].map(option => option.value));
  const normalize = value => String(value || '').normalize('NFC')
    .toLocaleLowerCase('uk-UA').replace(/[’‘ʼ`´']/g, '')
    .replace(/\s+/g, ' ').trim();
  const cleanQuery = value => String(value || '').slice(0, 150).replace(/\s+/g, ' ').trim();
  const cards = [...grid.querySelectorAll('.institution-card')].map(element => ({
    element,
    type: element.dataset.institutionType,
    region: element.dataset.region,
    search: normalize(element.dataset.search),
  }));

  let state = { query: '', region: 'all', type: 'all', page: 1 };
  let inputTimer;

  function readLocation() {
    const parameters = new URLSearchParams(window.location.search);
    const requestedPage = Number(parameters.get('page') || 1);
    const requestedRegion = parameters.get('region') || 'all';
    const requestedType = parameters.get('type') || 'all';
    state = {
      query: cleanQuery(parameters.get('q')),
      region: regions.has(requestedRegion) ? requestedRegion : 'all',
      type: types.has(requestedType) ? requestedType : 'all',
      page: Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1,
    };
    queryInput.value = state.query;
    regionSelect.value = state.region;
  }

  function updateLocation() {
    const url = new URL(window.location.href);
    const values = { q: state.query, region: state.region, type: state.type, page: state.page };
    Object.entries(values).forEach(([key, value]) => {
      if (value === '' || value === 'all' || (key === 'page' && value === 1)) {
        url.searchParams.delete(key);
      } else {
        url.searchParams.set(key, String(value));
      }
    });
    const next = url.pathname + url.search + url.hash;
    if (next !== window.location.pathname + window.location.search + window.location.hash) {
      try { window.history.replaceState(window.history.state, '', next); } catch {}
    }
  }

  function pageButton(label, targetPage, options = {}) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.disabled = Boolean(options.disabled);
    button.setAttribute('aria-label', options.label || label);
    if (options.active) {
      button.classList.add('active');
      button.setAttribute('aria-current', 'page');
    }
    button.addEventListener('click', () => {
      state.page = targetPage;
      render();
      pagination.querySelector('[aria-current="page"]')?.focus({ preventScroll: true });
    });
    return button;
  }

  function render(updateURL = true) {
    const words = normalize(state.query).split(' ').filter(Boolean);
    const matchingRegionAndQuery = cards.filter(card =>
      (state.region === 'all' || card.region === state.region)
      && words.every(word => card.search.includes(word))
    );
    const matching = matchingRegionAndQuery.filter(card => state.type === 'all' || card.type === state.type);
    const totalPages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
    state.page = Math.min(Math.max(1, state.page), totalPages);
    const first = (state.page - 1) * PAGE_SIZE;
    const visibleCards = new Set(matching.slice(first, first + PAGE_SIZE));
    cards.forEach(card => { card.element.hidden = !visibleCards.has(card); });

    typeButtons.forEach(button => {
      const type = button.dataset.type;
      const active = type === state.type;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
      const badge = button.querySelector('span');
      if (badge) badge.textContent = String(type === 'all'
        ? matchingRegionAndQuery.length
        : matchingRegionAndQuery.filter(card => card.type === type).length);
    });

    const filtered = Boolean(state.query || state.region !== 'all' || state.type !== 'all');
    count.textContent = (filtered ? 'Знайдено установ: ' : 'Установ у довіднику: ') + matching.length
      + (matching.length > PAGE_SIZE ? `. Показано ${first + 1}–${Math.min(first + PAGE_SIZE, matching.length)}` : '');
    grid.hidden = matching.length === 0;
    empty.hidden = matching.length !== 0;
    if (clearButton) clearButton.hidden = queryInput.value.length === 0;
    if (resetButton) resetButton.hidden = !filtered && state.page === 1;

    pagination.replaceChildren();
    pagination.hidden = totalPages <= 1;
    if (totalPages > 1) {
      pagination.append(pageButton('Попередня', state.page - 1, {
        disabled: state.page === 1, label: 'Попередня сторінка довідника',
      }));
      const pages = [...new Set([1, totalPages, state.page - 1, state.page, state.page + 1])]
        .filter(page => page >= 1 && page <= totalPages).sort((a, b) => a - b);
      let previous = 0;
      pages.forEach(page => {
        if (previous && page - previous > 1) {
          const ellipsis = document.createElement('span');
          ellipsis.className = 'pagination-ellipsis';
          ellipsis.textContent = '…';
          ellipsis.setAttribute('aria-hidden', 'true');
          pagination.append(ellipsis);
        }
        pagination.append(pageButton(String(page), page, {
          active: page === state.page, label: `Сторінка ${page} довідника`,
        }));
        previous = page;
      });
      pagination.append(pageButton('Наступна', state.page + 1, {
        disabled: state.page === totalPages, label: 'Наступна сторінка довідника',
      }));
    }
    if (updateURL) updateLocation();
  }

  function applyControls() {
    window.clearTimeout(inputTimer);
    state.query = cleanQuery(queryInput.value);
    state.region = regions.has(regionSelect.value) ? regionSelect.value : 'all';
    state.page = 1;
    render();
  }

  function reset() {
    window.clearTimeout(inputTimer);
    state = { query: '', region: 'all', type: 'all', page: 1 };
    queryInput.value = '';
    regionSelect.value = 'all';
    render();
    queryInput.focus({ preventScroll: true });
  }

  queryInput.addEventListener('input', () => {
    window.clearTimeout(inputTimer);
    if (clearButton) clearButton.hidden = queryInput.value.length === 0;
    inputTimer = window.setTimeout(applyControls, 150);
  });
  queryInput.addEventListener('search', applyControls);
  form.addEventListener('submit', event => { event.preventDefault(); applyControls(); });
  regionSelect.addEventListener('change', applyControls);
  typeButtons.forEach(button => button.addEventListener('click', () => {
    state.type = button.dataset.type;
    applyControls();
  }));
  clearButton?.addEventListener('click', () => {
    queryInput.value = '';
    applyControls();
    queryInput.focus({ preventScroll: true });
  });
  resetButton?.addEventListener('click', reset);
  emptyResetButton?.addEventListener('click', reset);
  window.addEventListener('popstate', () => {
    window.clearTimeout(inputTimer);
    readLocation();
    render(false);
  });

  readLocation();
  render();
})();
