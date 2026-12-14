const navigation = document.querySelector('#nav');
const menu = document.querySelector('.menu');

function closeMenu() {
  navigation.removeAttribute('data-open');
  menu.setAttribute('aria-expanded', 'false');
}

menu.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeMenu();
});

menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(navigation.toggleAttribute('data-open')));
});

const navGroups = [...navigation.querySelectorAll('details')];
for (const group of navGroups) {
  group.addEventListener('toggle', () => {
    if (group.open) navGroups.filter(other => other !== group).forEach(other => { other.open = false; });
  });
}
document.addEventListener('click', event => {
  if (!event.target.closest('header')) {
    closeMenu();
    navGroups.forEach(group => { group.open = false; });
  }
});
navigation.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const openGroup = event.target.closest('details[open]');
  if (openGroup) {
    openGroup.open = false;
    openGroup.querySelector('summary').focus();
  } else if (navigation.hasAttribute('data-open')) {
    closeMenu();
    menu.focus();
  }
});

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const carousel = document.querySelector('[data-carousel]');

for (const form of document.querySelectorAll('[data-espav-mail]')) {
  form.hidden = false;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    const topic = fields.get('Objet');
    const subject = topic ? `${form.dataset.espavMail} – ${topic}` : form.dataset.espavMail;
    const body = Array.from(fields, ([name, value]) => `${name} : ${value}`).join('\r\n');
    window.location.href = `mailto:contact@espav.ma?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

if (carousel) {
  const slides = JSON.parse(carousel.dataset.carousel);
  const image = carousel.querySelector('img');
  const caption = carousel.querySelector('.slide-caption');
  const count = carousel.querySelector('.frame-count');
  const formatFrame = number => String(number).padStart(2, '0');
  let current = 0;
  let animation;

  carousel.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (!button) return;
    current = (current + Number(button.dataset.step) + slides.length) % slides.length;
    const slide = slides[current];
    image.src = '../assets/' + encodeURIComponent(slide.image);
    image.alt = slide.title;
    caption.querySelector('strong').textContent = slide.title;
    caption.querySelector('span').textContent = slide.detail;

    if (count) count.textContent = formatFrame(current + 1) + ' / ' + formatFrame(slides.length);
    if (!motionPreference.matches && image.animate) {
      animation?.cancel();
      animation = image.animate([{ opacity: .6, transform: 'scale(1.015)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 270, easing: 'ease-out' });
    }
  });
  motionPreference.addEventListener('change', event => {
    if (event.matches) animation?.cancel();
  });
}

const categoryPicker = document.querySelector('.category-picker');
if (categoryPicker) {
  categoryPicker.hidden = false;
  document.querySelector('.category-fallback').hidden = true;
  categoryPicker.addEventListener('submit', event => {
    event.preventDefault();
    const category = categoryPicker.querySelector('select').value;
    if (category) location.assign(new URL(category, document.baseURI));
  });
}

const viewer = document.querySelector('#viewer');
const view = viewer.querySelector('.viewer-content');
const viewerTitle = viewer.querySelector('#viewer-label');
const isPrisme = document.documentElement.dataset.theme === 'prisme';
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('close', () => {
  view.replaceChildren();
  delete viewer.dataset.kind;
});
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});

for (const thumbnail of document.querySelectorAll('.media-thumb img')) {
  const hideBrokenThumbnail = () => { thumbnail.hidden = true; };
  thumbnail.addEventListener('error', hideBrokenThumbnail, { once: true });
  if (thumbnail.complete && !thumbnail.naturalWidth) hideBrokenThumbnail();
}

for (const link of document.querySelectorAll('[data-video-link]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;
    const source = new URL(link.href);
    const id = source.searchParams.get('v') || source.pathname.split('/').pop();
    if (!/^[\w-]{11}$/.test(id)) return;
    event.preventDefault();

    const player = document.createElement('iframe');
    player.src = 'https://www.youtube-nocookie.com/embed/' + id + (isPrisme ? '?autoplay=1&playsinline=1&fs=1' : '?autoplay=1');
    player.title = 'Lecteur vidéo ESPAV';
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    const external = document.createElement('a');
    external.href = 'https://www.youtube.com/watch?v=' + id;
    external.textContent = 'Ouvrir sur YouTube';
    external.className = 'player-external';
    const stage = document.createElement('div');
    stage.className = 'player-stage';
    stage.append(player);
    const actions = document.createElement('div');
    actions.className = 'player-actions';
    actions.append(external);
    if (isPrisme && document.fullscreenEnabled && stage.requestFullscreen) {
      const fullscreen = document.createElement('button');
      fullscreen.type = 'button';
      fullscreen.className = 'player-fullscreen';
      fullscreen.textContent = 'Plein écran';
      fullscreen.setAttribute('aria-label', fullscreen.textContent);
      const exit = document.createElement('button');
      exit.type = 'button';
      exit.className = 'player-fullscreen player-fullscreen-exit';
      exit.textContent = 'Quitter le plein écran';
      exit.setAttribute('aria-label', exit.textContent);
      const help = document.createElement('p');
      help.className = 'player-help';
      help.setAttribute('role', 'status');
      fullscreen.addEventListener('click', async () => {
        help.textContent = '';
        try {
          await stage.requestFullscreen();
          exit.focus();
        } catch {
          help.textContent = 'Utilisez le bouton plein écran du lecteur vidéo.';
        }
      });
      exit.addEventListener('click', () => {
        document.exitFullscreen().then(() => fullscreen.focus()).catch(() => {});
      });
      stage.prepend(exit);
      actions.prepend(fullscreen);
      actions.append(help);
    }
    viewerTitle.textContent = link.querySelector('strong').textContent;
    viewerTitle.dir = 'auto';
    viewer.dataset.kind = 'video';
    view.replaceChildren(stage, actions);
    viewer.showModal();
  });
}

const photos = [...document.querySelectorAll('[data-photo]')];
if (photos.length) {
  let index = 0;
  const image = document.createElement('img');
  const controls = document.createElement('div');
  controls.className = 'controls viewer-controls';

  function showPhoto(step) {
    index = (index + step + photos.length) % photos.length;
    image.src = photos[index].querySelector('img').src;
    image.alt = 'Photo ' + (index + 1) + ' de la galerie ESPAV';
    viewerTitle.textContent = `Galerie · ${index + 1} / ${photos.length}`;
  }
  for (const [step, label, arrow] of [[-1, 'Photo précédente', '←'], [1, 'Photo suivante', '→']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.textContent = arrow;
    button.addEventListener('click', () => showPhoto(step));
    controls.append(button);
  }
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  for (const button of photos) {
    button.addEventListener('click', () => {
      index = Number(button.dataset.photo);
      viewer.dataset.kind = 'gallery';
      view.replaceChildren(image, controls);
      showPhoto(0);
      viewer.showModal();
    });
  }
}

const gsap = window.gsap;
const scrollTrigger = window.ScrollTrigger;

if (document.documentElement.dataset.theme === 'prisme') {
  const progress = document.querySelector('.reading-progress');
  let frame;

  function updateProgress() {
    frame = undefined;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.setProperty('--scroll-progress', scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0);
  }

  function scheduleProgress() {
    if (frame === undefined) frame = requestAnimationFrame(updateProgress);
  }

  addEventListener('scroll', scheduleProgress, { passive: true });
  addEventListener('resize', scheduleProgress);
  addEventListener('load', scheduleProgress);
  scheduleProgress();

  if ('IntersectionObserver' in window && Element.prototype.animate) {
    const reveals = new Set();
    const reveal = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        if (motionPreference.matches || target.matches(':hover, :focus-within')) continue;
        const animation = target.animate(
          [{ opacity: .58, translate: '0 17px' }, { opacity: 1, translate: '0 0' }],
          { duration: 450, easing: 'cubic-bezier(.22, 1, .36, 1)' }
        );
        reveals.add(animation);
        function stop() { animation.cancel(); }
        function cleanUp() {
          reveals.delete(animation);
          target.removeEventListener('focusin', stop);
        }
        target.addEventListener('focusin', stop);
        animation.onfinish = cleanUp;
        animation.oncancel = cleanUp;
      }
    }, { threshold: .12 });
    const targets = document.querySelectorAll('.section-head, .programs > article, .media-hub > a, .gallery > button, .gallery-preview > a, .events > article, .event-list > article, .formations_item, .newspaper, .form-card');
    for (const target of targets) {
      if (target.getBoundingClientRect().top >= window.innerHeight) reveal.observe(target);
    }
    motionPreference.addEventListener('change', event => {
      if (event.matches) reveals.forEach(animation => animation.cancel());
    });
  }
}

if (gsap && scrollTrigger && document.documentElement.dataset.theme !== 'prisme') {
  gsap.registerPlugin(scrollTrigger);
  const media = gsap.matchMedia();
  const targets = document.querySelectorAll(
    '.section-head, .programs > article, .feature-film .media-card, .gallery-preview img, .media-hub > a, .newspaper, .events > article, .formations_item, .gallery > button, .footer-callout'
  );

  media.add('(prefers-reduced-motion: no-preference)', () => {
    const progress = document.querySelector('.reading-progress');
    gsap.fromTo(progress, { scaleX: 0 }, {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: true }
    });

    for (const [index, element] of targets.entries()) {
      if (element.getBoundingClientRect().top < window.innerHeight) continue;
      scrollTrigger.create({
        trigger: element,
        start: 'top 96%',
        once: true,
        onEnter: () => {
          if (element.contains(document.activeElement) || element.matches(':hover')) return;
          const animation = gsap.fromTo(element, {
            opacity: .58, y: 14
          }, {
            opacity: 1, y: 0, scale: 1, duration: .45, delay: (index % 3) * .045,
            ease: 'power2.out', clearProps: 'opacity,transform', onComplete: cleanUp
          });
          function cancel() {
            animation.progress(1);
            cleanUp();
          }
          function cleanUp() {
            element.removeEventListener('focusin', cancel);
            element.removeEventListener('pointerenter', cancel);
          }
          element.addEventListener('focusin', cancel);
          element.addEventListener('pointerenter', cancel);
        }
      });
    }
  });

}

const disciplines = document.querySelector('.discipline-strip');
if (disciplines && 'IntersectionObserver' in window) {
  const items = [...disciplines.querySelectorAll('li')];
  const controls = disciplines.querySelector('.discipline-controls');
  const pause = controls.querySelector('.discipline-pause');
  let current = 0;
  let playing = !motionPreference.matches;
  let visible = false;
  let timer;

  function schedule() {
    clearTimeout(timer);
    if (playing && visible && !document.hidden && !disciplines.matches(':hover') &&
        !disciplines.contains(document.activeElement)) {
      timer = setTimeout(advance, 4500);
    }
  }

  function advance() {
    items[current].hidden = true;
    current = (current + 1) % items.length;
    items[current].hidden = false;
    schedule();
  }

  function setPlayback(value) {
    playing = value;
    pause.textContent = playing ? 'Ⅱ' : '▶';
    pause.setAttribute('aria-label', playing ? 'Mettre le défilement en pause' : 'Lancer le défilement');
    schedule();
  }

  disciplines.dataset.enhanced = '';
  items.slice(1).forEach(item => { item.hidden = true; });
  controls.hidden = false;
  setPlayback(playing);
  pause.addEventListener('click', () => setPlayback(!playing));
  controls.querySelector('.discipline-next').addEventListener('click', advance);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }, { threshold: .35 });
  observer.observe(disciplines);
  document.addEventListener('visibilitychange', schedule);
  disciplines.addEventListener('pointerenter', schedule);
  disciplines.addEventListener('pointerleave', schedule);
  disciplines.addEventListener('focusin', schedule);
  disciplines.addEventListener('focusout', () => requestAnimationFrame(schedule));
  motionPreference.addEventListener('change', event => {
    if (event.matches) setPlayback(false);
  });
}
