'use strict';

const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const header = one('.header');
const menu = one('.menu');
const photoStrip = one('#photos');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const navLinks = all('nav a, .contact-link');
const sections = navLinks.map(link => one(link.hash));
one('#year').textContent = new Date().getFullYear();

function setMenu(open) {
  header.classList.toggle('expanded', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', event => {
  const open = !header.classList.contains('expanded');
  setMenu(open);
  if (open && event.detail === 0) navLinks[0].focus();
});
document.addEventListener('click', e => {
  if (!e.target.closest('.menu')) setMenu(false);
});
document.addEventListener('focusin', e => {
  if (!header.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('expanded')) {
    setMenu(false);
    menu.focus();
  }
});

function updateHeader() {
  header.classList.toggle('solid', window.scrollY > 20);
  const limit = header.offsetHeight + 75;
  const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
  let active = 0;
  sections.forEach((section, i) => {
    if (atBottom || section.getBoundingClientRect().top <= limit) active = i;
  });
  navLinks.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateHeader, { passive: true });
window.addEventListener('resize', () => {
  if (innerWidth > 960) setMenu(false);
  updateHeader();
});
window.addEventListener('load', updateHeader);

const tabs = all('[role="tab"]');
function selectTab(selected) {
  for (const tab of tabs) {
    const current = tab === selected;
    tab.setAttribute('aria-selected', String(current));
    tab.tabIndex = current ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !current;
  }
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', e => {
    const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const target = tabs[(keys[e.key] + tabs.length) % tabs.length];
    selectTab(target);
    target.focus();
  });
});
function followTabLink() {
  const target = tabs.find(tab => tab.getAttribute('aria-controls') === location.hash.slice(1));
  if (target) selectTab(target);
}
selectTab(tabs[0]);
followTabLink();
window.addEventListener('hashchange', followTabLink);

all('.product-open').forEach(button => {
  button.addEventListener('click', () => {
    const dialog = document.getElementById(button.getAttribute('aria-controls'));
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});
all('dialog').forEach(dialog => {
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    const outside = event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom;
    if (event.target.closest('.dismiss, a[href="#contact"]') ||
        (event.target === dialog && outside)) dialog.close();
  });
});

all('.filters').forEach(group => {
  const list = document.getElementById(group.dataset.list);
  group.addEventListener('click', event => {
    const selected = event.target.closest('button');
    if (!selected) return;
    for (const button of group.children) button.setAttribute('aria-pressed', String(button === selected));
    const filter = selected.dataset.filter;
    for (const item of list.children) item.hidden = filter !== 'all' && item.dataset.type !== filter;
    if (list === photoStrip) {
      list.scrollLeft = 0;
      updateGallery();
    }
  });
});

// The number of thumbnails in view depends on the available width.
const [previous, next] = all('.gallery > .browse button');
const photos = () => all('#photos a:not([hidden])');
function updateGallery() {
  const visible = photos();
  const step = visible[0].getBoundingClientRect().width + parseFloat(getComputedStyle(photoStrip).gap);
  const count = Math.max(1, Math.round(photoStrip.clientWidth / step));
  const start = Math.max(0, Math.round(photoStrip.scrollLeft / step));
  const last = Math.min(start + count, visible.length);
  previous.disabled = photoStrip.scrollLeft < 2;
  next.disabled = photoStrip.scrollLeft + photoStrip.clientWidth >= photoStrip.scrollWidth - 2;
  const range = (count === 1 ? last : (start + 1) + ' – ' + last) + ' / ' + visible.length;
  if (one('.position').textContent !== range) one('.position').textContent = range;
  return step * count;
}
function browse(direction) {
  photoStrip.scrollBy({ left: direction * updateGallery(), behavior: motion.matches ? 'instant' : 'smooth' });
}
previous.addEventListener('click', () => browse(-1));
next.addEventListener('click', () => browse(1));
photoStrip.addEventListener('scroll', updateGallery, { passive: true });
if ('ResizeObserver' in window) new ResizeObserver(updateGallery).observe(photoStrip);
else window.addEventListener('resize', updateGallery);

const lightbox = one('#lightbox');
const large = one('#lightbox img');
const [back, forward] = all('#lightbox .browse button');
let index = 0;
function showPhoto(i) {
  const items = photos();
  index = (i + items.length) % items.length;
  const photo = items[index];
  large.src = photo.href;
  large.alt = photo.querySelector('img').alt;
  one('.caption').textContent = large.alt + '　' + (index + 1) + ' / ' + items.length;
}
photoStrip.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  showPhoto(photos().indexOf(link));
  lightbox.showModal();
});
back.addEventListener('click', () => showPhoto(index - 1));
forward.addEventListener('click', () => showPhoto(index + 1));
lightbox.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') showPhoto(index - 1);
  if (e.key === 'ArrowRight') showPhoto(index + 1);
});

let resetMessage;
one('.copy').addEventListener('click', async () => {
  const email = one('#email');
  const feedback = one('.feedback');
  try {
    await navigator.clipboard.writeText(email.textContent);
    feedback.textContent = '已复制';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(email);
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    feedback.textContent = '请手动复制';
  }
  clearTimeout(resetMessage);
  resetMessage = setTimeout(() => { feedback.textContent = ''; }, 3000);
});

document.documentElement.classList.add('js');
updateHeader();
updateGallery();
