(() => {
  const dialog = document.getElementById('opening');
  if (typeof dialog.showModal !== 'function') return;
  const skip = dialog.querySelector('.rewind-skip');
  const frames = dialog.querySelector('.rewind-stack');
  const invitation = dialog.querySelector('.opening-invitation');
  const open = dialog.querySelector('.open-book');
  let timer;

  function showEnvelope() {
    clearTimeout(timer);
    frames.hidden = skip.hidden = true;
    invitation.hidden = false;
    open.focus({preventScroll: true});
  }
  function enterBook() {
    dialog.close();
    document.documentElement.classList.remove('opening-visible');
    const story = document.querySelector('.story-sheet.is-reading .story-trigger');
    (story || document.querySelector('.monogram'))?.focus({preventScroll: true});
  }
  dialog.showModal();
  document.documentElement.classList.add('opening-visible');
  skip.addEventListener('click', showEnvelope);
  open.addEventListener('click', enterBook);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (invitation.hidden) showEnvelope();
    else enterBook();
  });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) showEnvelope();
  else timer = setTimeout(showEnvelope, 5000);
})();
