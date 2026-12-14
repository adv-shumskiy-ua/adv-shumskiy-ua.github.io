'use strict';
/* Progressive enhancement only: content, links and navigation are server-rendered. */
(() => {
  const doc = document;
  const root = doc.documentElement;
  const menu = doc.querySelector('#cf-nav-details');
  if (menu) {
    doc.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        const summary = menu.querySelector('summary');
        if (summary) summary.focus();
      }
    });
    doc.addEventListener('click', event => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
  }

  const themeToggle = doc.querySelector('[data-cf-theme-toggle]');
  if (themeToggle) {
    const systemTheme = () =>
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    try {
      const choice = localStorage.getItem('customflex-theme');
      if (choice === 'light' || choice === 'dark') root.dataset.theme = choice;
    } catch (_) { /* Local storage is optional. */ }
    const sync = () => {
      const dark = root.dataset.theme === 'dark' ||
        (root.dataset.theme === 'system' && systemTheme() === 'dark');
      themeToggle.setAttribute('aria-pressed', String(dark));
      themeToggle.textContent = dark ? '☀' : '☾';
    };
    sync();
    themeToggle.addEventListener('click', () => {
      const dark = root.dataset.theme === 'dark' ||
        (root.dataset.theme === 'system' && systemTheme() === 'dark');
      root.dataset.theme = dark ? 'light' : 'dark';
      try {localStorage.setItem('customflex-theme', root.dataset.theme);} catch (_) {}
      sync();
    });
  }

  doc.querySelectorAll('[data-cf-toc]').forEach(toc => {
    const parent = toc.closest('[data-cf-article-body]');
    if (!parent) return;
    const headings = [...parent.querySelectorAll('h2,h3')].filter(el => !el.closest('.cf-faq,.cf-sources,.cf-toc'));
    if (headings.length < 2) return;
    const used = new Set([...doc.querySelectorAll('[id]')].map(el => el.id));
    const list = toc.querySelector('[data-cf-toc-list]');
    if (!list) return;
    let section = null;
    headings.forEach(heading => {
      if (!heading.id) {
        let stem = (heading.textContent || '').normalize('NFKD').trim().toLowerCase()
          .replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
        if (!stem) stem = 'section';
        let value = stem, i = 2;
        while (used.has(value)) value = stem + '-' + i++;
        heading.id = value;
        used.add(value);
      }
      if (heading.tagName === 'H2') {
        const li = doc.createElement('li');
        const anchor = doc.createElement('a');
        anchor.href = '#' + encodeURIComponent(heading.id);
        anchor.textContent = heading.textContent || heading.id;
        li.append(anchor);
        list.append(li);
        section = li;
      } else {
        const li = doc.createElement('li');
        const anchor = doc.createElement('a');
        anchor.href = '#' + encodeURIComponent(heading.id);
        anchor.textContent = heading.textContent || heading.id;
        li.append(anchor);
        if (section) {
          let nested = section.querySelector(':scope > ol');
          if (!nested) {nested = doc.createElement('ol'); section.append(nested);}
          nested.append(li);
        } else list.append(li);
      }
    });
    toc.hidden = false;
    toc.open = false;
  });

  const directoryInput = doc.querySelector('[data-cf-directory-input]');
  if (directoryInput) {
    const cards = [...doc.querySelectorAll('[data-cf-directory-card]')];
    const tally = doc.querySelector('[data-cf-directory-count]');
    const filter = () => {
      const term = directoryInput.value.trim().toLocaleLowerCase('uk');
      let shown = 0;
      for (const card of cards) {
        const matches = !term || (card.textContent || '').toLocaleLowerCase('uk').includes(term);
        card.hidden = !matches;
        if (matches) shown++;
      }
      if (tally) tally.textContent = 'Знайдено установ: ' + shown;
    };
    directoryInput.addEventListener('input', filter);
    filter();
  }

  doc.querySelectorAll('[data-cf-contact]').forEach(form => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const fields = new FormData(form);
      const phone = String(form.dataset.phone || '').replace(/\D/g, '');
      if (!phone) return;
      const name = String(fields.get('visitor') || '').trim();
      const visitorPhone = String(fields.get('phone') || '').trim();
      const service = String(fields.get('service') || '').trim();
      const details = String(fields.get('details') || '').trim();
      const message = [
        'Звернення із сайту DocWay',
        'Ім’я: ' + name,
        'Телефон: ' + visitorPhone,
        'Послуга: ' + service,
        ...(details ? ['Деталі: ' + details] : [])
      ].join('\n');
      const link = 'https://wa.me/' + phone + '?text=' + encodeURIComponent(message);
      const note = form.querySelector('[data-cf-form-result]');
      if (note) {
        note.textContent = 'Повідомлення сформовано. Підтвердьте його надсилання у WhatsApp.';
        const anchor = doc.createElement('a');
        anchor.href = link;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.textContent = 'Відкрити повідомлення у WhatsApp';
        note.append(' ', anchor);
      }
      window.open(link, '_blank', 'noopener,noreferrer');
    });
  });

  doc.querySelectorAll('[data-cf-copy-url]').forEach(button => {
    button.addEventListener('click', async () => {
      const address = button.dataset.cfCopyUrl;
      if (!address || !navigator.clipboard) return;
      try {
        await navigator.clipboard.writeText(address);
        const initial = button.textContent;
        button.textContent = 'Посилання скопійовано';
        button.setAttribute('aria-live', 'polite');
        button.addEventListener('blur', () => { button.textContent = initial; }, {once: true});
      } catch (_) { button.textContent = 'Не вдалося скопіювати'; }
    });
  });
})();
