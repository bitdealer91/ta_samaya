const heroScene = document.querySelector('.hero-scene');
const header = document.querySelector('.site-header');
const heroVideo = document.querySelector('#hero-video');
const finalVideo = document.querySelector('#final-video');
const heroCopy = document.querySelector('#hero-copy');
const scrollCue = document.querySelector('.scroll-cue');
const stickyStage = document.querySelector('.sticky-stage');
const projectsLayer = document.querySelector('.projects');
const contactsPanel = document.querySelector('#contacts-panel');
const footerSignature = document.querySelector('.footer-signature');
const caseControl = document.querySelector('#case-control');
const projectCopy = document.querySelector('#project-copy');
const projectName = document.querySelector('#project-name');
const projectDescription = document.querySelector('#project-description');
const projectMeta = document.querySelector('#project-meta');
const projectLink = document.querySelector('#project-link');
const projectMedia = [...document.querySelectorAll('.project-media')];
const screenComposite = document.querySelector('#screen-composite');
const contactModal = document.querySelector('#contact-modal');
const contactForm = document.querySelector('#contact-form');
const contactFormError = document.querySelector('#contact-form-error');
const contactSuccess = document.querySelector('#contact-success');
const contactSubmit = contactForm.querySelector('.contact-form__submit');
const contactTriggers = [...document.querySelectorAll('[data-open-contact-form]')];
const contactClosers = [...document.querySelectorAll('[data-close-contact-form]')];
const CONTACT_ENDPOINT = 'https://nicolab.studio/api/contact';

const projects = [
  {
    name: 'золотое яблоко',
    meta: 'AI COMMERCIAL · SPEC',
    description: 'я создала рекламный AI-концепт для beauty-бренда: от футуристичного мира до узнаваемого продукта. показываю, как может выглядеть кампания без классической съёмки.',
    href: 'https://www.youtube.com/shorts/r26Uf8A77SA',
    linkLabel: 'смотреть полностью',
  },
  {
    name: 'мини-сериал',
    meta: 'AI SERIES · 428K BEST EPISODE',
    description: 'я собираю короткие драмы как полноценные сериалы — с героями, конфликтом и клиффхэнгером. эпизоды другого моего проекта набирали 428 тыс. и 127 тыс. просмотров.',
    href: 'https://www.youtube.com/shorts/mQznhNuRjv0',
    linkLabel: 'смотреть полностью',
  },
  {
    name: 'web3 lootbox',
    meta: 'WEB3 PRODUCT · 20K PARTICIPANTS',
    description: 'я разработала визуальную концепцию и интерфейс клиентской lootbox-платформы. через механику с подключением кошелька и случайной наградой прошли около 20 тыс. участников.',
    href: 'https://nicolab.studio/',
    linkLabel: 'смотреть кейс',
  },
  {
    name: 'nico studio',
    meta: 'STUDIO WEBSITE · WEB DESIGN',
    description: 'я создала визуальную систему и дизайн сайта нашей продуктовой студии — от позиционирования launch crew до подачи услуг, ролей и реальных кейсов.',
    href: 'https://nicolab.studio/',
    linkLabel: 'открыть сайт',
  },
  {
    name: 'гроза',
    meta: 'AI ANIMATION · SHORT FILM',
    description: 'я превратила пьесу А. Н. Островского в трёхминутный анимационный фильм: разработала образы героев, атмосферу русской провинции и цельную драматургию.',
    href: 'https://www.youtube.com/shorts/EQMU74dRMWI',
    linkLabel: 'смотреть полностью',
  },
  {
    name: 'juicy',
    meta: 'WEB CONCEPT · MOTION',
    description: 'я разработала веб-концепт для бренда напитков: вкус стал цветовым кодом, а каталог — яркой интерактивной историей с крупной типографикой и плавными переходами.',
  },
];

let activeProject = 0;
let switchTimer = 0;
let raf = 0;
let mediaInitialized = false;
let projectsWereActive = false;
let modalCloseTimer = 0;
let previousFocus = null;
const scrubState = new WeakMap();
const objectUrls = [];
const scrubVideos = [heroVideo, finalVideo];
const PROJECT_START = 210 / 620;
const REVERSE_START = 290 / 620;
const REVERSE_END = 400 / 620;
const SECOND_FADE_END = 412 / 620;
const PROJECT_FADE = 18 / 620;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function progressThrough(element) {
  const rect = element.getBoundingClientRect();
  const scrollable = element.offsetHeight - window.innerHeight;
  if (scrollable <= 0) return 0;
  return clamp(-rect.top / scrollable);
}

function setScrubbedTime(video, progress, startTime = 0) {
  if (!Number.isFinite(video.duration) || video.duration <= 0) return;
  const endTime = Math.max(0, video.duration - 0.015);
  const safeStart = clamp(startTime, 0, endTime);
  const target = safeStart + clamp(progress) * (endTime - safeStart);
  const state = scrubState.get(video) || { target: 0 };
  state.target = target;
  scrubState.set(video, state);

  if (!video.seeking && Math.abs(video.currentTime - target) > 0.012) {
    video.currentTime = target;
  }
}

function continuePendingSeek(video) {
  const state = scrubState.get(video);
  if (!state || Math.abs(video.currentTime - state.target) <= 0.012) return;
  requestAnimationFrame(() => {
    if (!video.seeking) video.currentTime = state.target;
  });
}

function whenMetadataIsReady(video, callback) {
  if (video.readyState >= 1 && Number.isFinite(video.duration)) {
    callback();
    return;
  }
  video.addEventListener('loadedmetadata', callback, { once: true });
}

function alignLaptopScreen() {
  const stage = screenComposite.parentElement.getBoundingClientRect();
  const sourceWidth = heroVideo.videoWidth || 1920;
  const sourceHeight = heroVideo.videoHeight || 1080;
  const scale = Math.max(stage.width / sourceWidth, stage.height / sourceHeight);
  const renderedWidth = sourceWidth * scale;
  const renderedHeight = sourceHeight * scale;
  const offsetX = (stage.width - renderedWidth) / 2;
  const offsetY = (stage.height - renderedHeight) / 2;

  screenComposite.style.left = `${offsetX + renderedWidth * 0.2475}px`;
  screenComposite.style.top = `${offsetY + renderedHeight * 0.179}px`;
  screenComposite.style.width = `${renderedWidth * 0.4813}px`;
  screenComposite.style.height = `${renderedHeight * 0.482}px`;
}

function updateScrollState() {
  raf = 0;
  const heroProgress = progressThrough(heroScene);
  const forwardProgress = clamp(heroProgress / PROJECT_START);
  const reverseProgress = clamp((heroProgress - REVERSE_START) / (REVERSE_END - REVERSE_START));
  const heroVideoProgress = heroProgress <= REVERSE_START ? forwardProgress : 1 - reverseProgress;
  const projectReveal = clamp((heroProgress - (PROJECT_START - PROJECT_FADE)) / PROJECT_FADE);
  const projectHide = 1 - clamp((heroProgress - REVERSE_START) / PROJECT_FADE);
  const projectPresence = Math.min(projectReveal, projectHide);
  const finalReveal = clamp((heroProgress - REVERSE_END) / (SECOND_FADE_END - REVERSE_END));
  const finalProgress = clamp((heroProgress - SECOND_FADE_END) / (1 - SECOND_FADE_END));

  setScrubbedTime(heroVideo, heroVideoProgress);
  setScrubbedTime(finalVideo, finalProgress);
  finalVideo.style.opacity = finalReveal.toFixed(3);

  const heroOpacity = 1 - clamp((forwardProgress - 0.08) / 0.25);
  heroCopy.style.opacity = heroOpacity.toFixed(3);

  projectsLayer.style.opacity = projectPresence.toFixed(3);
  projectsLayer.style.transform = `translateY(${(1 - projectPresence) * 18}px)`;
  const projectsAreActive = projectPresence > 0.5;
  projectsLayer.classList.toggle('is-active', projectsAreActive);
  projectsLayer.setAttribute('aria-hidden', String(projectPresence <= 0.02));
  if (projectsAreActive !== projectsWereActive) {
    const activeVideo = projectMedia[activeProject];
    if (projectsAreActive) {
      activeVideo.currentTime = 0;
      activeVideo.play().catch(() => {});
    } else {
      activeVideo.pause();
    }
    projectsWereActive = projectsAreActive;
  }
  scrollCue.style.opacity = (1 - clamp(heroProgress / 0.1)).toFixed(3);

  const contactsProgress = clamp((finalProgress - 0.68) / 0.22);
  contactsPanel.style.opacity = contactsProgress.toFixed(3);
  contactsPanel.style.transform = `translateY(${(1 - contactsProgress) * 32}px)`;
  contactsPanel.style.pointerEvents = contactsProgress > 0.72 ? 'auto' : 'none';
  footerSignature.style.opacity = finalReveal.toFixed(3);

  header.classList.toggle('is-scrolled', window.scrollY > 24);
  stickyStage.classList.toggle('is-complete', contactsProgress > 0.98);
}

function requestScrollUpdate() {
  if (!raf) raf = requestAnimationFrame(updateScrollState);
}

function renderProject(index) {
  activeProject = index;
  const item = projects[index];
  projectName.textContent = item.name;
  projectMeta.textContent = `${String(index + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')} · ${item.meta}`;
  projectDescription.textContent = item.description;

  if (item.href) {
    projectLink.href = item.href;
    projectLink.textContent = item.linkLabel;
    projectLink.hidden = false;
  } else {
    projectLink.hidden = true;
    projectLink.removeAttribute('href');
  }

  projectMedia.forEach((video, videoIndex) => {
    const active = videoIndex === index;
    video.classList.toggle('is-active', active);
    video.setAttribute('aria-hidden', String(!active));
    if (active) {
      video.currentTime = 0;
      if (projectsLayer.classList.contains('is-active')) video.play().catch(() => {});
    } else {
      video.pause();
      video.currentTime = 0;
    }
  });

  const isLast = index === projects.length - 1;
  caseControl.classList.toggle('is-back', isLast);
  caseControl.querySelector('.case-label').innerHTML = isLast ? 'назад<br>к первому кейсу' : 'следующий<br>кейс';
  caseControl.setAttribute('aria-label', isLast ? 'Вернуться к первому кейсу' : 'Показать следующий кейс');
}

caseControl.addEventListener('click', () => {
  const nextProject = activeProject === projects.length - 1 ? 0 : activeProject + 1;
  clearTimeout(switchTimer);
  projectCopy.classList.add('is-switching');

  switchTimer = window.setTimeout(() => {
    renderProject(nextProject);
    requestAnimationFrame(() => projectCopy.classList.remove('is-switching'));
  }, 250);
});

document.addEventListener('keydown', (event) => {
  const projectRect = projectsLayer.getBoundingClientRect();
  const projectVisible = projectRect.top < window.innerHeight * 0.75 && projectRect.bottom > window.innerHeight * 0.25;
  if (!projectVisible || !['ArrowRight', 'ArrowLeft'].includes(event.key)) return;

  event.preventDefault();
  const direction = event.key === 'ArrowRight' ? 1 : -1;
  renderProject((activeProject + direction + projects.length) % projects.length);
});

scrubVideos.forEach((video) => {
  video.pause();
  video.addEventListener('play', () => video.pause());
});

function initializeMedia() {
  if (mediaInitialized) return;
  mediaInitialized = true;

  whenMetadataIsReady(heroVideo, () => {
    heroVideo.currentTime = 0;
    alignLaptopScreen();
    updateScrollState();
  });
  heroVideo.addEventListener('seeked', () => continuePendingSeek(heroVideo));

  whenMetadataIsReady(finalVideo, () => {
    finalVideo.currentTime = 0;
    updateScrollState();
  });
  finalVideo.addEventListener('seeked', () => continuePendingSeek(finalVideo));
}

function waitForMetadata(video) {
  if (video.readyState >= 1 && Number.isFinite(video.duration)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    video.addEventListener('loadedmetadata', resolve, { once: true });
    video.addEventListener('error', () => reject(video.error || new Error('Video failed to load')), { once: true });
  });
}

async function loadScrubMedia() {
  const paths = [...new Set(scrubVideos.map((video) => video.dataset.src))];
  try {
    const loaded = await Promise.all(paths.map(async (path) => {
      const response = await fetch(path, { cache: 'force-cache' });
      if (!response.ok) throw new Error(`Video request failed: ${response.status}`);
      const objectUrl = URL.createObjectURL(await response.blob());
      objectUrls.push(objectUrl);
      return [path, objectUrl];
    }));
    const urls = new Map(loaded);
    scrubVideos.forEach((video) => {
      video.src = urls.get(video.dataset.src);
      video.load();
    });
    await Promise.all(scrubVideos.map(waitForMetadata));
    initializeMedia();
  updateScrollState();
  } catch (error) {
    console.error('Unable to prepare scroll videos', error);
    scrubVideos.forEach((video) => {
      video.src = video.dataset.src;
      video.load();
    });
    Promise.all(scrubVideos.map(waitForMetadata)).then(initializeMedia);
  }
}

window.addEventListener('scroll', requestScrollUpdate, { passive: true });
window.addEventListener('resize', () => {
  alignLaptopScreen();
  requestScrollUpdate();
}, { passive: true });
window.addEventListener('pageshow', updateScrollState);
window.addEventListener('pagehide', () => objectUrls.forEach((url) => URL.revokeObjectURL(url)), { once: true });
document.addEventListener('visibilitychange', () => {
  const activeVideo = projectMedia[activeProject];
  if (document.hidden) activeVideo?.pause();
  else if (projectsLayer.classList.contains('is-active')) activeVideo?.play().catch(() => {});
});

function showContactError(message) {
  contactFormError.textContent = message;
  contactFormError.hidden = !message;
}

function openContactForm(event) {
  event?.preventDefault();
  clearTimeout(modalCloseTimer);
  previousFocus = document.activeElement;
  contactForm.hidden = false;
  contactSuccess.hidden = true;
  showContactError('');
  contactModal.hidden = false;
  document.body.classList.add('modal-open');
  requestAnimationFrame(() => {
    contactModal.classList.add('is-open');
    document.querySelector('#contact-email')?.focus();
  });
}

function closeContactForm() {
  contactModal.classList.remove('is-open');
  document.body.classList.remove('modal-open');
  clearTimeout(modalCloseTimer);
  modalCloseTimer = window.setTimeout(() => {
    contactModal.hidden = true;
    previousFocus?.focus?.();
  }, 280);
}

function validateContactPayload(payload) {
  if (!payload.email && !payload.telegram) return 'укажите email или telegram.';
  if (!payload.message) return 'расскажите хотя бы немного о задаче.';
  if (payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) return 'проверьте адрес email.';
  if (payload.telegram && !/^@?[\w\d_]{3,32}$/.test(payload.telegram)) return 'укажите telegram в формате @username.';
  return '';
}

contactTriggers.forEach((trigger) => trigger.addEventListener('click', openContactForm));
contactClosers.forEach((closer) => closer.addEventListener('click', closeContactForm));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !contactModal.hidden) closeContactForm();
});

contactForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = new FormData(contactForm);
  const payload = {
    email: String(data.get('email') || '').trim(),
    telegram: String(data.get('telegram') || '').trim(),
    message: String(data.get('message') || '').trim(),
  };
  const validationError = validateContactPayload(payload);
  showContactError(validationError);
  if (validationError) return;

  if (String(data.get('website') || '').trim()) {
    contactForm.hidden = true;
    contactSuccess.hidden = false;
    return;
  }

  contactSubmit.disabled = true;
  contactSubmit.textContent = 'отправляю…';
  try {
    await fetch(CONTACT_ENDPOINT, {
      method: 'POST',
      mode: 'no-cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(payload),
    });
    contactForm.reset();
    contactForm.hidden = true;
    contactSuccess.hidden = false;
  } catch {
    showContactError('не получилось отправить сообщение. попробуйте ещё раз или напишите мне в telegram.');
  } finally {
    contactSubmit.disabled = false;
    contactSubmit.textContent = 'отправить';
  }
});

renderProject(0);
alignLaptopScreen();
updateScrollState();
loadScrubMedia();
