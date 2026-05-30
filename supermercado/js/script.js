/**
 * script.js — Lógica principal del sitio
 * Supermercado FreshMart
 *
 * Módulos:
 *  1. Navbar (hamburguesa, scroll, activo)
 *  2. Carrito de compras (agregar, contador, localStorage)
 *  3. Animaciones de entrada (IntersectionObserver)
 *  4. Efectos visuales generales
 */

/* ============================================================
   1. NAVBAR
   ============================================================ */

const Navbar = (() => {

  const navbar      = document.querySelector('.navbar');
  const hamburger   = document.querySelector('.navbar__hamburger');
  const menu        = document.querySelector('.navbar__menu');
  const cartBadge   = document.querySelector('.badge-count');

  /** Sombra al hacer scroll */
  function handleScroll() {
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 20);
    }
  }

  /** Abrir / cerrar menú hamburguesa */
  function toggleMenu() {
    if (!hamburger || !menu) return;
    hamburger.classList.toggle('open');
    menu.classList.toggle('open');
    document.body.style.overflow = menu.classList.contains('open') ? 'hidden' : '';
  }

  /** Cerrar menú al hacer clic en un enlace */
  function closeMobileMenu() {
    if (!hamburger || !menu) return;
    hamburger.classList.remove('open');
    menu.classList.remove('open');
    document.body.style.overflow = '';
  }

  /** Marcar enlace activo según la página actual */
  function setActiveLink() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const links = document.querySelectorAll('.navbar__link');
    links.forEach(link => {
      const href = link.getAttribute('href');
      if (href === currentPage || (currentPage === '' && href === 'index.html')) {
        link.classList.add('active');
      }
    });
  }

  function init() {
    window.addEventListener('scroll', handleScroll, { passive: true });
    if (hamburger) hamburger.addEventListener('click', toggleMenu);
    document.querySelectorAll('.navbar__link').forEach(l => l.addEventListener('click', closeMobileMenu));
    setActiveLink();
    handleScroll();
  }

  return { init };
})();


/* ============================================================
   2. CARRITO DE COMPRAS
   ============================================================ */

const Cart = (() => {

  /** Obtener carrito desde localStorage */
  function getCart() {
    try {
      return JSON.parse(localStorage.getItem('freshmart_cart')) || [];
    } catch {
      return [];
    }
  }

  /** Guardar carrito en localStorage */
  function saveCart(cart) {
    localStorage.setItem('freshmart_cart', JSON.stringify(cart));
  }

  /** Contar total de artículos */
  function getTotalItems() {
    return getCart().reduce((sum, item) => sum + item.qty, 0);
  }

  /** Actualizar el badge del carrito en el navbar */
  function updateBadge() {
    const badges = document.querySelectorAll('.badge-count');
    const count = getTotalItems();
    badges.forEach(badge => {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    });
  }

  /** Agregar producto al carrito */
  function addItem(id, name, price, image) {
    const cart = getCart();
    const existing = cart.find(item => item.id === id);

    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ id, name, price, image, qty: 1 });
    }

    saveCart(cart);
    updateBadge();
    showToast(`✅ "${name}" agregado al carrito`);
  }

  /** Remover un producto */
  function removeItem(id) {
    const cart = getCart().filter(item => item.id !== id);
    saveCart(cart);
    updateBadge();
    renderCartTable();
  }

  /** Cambiar cantidad */
  function setQty(id, qty) {
    const cart = getCart();
    const item = cart.find(i => i.id === id);
    if (item) {
      item.qty = Math.max(1, parseInt(qty) || 1);
      saveCart(cart);
      updateBadge();
      renderCartTable();
    }
  }

  /** Vaciar carrito */
  function clearCart() {
    saveCart([]);
    updateBadge();
    renderCartTable();
  }

  /** Renderizar la tabla del carrito (si estamos en carrito.html) */
  function renderCartTable() {
    const tableBody = document.getElementById('cart-tbody');
    const summaryContainer = document.getElementById('cart-summary');
    const emptyState = document.getElementById('cart-empty');
    const cartWrapper = document.getElementById('cart-main-wrapper');

    if (!tableBody) return; // No estamos en carrito.html

    const cart = getCart();

    if (cart.length === 0) {
      if (emptyState)  emptyState.style.display  = 'block';
      if (cartWrapper) cartWrapper.style.display  = 'none';
      return;
    }

    if (emptyState)  emptyState.style.display  = 'none';
    if (cartWrapper) cartWrapper.style.display  = 'block';

    /* Renderizar filas */
    tableBody.innerHTML = cart.map(item => `
      <tr>
        <td data-label="Producto">
          <div class="cart-item-product">
            <img src="${item.image}" alt="${item.name}" class="cart-item-img"
                 onerror="this.src='https://placehold.co/80x80/e8f5ed/1a8c3c?text=FM'">
            <div class="cart-item-info">
              <span class="cart-item-badge">FreshMart</span>
              <span class="cart-item-name">${item.name}</span>
              <span class="cart-item-desc">Producto fresco garantizado</span>
            </div>
          </div>
        </td>
        <td data-label="Precio unitario">
          <span class="cart-item-price">Q${parseFloat(item.price).toFixed(2)}</span>
        </td>
        <td data-label="Cantidad" class="cart-item-qty">
          <div class="qty-control">
            <button class="qty-btn" onclick="Cart.setQty('${item.id}', ${item.qty - 1})">−</button>
            <input class="qty-input" type="number" value="${item.qty}" min="1"
                   onchange="Cart.setQty('${item.id}', this.value)">
            <button class="qty-btn" onclick="Cart.setQty('${item.id}', ${item.qty + 1})">+</button>
          </div>
        </td>
        <td data-label="Total">
          <span class="cart-item-total">Q${(parseFloat(item.price) * item.qty).toFixed(2)}</span>
        </td>
        <td data-label="Eliminar" class="cart-item-remove">
          <button class="remove-btn" onclick="Cart.removeItem('${item.id}')" title="Eliminar">✕</button>
        </td>
      </tr>
    `).join('');

    /* Calcular totales */
    const subtotal  = cart.reduce((s, i) => s + parseFloat(i.price) * i.qty, 0);
    const descuento = subtotal * 0.05;
    const envio     = subtotal > 200 ? 0 : 25;
    const impuestos = subtotal * 0.12;
    const total     = subtotal - descuento + envio + impuestos;

    if (summaryContainer) {
      summaryContainer.querySelector('#sum-subtotal').textContent  = `Q${subtotal.toFixed(2)}`;
      summaryContainer.querySelector('#sum-descuento').textContent = `−Q${descuento.toFixed(2)}`;
      summaryContainer.querySelector('#sum-envio').textContent     = envio === 0 ? 'GRATIS 🎉' : `Q${envio.toFixed(2)}`;
      summaryContainer.querySelector('#sum-impuestos').textContent = `Q${impuestos.toFixed(2)}`;
      summaryContainer.querySelector('#sum-total').textContent     = `Q${total.toFixed(2)}`;
    }
  }

  function init() {
    updateBadge();

    /* Delegación de eventos para botones "Agregar al carrito" */
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-add-cart]');
      if (!btn) return;
      const { productId, productName, productPrice, productImage } = btn.dataset;
      addItem(productId, productName, productPrice, productImage);

      /* Micro-animación del botón */
      btn.classList.add('btn-added');
      setTimeout(() => btn.classList.remove('btn-added'), 1200);
    });

    /* Renderizar tabla si estamos en carrito.html */
    renderCartTable();

    /* Botón: vaciar carrito */
    const clearBtn = document.getElementById('btn-clear-cart');
    if (clearBtn) clearBtn.addEventListener('click', clearCart);
  }

  /* API pública para onclick inline */
  return { init, addItem, removeItem, setQty, clearCart };
})();

// Exponer Cart globalmente para uso inline en HTML generado dinámicamente
window.Cart = Cart;


/* ============================================================
   3. TOAST / NOTIFICACIONES
   ============================================================ */

function showToast(message, type = 'success') {
  /* Contenedor de toasts */
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.style.cssText = `
      position: fixed; bottom: 1.5rem; right: 1.5rem;
      display: flex; flex-direction: column; gap: 0.5rem;
      z-index: 9999; pointer-events: none;
    `;
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  const colors = { success: '#1a8c3c', error: '#e74c3c', info: '#3498db' };
  toast.style.cssText = `
    background: ${colors[type] || colors.success};
    color: #fff; padding: 0.75rem 1.25rem; border-radius: 0.75rem;
    font-size: 0.875rem; font-weight: 600; font-family: 'Poppins', sans-serif;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2); max-width: 320px;
    transform: translateX(110%); transition: transform 0.3s ease;
    pointer-events: all;
  `;
  toast.textContent = message;
  container.appendChild(toast);

  /* Animar entrada */
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      toast.style.transform = 'translateX(0)';
    });
  });

  /* Eliminar después de 3 segundos */
  setTimeout(() => {
    toast.style.transform = 'translateX(110%)';
    toast.addEventListener('transitionend', () => toast.remove(), { once: true });
  }, 3000);
}


/* ============================================================
   4. ANIMACIONES DE ENTRADA (IntersectionObserver)
   ============================================================ */

const Animations = (() => {

  function init() {
    if (!('IntersectionObserver' in window)) return;

    const observerOptions = {
      threshold: 0.12,
      rootMargin: '0px 0px -40px 0px',
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          observer.unobserve(entry.target);
        }
      });
    }, observerOptions);

    /* Seleccionar todos los elementos animables */
    const targets = document.querySelectorAll(
      '.product-card, .cat-product-card, .category-card, ' +
      '.promo-card, .testimonial-card, .profile-card, ' +
      '.order-item, .favorite-item'
    );

    targets.forEach((el, i) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(24px)';
      el.style.transition = `opacity 0.5s ease ${i * 0.06}s, transform 0.5s ease ${i * 0.06}s`;
      observer.observe(el);
    });
  }

  return { init };
})();


/* ============================================================
   5. BÚSQUEDA VISUAL (input)
   ============================================================ */

const Search = (() => {

  function init() {
    const searchInput = document.querySelector('.search-box__input');
    const searchBtn   = document.querySelector('.search-box__btn');

    if (!searchInput) return;

    function handleSearch() {
      const query = searchInput.value.trim();
      if (query.length >= 2) {
        showToast(`🔍 Buscando: "${query}"`, 'info');
        searchInput.value = '';
      }
    }

    searchBtn?.addEventListener('click', handleSearch);
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') handleSearch();
    });
  }

  return { init };
})();


/* ============================================================
   6. NEWSLETTER
   ============================================================ */

const Newsletter = (() => {

  function init() {
    const forms = document.querySelectorAll('.newsletter__form, .newsletter-form');
    forms.forEach(form => {
      form.addEventListener('submit', e => {
        e.preventDefault();
        const input = form.querySelector('input[type="email"]');
        if (input && input.value.includes('@')) {
          showToast(`📧 ¡Suscrito! Bienvenido a FreshMart.`, 'success');
          input.value = '';
        } else {
          showToast('Por favor ingresa un correo válido.', 'error');
        }
      });
    });
  }

  return { init };
})();


/* ============================================================
   7. CONTADOR DE ESTADÍSTICAS (animación numérica)
   ============================================================ */

const CounterAnimation = (() => {

  function animateCounter(el) {
    const target = parseInt(el.dataset.target || el.textContent.replace(/\D/g, ''), 10);
    if (!target) return;
    const suffix = el.dataset.suffix || '';
    let start = 0;
    const duration = 1500;
    const step = target / (duration / 16);

    const update = () => {
      start = Math.min(start + step, target);
      el.textContent = Math.floor(start).toLocaleString() + suffix;
      if (start < target) requestAnimationFrame(update);
    };

    requestAnimationFrame(update);
  }

  function init() {
    if (!('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    document.querySelectorAll('[data-counter]').forEach(el => observer.observe(el));
  }

  return { init };
})();


/* ============================================================
   8. BOTÓN SMOOTH SCROLL BACK TO TOP
   ============================================================ */

const BackToTop = (() => {

  function init() {
    const btn = document.createElement('button');
    btn.id = 'back-to-top';
    btn.innerHTML = '↑';
    btn.style.cssText = `
      position: fixed; bottom: 5rem; right: 1.5rem; z-index: 999;
      width: 44px; height: 44px; border-radius: 50%;
      background: var(--color-primary); color: #fff;
      font-size: 1.2rem; font-weight: 700; border: none; cursor: pointer;
      box-shadow: 0 4px 14px rgba(26,140,60,0.4);
      opacity: 0; transform: scale(0.8);
      transition: opacity 0.25s ease, transform 0.25s ease;
      font-family: sans-serif;
    `;
    document.body.appendChild(btn);

    window.addEventListener('scroll', () => {
      const show = window.scrollY > 400;
      btn.style.opacity = show ? '1' : '0';
      btn.style.transform = show ? 'scale(1)' : 'scale(0.8)';
      btn.style.pointerEvents = show ? 'all' : 'none';
    }, { passive: true });

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  return { init };
})();


/* ============================================================
   9. INICIALIZACIÓN GLOBAL
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  Navbar.init();
  Cart.init();
  Animations.init();
  Search.init();
  Newsletter.init();
  CounterAnimation.init();
  BackToTop.init();

  console.info('%c🛒 FreshMart — Sistema inicializado correctamente', 'color: #1a8c3c; font-weight: bold;');
});
