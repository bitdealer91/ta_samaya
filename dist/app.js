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
const projectVisuals = [...document.querySelectorAll('.project-visual')];
const screenComposite = document.querySelector('#screen-composite');

const projects = [
  {
    name: 'vôtre design',
    description: 'свет, который формирует пространство,<br>создан для выразительных интерьеров.',
  },
  {
    name: 'signature',
    description: 'современная интерпретация офисного стиля,<br>уверенная эстетика нового поколения.',
  },
  {
    name: 'velora',
    description: 'для тех, кто ценит тихую уверенность и безупречное качество.<br>каждая одежда создаётся, чтобы чувствовать себя мощным.',
  },
];

let activeProject = 0;
let switchTimer = 0;
let raf = 0;
let mediaInitialized = false;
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
  projectsLayer.classList.toggle('is-active', projectPresence > 0.5);
  projectsLayer.setAttribute('aria-hidden', String(projectPresence <= 0.02));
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
  projectDescription.innerHTML = item.description;

  projectVisuals.forEach((visual, visualIndex) => {
    const active = visualIndex === index;
    visual.classList.toggle('is-active', active);
    visual.setAttribute('aria-hidden', String(!active));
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

renderProject(0);
alignLaptopScreen();
updateScrollState();
loadScrubMedia();
