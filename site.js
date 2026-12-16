"use strict";
const $ = id => document.getElementById(id);
const language = $('language');
const music = $('music');
const viewer = $('viewer');
const trailer = $('trailer');
const gallery = $('gallery');
const frame = $('frame');
let index = 0;
let english = false;
let soundWanted = false;
const slides = [
  ['dragon','三盏龙灯齐亮，一次龙推，八枚连落。','All three lights are on. One Dragon Push, eight coins in a row.'],
  ['rewards','结清账单，选一件改装带去下一台。','Settle the bill and pick an upgrade for the next machine.'],
  ['ticket','夜间兑换单上写着「系红绳那枚，不许投。」','The night slip reads, “Never play the coin tied with red string.”'],
  ['badges','五组成就，三十枚徽章。','Five sets of achievements. Thirty badges to collect.'],
  ['menu','1997 年，凌晨两点，巷子里的推币机还亮着。','2 a.m., 1997. The coin pusher in the alley is still glowing.']
];
const translations = [...document.querySelectorAll('[data-en], [data-label]')].map(el => {
  const attr = el.hasAttribute('data-label');
  return {el, attr, zh: attr ? el.getAttribute('aria-label') : el.textContent};
});
function updateSound() {
  const on = !music.paused;
  $('sound').setAttribute('aria-pressed', String(on));
  $('sound').querySelector('span').textContent = english ? (on ? 'Sound on' : 'Sound off') : (on ? '音效开' : '音效关');
}
function localize(code) {
  english = code === 'en';
  document.documentElement.lang = language.value = english ? 'en' : 'zh-CN';
  document.title = english ? 'GJK Games | COINMAW' : 'GJK 游戏工坊 | 吞币巷 COINMAW';
  for (const {el, attr, zh} of translations) {
    if (attr) el.setAttribute('aria-label', english ? el.dataset.label : zh);
    else el.textContent = english ? el.dataset.en : zh;
  }
  updateSound();
}
let preferred;
try { preferred = localStorage.getItem('gjk-language'); } catch {}
localize(preferred);
language.addEventListener('change', () => {
  localize(language.value);
  try { localStorage.setItem('gjk-language',language.value); } catch {}
});

const links = [...document.querySelectorAll('nav a')];
function markSection() {
  const line = document.querySelector('header').offsetHeight + 16;
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
  const logTop = $('log').getBoundingClientRect().top;
  const current = atBottom && location.hash === '#log' && logTop >= line - 20 ? '#log'
    : atBottom || $('about').getBoundingClientRect().top <= line ? '#about'
    : logTop <= line ? '#log' : '#game';
  links.forEach(a => {
    if (a.hash === current) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',markSection,{passive:true});
window.addEventListener('resize',markSection);
window.addEventListener('hashchange',markSection);
markSection();
for (const el of document.querySelectorAll('details')) el.addEventListener('toggle',markSection);

music.volume = 0.38;
music.addEventListener('play',updateSound);
music.addEventListener('pause',updateSound);
function resumeMusic() {
  if (!soundWanted) return;
  music.play().catch(() => { soundWanted = false; updateSound(); });
}
$('sound').onclick = () => {
  soundWanted = music.paused;
  if (soundWanted) resumeMusic();
  else music.pause();
};
function showSlide(n) {
  index = (n + slides.length) % slides.length;
  const slide = slides[index];
  frame.alt = $('caption').textContent = slide[english ? 2 : 1];
  frame.src = 'assets/' + slide[0] + '.webp';
  $('counter').textContent = String(index + 1).padStart(2,'0') + ' / 05';
}
function openViewer(video) {
  trailer.hidden = !video;
  gallery.hidden = video;
  $('mediaTitle').textContent = video ? (english ? 'COINMAW · Gameplay' : '吞币巷 · 实机演示') : (english ? 'COINMAW · Screenshots' : '吞币巷 · 游戏截图');
  if (video) {
    music.pause();
    trailer.poster = 'assets/dragon.webp';
    if (!trailer.hasAttribute('src')) trailer.src = 'assets/coinmaw.mp4';
    trailer.currentTime = 0;
  } else showSlide(0);
  viewer.showModal();
  if (video) trailer.play().catch(() => {});
}
$('play').onclick = () => openViewer(true);
$('shots').onclick = () => openViewer(false);
$('close').onclick = () => viewer.close();
viewer.addEventListener('close', () => {
  if (!trailer.hidden) { trailer.pause(); resumeMusic(); }
});
viewer.addEventListener('click', ev => {
  if (ev.target !== viewer) return;
  const b = viewer.getBoundingClientRect();
  if (ev.clientX < b.left || ev.clientX > b.right || ev.clientY < b.top || ev.clientY > b.bottom) viewer.close();
});
$('prev').onclick = () => showSlide(index - 1);
$('next').onclick = () => showSlide(index + 1);
viewer.addEventListener('keydown', ev => {
  if (gallery.hidden) return;
  if (ev.key === 'ArrowLeft') showSlide(index - 1);
  if (ev.key === 'ArrowRight') showSlide(index + 1);
});
let startX;
frame.addEventListener('touchstart', ev => {startX = ev.touches[0].clientX;},{passive:true});
frame.addEventListener('touchend', ev => {
  const delta = ev.changedTouches[0].clientX - startX;
  if (Math.abs(delta) > 48) showSlide(index + (delta < 0 ? 1 : -1));
},{passive:true});
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const rain = document.querySelector('.rain');
  for (let i = 0; i < 58; i++) {
    const drop = document.createElement('i');
    drop.style.cssText = 'width:1px;height:'+(6 + Math.random()*18)+'px;left:'+(Math.random()*100)+'%;opacity:'+(0.3+Math.random()*0.7)+';animation-duration:'+(0.78+Math.random()*0.6)+'s;animation-delay:-'+(Math.random()*3)+'s';
    rain.append(drop);
  }
}
