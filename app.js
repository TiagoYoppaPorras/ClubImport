/* ═══════════════════════════════════════════
   CLUB IMPORT — KARSEELL CART + CHECKOUT JS
   Vanilla JS — no dependencies
═══════════════════════════════════════════ */

'use strict';

// ─── CONFIG ──────────────────────────────
const WA_NUMBER = '5493804524621';
const STORAGE_KEY = 'clubimport_cart';

// ─── STATE ────────────────────────────────
let cart = loadCart();

// ─── DOM REFS ─────────────────────────────
const header      = document.getElementById('header');
const cartDrawer  = document.getElementById('cartDrawer');
const cartOverlay = document.getElementById('cartOverlay');
const cartToggle  = document.getElementById('cartToggle');
const cartClose   = document.getElementById('cartClose');
const cartBadge   = document.getElementById('cartBadge');
const cartBody    = document.getElementById('cartBody');
const cartList    = document.getElementById('cartList');
const cartEmpty   = document.getElementById('cartEmpty');
const cartFooter  = document.getElementById('cartFooter');
const cartSubtotal = document.getElementById('cartSubtotal');
const cartTotal   = document.getElementById('cartTotal');
const checkoutBtn = document.getElementById('checkoutBtn');
const toast       = document.getElementById('toast');
const toastMsg    = document.getElementById('toastMsg');
const comboBtn    = document.getElementById('comboBtn');

// ─── INIT ─────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  renderCart();
  bindAddButtons();
  bindCartUI();
  bindHeader();
  bindComboBtn();
  bindReviews();
  initScrollReveal();
  initUrgency();
  initImageFallback();
  initPrivacyModal();
});

// ════════════════════════════════════════════
// SCROLL — sticky header shadow
// ════════════════════════════════════════════
function bindHeader() {
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 20);
  }, { passive: true });
}

// ════════════════════════════════════════════
// ADD TO CART BUTTONS
// ════════════════════════════════════════════
function bindAddButtons() {
  document.querySelectorAll('.btn--add').forEach(btn => {
    btn.addEventListener('click', () => {
      const { id, name, price } = btn.dataset;
      addToCart({ id, name, price: Number(price) });
    });
  });
}

function bindComboBtn() {
  if (!comboBtn) return;
  comboBtn.addEventListener('click', () => {
    addToCart({
      id: '3',
      name: 'Combo Karseell (Crema + Aceite)',
      price: 48990
    });
  });
}

// ════════════════════════════════════════════
// CART LOGIC
// ════════════════════════════════════════════
function addToCart(product) {
  const existing = cart.find(i => i.id === product.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ ...product, qty: 1 });
  }
  saveCart();
  renderCart();
  showToast(`${product.name} agregado ✓`);
  openCart();
  animateBadge();

  // Meta Pixel — AddToCart
  if (typeof fbq === 'function') {
    fbq('track', 'AddToCart', {
      content_name: product.name,
      content_ids: [product.id],
      value: product.price,
      currency: 'ARS'
    });
  }
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function updateQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.qty = Math.max(1, item.qty + delta);
  saveCart();
  renderCart();
}

function getTotal() {
  return cart.reduce((sum, i) => sum + i.price * i.qty, 0);
}

function getTotalItems() {
  return cart.reduce((sum, i) => sum + i.qty, 0);
}

// ════════════════════════════════════════════
// RENDER CART
// ════════════════════════════════════════════
function renderCart() {
  const total = getTotal();
  const count = getTotalItems();

  // Badge
  cartBadge.textContent = count;
  cartBadge.style.opacity = count > 0 ? '1' : '0.5';

  // Sync checkout button disabled state
  checkoutBtn.disabled = cart.length === 0;

  if (cart.length === 0) {
    cartList.innerHTML = '';
    cartEmpty.style.display = 'flex';
    cartFooter.style.display = 'none';
    return;
  }

  cartEmpty.style.display = 'none';
  cartFooter.style.display = 'flex';

  // Build list
  cartList.innerHTML = cart.map(item => `
    <li class="cart-item" data-id="${item.id}">
      <div class="cart-item__controls">
        <button class="qty-btn" data-action="dec" data-id="${item.id}" aria-label="Reducir cantidad">−</button>
        <span class="qty-val">${item.qty}</span>
        <button class="qty-btn" data-action="inc" data-id="${item.id}" aria-label="Aumentar cantidad">+</button>
      </div>
      <div class="cart-item__info">
        <p class="cart-item__name" title="${item.name}">${item.name}</p>
        <p class="cart-item__price">${formatPrice(item.price)} × ${item.qty} = ${formatPrice(item.price * item.qty)}</p>
      </div>
      <button class="cart-item__remove" data-id="${item.id}" aria-label="Eliminar ${item.name}">✕</button>
    </li>
  `).join('');

  // Bind qty and remove buttons
  cartList.querySelectorAll('.qty-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const delta = btn.dataset.action === 'inc' ? 1 : -1;
      updateQty(btn.dataset.id, delta);
    });
  });
  cartList.querySelectorAll('.cart-item__remove').forEach(btn => {
    btn.addEventListener('click', () => removeFromCart(btn.dataset.id));
  });

  cartSubtotal.textContent = formatPrice(total);
  cartTotal.textContent = formatPrice(total);
}

// ════════════════════════════════════════════
// WHATSAPP CHECKOUT
// ════════════════════════════════════════════
function buildWhatsAppMessage() {
  const lines = cart.map(i => `• ${i.name} x${i.qty} — ${formatPrice(i.price * i.qty)}`);
  const total = formatPrice(getTotal());
  const msg = [
    'Hola, quiero hacer un pedido:',
    '',
    ...lines,
    '',
    `Total: ${total}`,
    'Envío gratis a Argentina 🇦🇷'
  ].join('\n');
  return msg;
}

function goToWhatsApp() {
  if (cart.length === 0) return;

  // Meta Pixel — InitiateCheckout
  if (typeof fbq === 'function') {
    fbq('track', 'InitiateCheckout', {
      num_items: getTotalItems(),
      value: getTotal(),
      currency: 'ARS',
      content_ids: cart.map(i => i.id)
    });
  }

  const msg = buildWhatsAppMessage();
  const encoded = encodeURIComponent(msg);
  const url = `https://wa.me/${WA_NUMBER}?text=${encoded}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

// ════════════════════════════════════════════
// CART UI (open / close)
// ════════════════════════════════════════════
function bindCartUI() {
  cartToggle.addEventListener('click', toggleCart);
  cartClose.addEventListener('click', closeCart);
  cartOverlay.addEventListener('click', closeCart);
  checkoutBtn.addEventListener('click', goToWhatsApp);

  // Keyboard: Escape closes cart
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeCart();
  });
}

function openCart() {
  cartDrawer.classList.add('open');
  cartDrawer.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeCart() {
  cartDrawer.classList.remove('open');
  cartDrawer.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function toggleCart() {
  cartDrawer.classList.contains('open') ? closeCart() : openCart();
}

// ════════════════════════════════════════════
// TOAST NOTIFICATION
// ════════════════════════════════════════════
let toastTimer;
function showToast(msg) {
  // Force-hide first to reset if already showing
  toast.classList.remove('show');
  void toast.offsetWidth; // force reflow
  toastMsg.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 2000);
}

function hideToast() {
  toast.classList.remove('show');
  clearTimeout(toastTimer);
}

// ════════════════════════════════════════════
// BADGE ANIMATION
// ════════════════════════════════════════════
function animateBadge() {
  cartBadge.classList.remove('bump');
  // force reflow
  void cartBadge.offsetWidth;
  cartBadge.classList.add('bump');
}

// ════════════════════════════════════════════
// PERSISTENCE
// ════════════════════════════════════════════
function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch (_) { /* storage unavailable */ }
}

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

// ════════════════════════════════════════════
// REVIEWS SLIDER
// ════════════════════════════════════════════
function bindReviews() {
  const grid = document.getElementById('reviewsGrid');
  const prevBtn = document.getElementById('reviewsPrev');
  const nextBtn = document.getElementById('reviewsNext');

  if (!grid || !prevBtn || !nextBtn) return;

  const scrollAmount = 350; // Card width + gap approximate

  prevBtn.addEventListener('click', () => {
    grid.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
  });

  nextBtn.addEventListener('click', () => {
    grid.scrollBy({ left: scrollAmount, behavior: 'smooth' });
  });
}

// ════════════════════════════════════════════
// FORMAT HELPERS
// ════════════════════════════════════════════
function formatPrice(amount) {
  return '$' + amount.toLocaleString('es-AR');
}

// ════════════════════════════════════════════
// SCROLL REVEAL (IntersectionObserver)
// ════════════════════════════════════════════
function initScrollReveal() {
  const targets = document.querySelectorAll(
    '.benefit-card, .product-card, .step, .trust__item, .section-title, .section-subtitle, .featured-banner__text, .featured-banner__img-wrap'
  );
  targets.forEach(el => el.classList.add('reveal-pending'));

  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const siblings = [...(el.parentElement?.children || [])];
      const idx = siblings.indexOf(el);
      el.style.animationDelay = `${Math.min(idx, 3) * 0.1}s`;
      el.classList.remove('reveal-pending');
      el.classList.add('reveal-in');
      io.unobserve(el);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  targets.forEach(el => io.observe(el));
}

// ════════════════════════════════════════════
// DYNAMIC URGENCY
// ════════════════════════════════════════════
function initUrgency() {
  const mainEl = document.getElementById('urgencyMain');
  const viewEl = document.getElementById('urgencyViewers');
  if (!mainEl) return;

  // Random stock between 5 and 11
  const stock = Math.floor(Math.random() * 7) + 5;
  mainEl.textContent = `⚠️ ¡Solo quedan ${stock} unidades disponibles!`;

  // Dynamic viewer counter
  if (viewEl) {
    let viewers = Math.floor(Math.random() * 15) + 18;
    const viewSpan = viewEl.querySelector('span:last-child');
    if (viewSpan) {
      viewSpan.textContent = `${viewers} personas viendo ahora`;
      setInterval(() => {
        const delta = Math.random() > 0.5 ? 1 : -1;
        viewers = Math.max(12, Math.min(45, viewers + delta));
        viewSpan.textContent = `${viewers} personas viendo ahora`;
      }, 5000);
    }
  }
}

// ════════════════════════════════════════════
// IMAGE ERROR FALLBACK
// ════════════════════════════════════════════
function initImageFallback() {
  document.querySelectorAll('.review-card__img-wrap img').forEach(img => {
    img.addEventListener('error', () => {
      const wrap = img.closest('.review-card__img-wrap');
      if (wrap) wrap.style.display = 'none';
    });
  });
}

// ════════════════════════════════════════════
// PRIVACY MODAL
// ════════════════════════════════════════════
function initPrivacyModal() {
  const modal   = document.getElementById('privacyModal');
  const overlay = document.getElementById('privacyOverlay');
  const openBtn = document.getElementById('privacyOpen');
  const closeBtn = document.getElementById('privacyClose');
  if (!modal || !openBtn) return;

  function openModal() {
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    closeBtn?.focus();
  }
  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  openBtn.addEventListener('click', openModal);
  closeBtn?.addEventListener('click', closeModal);
  overlay?.addEventListener('click', closeModal);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });
}
