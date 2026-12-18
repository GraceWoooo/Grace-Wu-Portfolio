/* =====================================================
   GRACE WU — PORTFOLIO
   Sections in this file:
     (Loader, scroll reveal and custom cursor removed Dec 2026)
     4. Nav: scrolled state + current section
     5. Mobile menu
     6. Modal helper (focus trap, Esc, scroll lock)
     7. Email modal (sends through FormSubmit; also used by "Request Deck")
   ===================================================== */

/* ---- 4. NAV: SCROLLED STATE + CURRENT SECTION ---- */
const header   = document.getElementById('header');
const sections = document.querySelectorAll('main section[id]');
const navLinks = document.querySelectorAll('.nav-link');
let navTicking = false;

function updateNav() {
  navTicking = false;
  header.classList.toggle('scrolled', window.scrollY > 40);

  let current = '';
  sections.forEach(s => {
    if (window.scrollY >= s.offsetTop - 140) current = s.id;
  });
  navLinks.forEach(link => {
    const isCurrent = link.getAttribute('href') === '#' + current;
    link.classList.toggle('active', isCurrent);
    if (isCurrent) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', () => {
  if (!navTicking) { navTicking = true; requestAnimationFrame(updateNav); }
}, { passive: true });
updateNav();

/* ---- 5. MOBILE MENU ---- */
const hamburger = document.getElementById('hamburger');

function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  hamburger.setAttribute('aria-expanded', String(open));
  hamburger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
hamburger.addEventListener('click', () => {
  setMenu(!document.body.classList.contains('menu-open'));
});
navLinks.forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
    setMenu(false);
    hamburger.focus();
  }
});
window.addEventListener('resize', () => {
  if (window.innerWidth > 768) setMenu(false);
});

/* ---- 6. MODAL HELPER ---- */
/* Shared by both modals: keeps Tab inside the modal, closes on Esc or a
   click outside, stops the page scrolling behind it, and puts focus back
   on the button that opened it. */
function createModal(overlay, { onClose } = {}) {
  let opener = null;

  function focusable() {
    return [...overlay.querySelectorAll('a[href], button:not([disabled]), input:not([tabindex="-1"]), textarea')]
      .filter(el => el.offsetParent !== null);
  }

  function open(firstFocus, openedBy) {
    opener = openedBy || document.activeElement;
    overlay.classList.add('open');
    document.body.classList.add('modal-open');
    setTimeout(() => (firstFocus || focusable()[0]).focus(), 100);
  }

  function close() {
    if (!overlay.classList.contains('open')) return;
    overlay.classList.remove('open');
    document.body.classList.remove('modal-open');
    if (onClose) onClose();
    if (opener) opener.focus();
  }

  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  overlay.addEventListener('keydown', e => {
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    const items = focusable();
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  return { open, close };
}

/* ---- 7. EMAIL MODAL (sends through FormSubmit) ---- */
/* The Email card and every "Request Deck" button open this form. Without
   JavaScript they fall back to their mailto: links. */
(function initMailModal() {
  const card    = document.getElementById('emailCard');
  const overlay = document.getElementById('mailModal');
  if (!card || !overlay) return;
  const form    = document.getElementById('mailForm');
  const sendBtn = document.getElementById('mailSend');
  const status  = document.getElementById('mailStatus');
  const ADDRESS = 'grace.siyu.wu@gmail.com';
  const fallback = 'You can also email me directly at <a href="mailto:' + ADDRESS + '">' + ADDRESS + '</a>.';

  const modal = createModal(overlay);

  function setStatus(kind, html) {
    status.className = 'mail-status' + (kind ? ' ' + kind : '');
    status.innerHTML = html;
  }

  const titleEl   = document.getElementById('mailModalTitle');
  const messageEl = document.getElementById('mailMessage');
  const TITLE     = titleEl.textContent;
  let deckMessage = '';   // the filled-in request, cleared if they open the plain Email form next

  card.addEventListener('click', e => {
    e.preventDefault();
    titleEl.textContent = TITLE;
    if (deckMessage && messageEl.value === deckMessage) messageEl.value = '';
    setStatus('', '');
    modal.open(document.getElementById('mailName'), card);
  });

  document.querySelectorAll('.deck-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      titleEl.textContent = 'Request the deck';
      deckMessage = 'Hi Grace, could you send me your ' + btn.dataset.title + ' deck?';
      messageEl.value = deckMessage;
      setStatus('', '');
      modal.open(document.getElementById('mailName'), btn);
    });
  });
  document.getElementById('mailModalClose').addEventListener('click', modal.close);

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.elements._honey.value) return; // filled in by a bot
    const data = Object.fromEntries(new FormData(form));
    data._replyto  = data.email;
    data._subject  = 'Portfolio message from ' + data.name;
    data._template = 'table';
    sendBtn.disabled = true;
    setStatus('', 'Sending...');
    try {
      const res = await fetch('https://formsubmit.co/ajax/' + ADDRESS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && String(json.success) === 'true') {
        form.reset();
        setStatus('ok', "Sent! I'll get back to you soon.");
      } else if (/activ/i.test(json.message || '')) {
        setStatus('err', "This form isn't switched on yet. " + fallback);
      } else {
        throw new Error(json.message || 'HTTP ' + res.status);
      }
    } catch (err) {
      setStatus('err', "That didn't go through. " + fallback);
    } finally {
      sendBtn.disabled = false;
    }
  });
})();
