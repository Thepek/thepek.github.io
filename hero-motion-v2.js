(() => {
  const header = document.querySelector('body > header');
  const poster = header?.querySelector(':scope > img');
  if (!poster || !('IntersectionObserver' in window)) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dataSaver = navigator.connection?.saveData === true;
  const video = document.createElement('video');
  const variants = [['webm', 'video/webm; codecs="vp9"'], ['mp4', 'video/mp4; codecs="avc1.64001F"']]
    .filter(([, type]) => video.canPlayType(type));
  if (!variants.length) return;
  let variant = 0;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'guide-hero-toggle';
  video.className = 'guide-hero-video';
  video.preload = 'none';
  video.muted = video.defaultMuted = video.playsInline = video.loop = true;
  video.setAttribute('muted', '');
  video.setAttribute('role', 'img');
  header.classList.add('guide-hero');
  header.append(video, toggle);

  let inView = false, manualChoice = null, loaded = false, pending = false, failed = false;
  function label() {
    const en = document.documentElement.lang.startsWith('en');
    toggle.textContent = video.paused
      ? (en ? '▶ Play animation' : '▶ Odtwórz animację')
      : (en ? 'Ⅱ Pause animation' : 'Ⅱ Wstrzymaj animację');
    video.setAttribute('aria-label', en ? 'Oko na Maroko 2: three travellers overlooking Morocco' : poster.alt);
  }
  function shouldPlay() {
    return !document.hidden && inView && !document.body.classList.contains('guide-inner')
      && (manualChoice ?? (!reduced.matches && !dataSaver));
  }
  function update() {
    label();
    if (!shouldPlay()) {
      if (!video.paused || pending) video.pause();
      return;
    }
    if (pending || !video.paused || failed) return;
    if (!loaded) {
      // This query opts out of the existing service worker cache for video Range requests.
      video.src = './images/oko-na-maroko-intro-v1.' + variants[variant][0] + '?revision-check=video';
      loaded = true;
    }
    pending = true;
    video.play().catch(error => {
      if (error.name !== 'AbortError') failed = true;
    }).finally(() => { pending = false; label(); });
  }
  video.addEventListener('playing', () => {
    header.classList.add('is-playing-frame');
    label();
  });
  video.addEventListener('pause', label);
  video.addEventListener('error', () => {
    failed = true;
    header.classList.remove('is-playing-frame');
    label();
    if (variant + 1 < variants.length) {
      variant++;
      failed = loaded = false;
      pending = false;
      update();
    }
  });
  toggle.addEventListener('click', () => {
    manualChoice = video.paused;
    if (manualChoice) {
      inView = true;
      if (failed && video.error) {
        video.removeAttribute('src');
        video.load();
        loaded = false;
      }
      failed = false;
    }
    update();
  });
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); }).observe(header);
  new MutationObserver(update).observe(document.body, {attributes:true, attributeFilter:['class']});
  new MutationObserver(label).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  reduced.addEventListener('change', () => { manualChoice = null; update(); });
  document.addEventListener('visibilitychange', update);
  label();
})();
