/* Reader controls use only the canonical URL, never a local file path or tracking parameters. */
(() => {
  'use strict';
  const meter = document.querySelector('body > progress.sd-progress');
  const article = document.querySelector('main > article');
  if (meter && article) {
    const update = () => {
      const {top, height, bottom} = article.getBoundingClientRect();
      const distance = height - window.innerHeight;
      const fraction = distance > 0 ? -top / distance : Number(bottom <= window.innerHeight);
      meter.value = Math.max(0, Math.min(100, fraction * 100));
    };
    meter.hidden = false;
    update();
    window.addEventListener('scroll', update, {passive: true});
    window.addEventListener('resize', update);
    window.addEventListener('load', update);
    if (window.ResizeObserver) new ResizeObserver(update).observe(article);
  }

  const panel = document.querySelector('main > .sd-share');
  const url = document.querySelector('link[rel="canonical"]')?.href;
  if (!panel || !url || !/^https?:\/\//i.test(url)) return;
  const uk = document.documentElement.lang.startsWith('uk');
  const status = panel.querySelector('[role="status"]');
  const input = panel.querySelector('input');
  const send = panel.querySelector('.sd-send');
  const title = document.querySelector('h1').textContent;
  const fallback = () => {
    input.value = url;
    input.hidden = false;
    input.focus();
    input.select();
    status.textContent = uk ? 'Скопіюйте виділене посилання.' : 'Скопируйте выделенную ссылку.';
  };
  if (typeof navigator.share === 'function') {
    send.hidden = false;
    send.onclick = async () => {
      try {
        await navigator.share({title, url});
      } catch (error) {
        if (error.name !== 'AbortError') fallback();
      }
    };
  }
  panel.querySelector('.sd-copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      input.hidden = true;
      status.textContent = uk ? 'Посилання скопійовано.' : 'Ссылка скопирована.';
    } catch {
      fallback();
    }
  };
  panel.querySelector('.sd-mail').onclick = () => {
    location.href = 'mailto:?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(url);
  };
  panel.hidden = false;
})();
