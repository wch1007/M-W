(() => {
  const dialog = document.getElementById('opening');
  if (typeof dialog.showModal !== 'function') return;
  const stack = dialog.querySelector('.rewind-stack');
  const frames = [...stack.children];
  const invitation = dialog.querySelector('.opening-invitation');
  const open = dialog.querySelector('.open-book');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let timer;
  let ready = false;
  let opening = false;

  function showEnvelope() {
    clearTimeout(timer);
    stack.hidden = true;
    invitation.hidden = false;
    open.focus({preventScroll: true});
  }
  function turnPhoto() {
    if (current === frames.length - 1) return showEnvelope();
    const outgoing = frames[current];
    outgoing.style.setProperty('--turn-time', Math.min(220, Number(frames[current + 1].dataset.hold) * 0.45) + 'ms');
    outgoing.classList.replace('is-current', 'is-leaving');
    current++;
    frames[current].classList.add('is-current');
    schedulePhoto();
  }
  function schedulePhoto() {
    clearTimeout(timer);
    if (ready && !document.hidden && !stack.hidden) timer = setTimeout(turnPhoto, Number(frames[current].dataset.hold));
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
