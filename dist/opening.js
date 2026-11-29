(() => {
  const dialog = document.getElementById('opening');
  if (typeof dialog.showModal !== 'function') return;
  const stack = dialog.querySelector('.rewind-stack');
  const frames = [...stack.children];
  const skip = dialog.querySelector('.rewind-skip');
  const invitation = dialog.querySelector('.opening-invitation');
  const open = dialog.querySelector('.open-book');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let timer;
  let ready = false;
  let opening = false;

  function showEnvelope() {
    clearTimeout(timer);
    stack.hidden = skip.hidden = true;
    invitation.hidden = false;
    dialog.querySelector('.post-sign').hidden = false;
    open.focus({preventScroll: true});
  }
  function turnPhoto() {
    if (current === frames.length - 1) return showEnvelope();
    frames[current].className = 'rewind-frame is-leaving';
    current++;
    frames[current].classList.add('is-current');
    schedulePhoto();
  }
  function schedulePhoto() {
    clearTimeout(timer);
    if (ready && !document.hidden && !stack.hidden) timer = setTimeout(turnPhoto, 1000);
  }
  function enterBook() {
    if (opening) return;
    opening = true;
    dialog.classList.add('is-opening');
    setTimeout(() => {
      dialog.close();
      document.documentElement.classList.remove('opening-visible');
      if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
      document.querySelector('.monogram')?.focus({preventScroll: true});
      window.scrollTo({top: 0, left: 0, behavior: 'instant'});
      document.removeEventListener('visibilitychange', schedulePhoto);
    }, reduce.matches ? 0 : 780);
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
  if (reduce.matches) return showEnvelope();
  document.addEventListener('visibilitychange', schedulePhoto);
  const photos = Array.from(stack.querySelectorAll('img'));
  Promise.race([
    Promise.allSettled(photos.map(photo => photo.decode())),
    new Promise(resolve => setTimeout(resolve, 1800))
  ]).then(() => {
    ready = true;
    schedulePhoto();
  });
})();
