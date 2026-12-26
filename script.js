/*=============== SHOW / HIDE MOBILE MENU ===============*/
const navMenu = document.getElementById('nav-menu');
const navToggle = document.getElementById('nav-toggle');
const navClose = document.getElementById('nav-close');

if (navToggle && navMenu) {
  navToggle.addEventListener('click', () => {
    navMenu.classList.add('show-menu');
  });
}

if (navClose && navMenu) {
  navClose.addEventListener('click', () => {
    navMenu.classList.remove('show-menu');
  });
}

/*=============== REMOVE MENU ON MOBILE LINK CLICK ===============*/
const navLinks = document.querySelectorAll('.nav__link');
navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    navMenu?.classList.remove('show-menu');
  });
});

/*=============== HEADER SCROLL SHADOW ===============*/
function scrollHeader() {
  const header = document.getElementById('header');
  if (!header) return;
  header.classList.toggle('scroll-header', window.scrollY >= 50);
}
window.addEventListener('scroll', scrollHeader);

/*=============== SHOW SCROLL UP BUTTON ===============*/
function scrollUp() {
  const scrollUpEl = document.getElementById('scroll-up');
  if (!scrollUpEl) return;
  scrollUpEl.classList.toggle('show-scroll', window.scrollY >= 200);
}
window.addEventListener('scroll', scrollUp);

/*=============== SCROLL SECTIONS ACTIVE LINK ===============*/
const sections = document.querySelectorAll('section[id]');

function scrollActive() {
  const scrollY = window.pageYOffset;
  sections.forEach((current) => {
    const sectionHeight = current.offsetHeight;
    const sectionTop = current.offsetTop - 80;
    const sectionId = current.getAttribute('id');
    if (!sectionId) return;

    const targetLink = document.querySelector(`.nav__menu a[href="#${sectionId}"]`);
    if (!targetLink) return;

    if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
      targetLink.classList.add('active-link');
    } else {
      targetLink.classList.remove('active-link');
    }
  });
}
window.addEventListener('scroll', scrollActive);

/*=============== INTERACTIVE BAG & NEWSLETTER TOAST ===============*/
const bagCountEl = document.getElementById('bag-count');
const toastEl = document.getElementById('toast');
let bagCount = 0;
let toastTimer = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('show-toast');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show-toast');
  }, 2600);
}

document.querySelectorAll('[data-add-bag]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    const item = btn.getAttribute('data-item') || 'Beats Headphones';
    const price = btn.getAttribute('data-price') || '$249';
    bagCount += 1;
    if (bagCountEl) {
      bagCountEl.textContent = String(bagCount);
      bagCountEl.hidden = false;
    }
    showToast(`Added ${item} (${price}) to bag · ${bagCount} in bag`);
  });
});

const subscribeForm = document.getElementById('subscribe-form');
if (subscribeForm) {
  subscribeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const emailInput = subscribeForm.querySelector('input[type="email"]');
    const email = emailInput?.value.trim();
    if (!email) {
      showToast('Please enter a valid email address.');
      return;
    }
    showToast(`Subscribed ${email} for Beats updates.`);
    subscribeForm.reset();
  });
}

/*=============== SCROLL REVEAL (OPTIONAL CDN FALLBACK SAFE) ===============*/
if (typeof ScrollReveal === 'function') {
  const sr = ScrollReveal({
    distance: '40px',
    duration: 1400,
    delay: 150,
  });
  sr.reveal('.home__header, .section__title', { delay: 200 });
  sr.reveal('.home__footer', { delay: 250 });
  sr.reveal('.home__img', { delay: 100, origin: 'top' });
  sr.reveal('.sponsor__img, .products__card, .footer__logo, .footer__content, .footer__copy', {
    origin: 'top',
    interval: 80,
  });
  sr.reveal('.specs__data, .discount__animate', { origin: 'left', interval: 80 });
  sr.reveal('.specs__img, .discount__img', { origin: 'right' });
  sr.reveal('.case__img', { origin: 'top' });
  sr.reveal('.case__data');
}
