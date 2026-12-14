/* Enlarge supplied document illustrations; image links remain usable without JS. */
(() => {
  'use strict';
  const dialog = document.getElementById('document-example-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const image = document.getElementById('document-example-image');
  const title = document.getElementById('document-example-title');
  const closeButton = dialog.querySelector('[data-close-document]');
  if (!image || !title || !closeButton) return;
  let opener = null;

  document.querySelectorAll('[data-document-view]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      const documentTitle = link.dataset.documentTitle || 'Приклад документа';
      title.textContent = documentTitle;
      image.alt = `Приклад: ${documentTitle}`;
      image.src = link.href;
      dialog.showModal();
      document.body.classList.add('document-view-open');
      closeButton.focus({ preventScroll: true });
    });
  });

  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('document-view-open');
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  });
})();
