import { gsap } from 'gsap';
import { SceneManager } from './core/SceneManager.js';
import { AudioManager } from './core/AudioManager.js';
import { worlds } from './data/worlds.js';
import './style.css';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const galleryItems = [
  { title: 'The last light of spring', world: 'Sakura Town', category: 'sakura', image: `${import.meta.env.BASE_URL}gallery/sakura.svg`, shape: 'gallery-art sakura-art' },
  { title: 'Rain writes in neon', world: 'Neon Tokyo', category: 'neon', image: `${import.meta.env.BASE_URL}gallery/neon.svg`, shape: 'gallery-art neon-art' },
  { title: 'Where the clouds begin', world: 'Sky Kingdom', category: 'sky', image: `${import.meta.env.BASE_URL}gallery/sky.svg`, shape: 'gallery-art sky-art' },
  { title: 'The rooftop astronomer', world: 'Academy After Dark', category: 'night', image: `${import.meta.env.BASE_URL}gallery/night.svg`, shape: 'gallery-art night-art' },
];

const selector = $('#world-selector');
const worldGrid = $('#world-grid');
const galleryGrid = $('#gallery-grid');
const status = $('#interaction-status');
let sceneManager;
let activeIndex = 0;
let viewerIndex = 0;
const audio = new AudioManager();

function renderWorlds() {
  selector.innerHTML = worlds.map((world, index) => `
    <button class="selector-card ${index === 0 ? 'active' : ''}" data-world="${index}" aria-label="Explore ${world.name}" aria-pressed="${index === 0}">
      <span class="selector-number">${world.number}</span><span class="selector-title">${world.name}</span><span class="selector-line"></span>
    </button>`).join('');
  worldGrid.innerHTML = worlds.map((world, index) => `
    <article class="world-card world-card-${world.id}" data-world-card="${index}">
      <button class="world-card-art" data-world="${index}" aria-label="Enter ${world.name}">
        <span class="card-art-structure" aria-hidden="true"></span><span class="card-count">${world.number} / 04</span><span class="card-art-bottom"><strong>${world.name}</strong><span>↗</span></span>
      </button>
      <div class="world-card-copy"><p>${world.short}</p><p>${world.description}</p><button class="text-button" data-world="${index}">Explore this world <span>↗</span></button></div>
    </article>`).join('');
}

function renderGallery() {
  galleryGrid.innerHTML = galleryItems.map((item, index) => `
    <button class="gallery-card ${item.shape}" data-gallery="${index}" data-category="${item.category}" aria-label="Open ${item.title}">
      <img src="${item.image}" alt="" loading="lazy" /><span class="gallery-card-shade"></span>
      <span class="gallery-caption"><small>${item.world}</small><strong>${item.title}</strong></span><span class="gallery-open" aria-hidden="true">↗</span>
    </button>`).join('');
}

function updateWorld(index) {
  activeIndex = (index + worlds.length) % worlds.length;
  sceneManager?.transitionTo(activeIndex);
  audio.setWorld(activeIndex);
  const world = worlds[activeIndex];
  $('#active-world-name').textContent = world.name;
  $('#world-counter').textContent = `${world.number} / 04`;
  $('.caption-index').textContent = world.number;
  $$('.selector-card').forEach((card, cardIndex) => {
    card.classList.toggle('active', cardIndex === activeIndex);
    card.setAttribute('aria-pressed', String(cardIndex === activeIndex));
  });
  status.textContent = `Now entering ${world.name}`;
  gsap.fromTo('.world-caption', { y: 8, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' });
}

function showInfo(info) {
  if (!info) return;
  $('#info-title').textContent = info.title;
  $('#info-copy').textContent = info.copy;
  const panel = $('#world-info');
  panel.setAttribute('aria-hidden', 'false');
  gsap.fromTo(panel, { opacity: 0, y: 18, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' });
}

function hideInfo() {
  const panel = $('#world-info');
  gsap.to(panel, { opacity: 0, y: 12, duration: 0.25, onComplete: () => panel.setAttribute('aria-hidden', 'true') });
}

function openViewer(index) {
  viewerIndex = index;
  const item = galleryItems[viewerIndex];
  $('#viewer-image').src = item.image;
  $('#viewer-image').alt = item.title;
  $('#viewer-caption').textContent = `${item.title}  ·  ${item.world}`;
  const viewer = $('#gallery-viewer');
  viewer.setAttribute('aria-hidden', 'false');
  gsap.fromTo(viewer, { opacity: 0 }, { opacity: 1, duration: 0.35 });
}

function closeViewer() {
  const viewer = $('#gallery-viewer');
  gsap.to(viewer, { opacity: 0, duration: 0.25, onComplete: () => viewer.setAttribute('aria-hidden', 'true') });
}

function moveViewer(direction) {
  openViewer((viewerIndex + direction + galleryItems.length) % galleryItems.length);
}

function setSoundButton(enabled) {
  const button = $('#sound-toggle');
  button.classList.toggle('sound-on', enabled);
  button.setAttribute('aria-label', enabled ? 'Disable ambient sound' : 'Enable ambient sound');
  button.title = enabled ? 'Disable ambient sound' : 'Enable ambient sound';
}

async function initialize() {
  renderWorlds();
  renderGallery();
  const progress = $('#loading-progress');
  const label = $('#loading-label');
  const updateLoading = (amount, text) => {
    progress.style.width = `${amount}%`;
    label.textContent = `${text} · ${amount}%`;
  };
  updateLoading(24, 'Building the worlds');
  try {
    sceneManager = new SceneManager($('#world-canvas'), {
      onHotspot: showInfo,
      onWorldReady: (index) => { if (index === activeIndex) updateLoading(86, 'Lighting the horizon'); },
    });
    updateLoading(72, 'Growing a little wonder');
    window.setTimeout(() => {
      updateLoading(100, 'The doorway is open');
      gsap.to('#loading-screen', {
        opacity: 0,
        duration: 0.8,
        delay: 0.3,
        onComplete: () => {
          $('#loading-screen').remove();
          gsap.fromTo('.hero-copy > *', { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85, stagger: 0.12, ease: 'power3.out' });
          gsap.fromTo('.site-header', { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power2.out' });
        },
      });
    }, 850);
  } catch (error) {
    console.warn('WebGL scene could not be started:', error);
    $('#world-canvas').hidden = true;
    $('.stage-vignette').hidden = true;
    $('#webgl-fallback').hidden = false;
    $('#loading-screen').remove();
  }
}

$('#world-selector').addEventListener('click', (event) => {
  const button = event.target.closest('[data-world]');
  if (button) updateWorld(Number(button.dataset.world));
});
worldGrid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-world]');
  if (!button) return;
  updateWorld(Number(button.dataset.world));
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
$('#previous-world').addEventListener('click', () => updateWorld(activeIndex - 1));
$('#next-world').addEventListener('click', () => updateWorld(activeIndex + 1));
$('#scroll-worlds').addEventListener('click', () => $('#discover').scrollIntoView({ behavior: 'smooth' }));
$('#enter-world').addEventListener('click', async () => {
  setSoundButton(await audio.enable());
  gsap.to('.hero-copy', { y: -18, opacity: 0, duration: 0.45, onComplete: () => {
    $('.hero-copy').classList.add('entered');
  } });
  gsap.fromTo('.world-selector', { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, delay: 0.15, ease: 'power3.out' });
});
$('#return-home').addEventListener('click', () => {
  updateWorld(0);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
$('#sound-toggle').addEventListener('click', async () => {
  const enabled = await audio.toggle();
  setSoundButton(enabled);
});
$('#volume-control').addEventListener('input', (event) => audio.setVolume(event.target.value));
$('#fullscreen-toggle').addEventListener('click', async () => {
  if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
  else await document.exitFullscreen?.();
});
$('#info-close').addEventListener('click', hideInfo);
galleryGrid.addEventListener('click', (event) => {
  const card = event.target.closest('[data-gallery]');
  if (card) openViewer(Number(card.dataset.gallery));
});
$('#viewer-close').addEventListener('click', closeViewer);
$('#viewer-prev').addEventListener('click', () => moveViewer(-1));
$('#viewer-next').addEventListener('click', () => moveViewer(1));
$('#gallery-viewer').addEventListener('click', (event) => { if (event.target.id === 'gallery-viewer') closeViewer(); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') { hideInfo(); closeViewer(); }
  if ($('#gallery-viewer').getAttribute('aria-hidden') === 'false') {
    if (event.key === 'ArrowLeft') moveViewer(-1);
    if (event.key === 'ArrowRight') moveViewer(1);
  }
});
$$('.filter-button').forEach((button) => button.addEventListener('click', () => {
  $$('.filter-button').forEach((item) => item.classList.toggle('active', item === button));
  const filter = button.dataset.filter;
  $$('.gallery-card').forEach((card) => {
    const visible = filter === 'all' || card.dataset.category === filter;
    card.hidden = !visible;
    if (visible) gsap.fromTo(card, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35 });
  });
}));
$('#menu-toggle').addEventListener('click', (event) => {
  const button = event.currentTarget;
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  $('#mobile-nav').classList.toggle('open', open);
});
$$('#mobile-nav a').forEach((link) => link.addEventListener('click', () => {
  $('#menu-toggle').setAttribute('aria-expanded', 'false');
  $('#mobile-nav').classList.remove('open');
}));

initialize();
window.addEventListener('beforeunload', () => { sceneManager?.dispose(); audio.dispose(); });
