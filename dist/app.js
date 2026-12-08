const heroScene = document.querySelector('.hero-scene');
const finalScene = document.querySelector('.final-scene');
const header = document.querySelector('.site-header');
const heroVideo = document.querySelector('#hero-video');
const shellVideo = document.querySelector('#shell-video');
const finalUnderlay = document.querySelector('#final-underlay');
const finalVideo = document.querySelector('#final-video');
const heroCopy = document.querySelector('#hero-copy');
const finalStage = document.querySelector('.final-stage');
const contactsPanel = document.querySelector('#contacts-panel');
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
const scrubVideos = [heroVideo, shellVideo, finalUnderlay, finalVideo];

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

function progressThrough(element) {
  const rect = element.getBoundingClientRect();
  const scrollable = element.offsetHeight - window.innerHeight;
  if (scrollable <= 0) return 0;
  return clamp(-rect.top / scrollable);
}

function setScrubbedTime(video, progress) {
  if (!Number.isFinite(video.duration) || video.duration <= 0) return;
  const target = clamp(progress) * Math.max(0, video.duration - 0.015);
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

function seekToEnd(video) {
  if (!Number.isFinite(video.duration) || video.duration <= 0) return;
  video.pause();
  video.currentTime = Math.max(0, video.duration - 0.025);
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
  const sourceWidth = shellVideo.videoWidth || 1920;
  const sourceHeight = shellVideo.videoHeight || 1080;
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
  const finalProgress = progressThrough(finalScene);

  setScrubbedTime(heroVideo, heroProgress);
  setScrubbedTime(finalVideo, finalProgress);

  const heroOpacity = 1 - clamp((heroProgress - 0.08) / 0.25);
  heroCopy.style.opacity = heroOpacity.toFixed(3);

  const revealVideo = clamp((finalProgress - 0.02) / 0.16);
  finalVideo.style.opacity = revealVideo.toFixed(3);

  const contactsProgress = clamp((finalProgress - 0.68) / 0.22);
  contactsPanel.style.opacity = contactsProgress.toFixed(3);
  contactsPanel.style.transform = `translateY(${(1 - contactsProgress) * 32}px)`;
  contactsPanel.style.pointerEvents = contactsProgress > 0.72 ? 'auto' : 'none';

  header.classList.toggle('is-scrolled', window.scrollY > 24);
  finalStage.classList.toggle('is-complete', contactsProgress > 0.98);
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
  const projectRect = document.querySelector('.projects').getBoundingClientRect();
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
    updateScrollState();
  });
  heroVideo.addEventListener('seeked', () => continuePendingSeek(heroVideo));

  whenMetadataIsReady(shellVideo, () => {
    seekToEnd(shellVideo);
    alignLaptopScreen();
  });
  whenMetadataIsReady(finalUnderlay, () => seekToEnd(finalUnderlay));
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
