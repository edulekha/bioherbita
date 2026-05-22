/* ═══════════════════════════════════════════════════════════════════════
   BioHerbita — Interactive E-Commerce Engine
   ═══════════════════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

    // ── State ──────────────────────────────────────────────────────
    let cart = JSON.parse(localStorage.getItem('bh_cart') || '[]');

    // ── DOM Refs ───────────────────────────────────────────────────
    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

    const header        = $('#site-header');
    const annoBar       = $('#announcement-bar');
    const annoClose     = $('#announcement-close');
    const hamburger     = $('#hamburger');
    const mainNav       = $('#main-nav');

    const cartOverlay   = $('#cart-overlay');
    const cartDrawer    = $('#cart-drawer');
    const cartBody      = $('#cart-body');
    const cartEmpty     = $('#cart-empty');
    const cartBadge     = $('#cart-badge');
    const cartHdrCount  = $('#cart-header-count');
    const subtotalVal   = $('#subtotal-val');
    const totalVal      = $('#total-val');
    const shippingVal   = $('#shipping-val');
    const shippingFill  = $('#shipping-fill');
    const shippingText  = $('#shipping-text');
    const checkoutBtn   = $('#checkout-btn');
    const cartFooter    = $('#cart-footer');

    const videoModal    = $('#video-modal');
    const videoPlayer   = $('#video-player');

    // ── Announcement Bar ──────────────────────────────────────────
    if (annoBar && annoClose) {
        // Position header below announcement
        header.classList.add('has-announcement');
        annoClose.addEventListener('click', () => {
            annoBar.classList.add('hidden');
            header.classList.remove('has-announcement');
        });
    }

    // ── Sticky Header ─────────────────────────────────────────────
    let lastScroll = 0;
    window.addEventListener('scroll', () => {
        const y = window.scrollY;
        if (y > 60) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
        // Hide announcement on scroll
        if (y > 200 && annoBar && !annoBar.classList.contains('hidden')) {
            annoBar.classList.add('hidden');
            header.classList.remove('has-announcement');
        }
        lastScroll = y;
    });

    // ── Mobile Nav ────────────────────────────────────────────────
    hamburger.addEventListener('click', () => {
        hamburger.classList.toggle('active');
        mainNav.classList.toggle('open');
    });
    $$('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            hamburger.classList.remove('active');
            mainNav.classList.remove('open');
        });
    });

    // ── Cart Drawer Open / Close ──────────────────────────────────
    function openCart() {
        cartOverlay.classList.add('open');
        cartDrawer.classList.add('open');
        document.body.style.overflow = 'hidden';
    }
    function closeCart() {
        cartOverlay.classList.remove('open');
        cartDrawer.classList.remove('open');
        document.body.style.overflow = '';
    }

    $('#open-cart').addEventListener('click', openCart);
    $('#cart-close').addEventListener('click', closeCart);
    cartOverlay.addEventListener('click', closeCart);
    $$('.cart-close-link').forEach(el => el.addEventListener('click', closeCart));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeCart(); closeVideo(); } });

    // ── Cart Rendering ────────────────────────────────────────────
    function saveCart() {
        localStorage.setItem('bh_cart', JSON.stringify(cart));
        renderCart();
    }

    function renderCart() {
        // Update badges
        const totalQty = cart.reduce((s, i) => s + i.qty, 0);
        cartBadge.textContent = totalQty;
        cartHdrCount.textContent = `(${totalQty})`;

        // Clear previous items (keep empty state)
        $$('.cart-item', cartBody).forEach(el => el.remove());

        if (cart.length === 0) {
            cartEmpty.style.display = 'flex';
            cartFooter.style.display = 'none';
            return;
        }

        cartEmpty.style.display = 'none';
        cartFooter.style.display = 'block';

        let subtotal = 0;
        cart.forEach((item, idx) => {
            const lineTotal = item.price * item.qty;
            subtotal += lineTotal;

            const el = document.createElement('div');
            el.className = 'cart-item';
            el.dataset.idx = idx;
            el.innerHTML = `
                <div class="ci-img"><img src="${item.img}" alt="${item.name}"></div>
                <div class="ci-info">
                    <div class="ci-name">${item.name}</div>
                    <div class="ci-option">${item.size}</div>
                    <div class="ci-price">₹${item.price} × ${item.qty} = ₹${lineTotal}</div>
                </div>
                <div class="ci-actions">
                    <button class="ci-remove" aria-label="Remove">✕</button>
                    <div class="ci-qty">
                        <button class="qty-btn ci-minus" aria-label="Decrease">−</button>
                        <span class="qty-num">${item.qty}</span>
                        <button class="qty-btn ci-plus" aria-label="Increase">+</button>
                    </div>
                </div>
            `;
            cartBody.appendChild(el);
        });

        // Totals
        subtotalVal.textContent = subtotal;
        const FREE_THRESHOLD = 999;
        const SHIP_COST = 79;
        if (subtotal >= FREE_THRESHOLD) {
            shippingVal.innerHTML = '<strong style="color:#2D5A45">FREE</strong>';
            shippingFill.style.width = '100%';
            shippingText.innerHTML = '🎉 You unlocked <strong>FREE Shipping!</strong>';
            totalVal.textContent = subtotal;
        } else {
            const remaining = FREE_THRESHOLD - subtotal;
            const pct = Math.min((subtotal / FREE_THRESHOLD) * 100, 100);
            shippingVal.textContent = `₹${SHIP_COST}`;
            shippingFill.style.width = `${pct}%`;
            shippingText.innerHTML = `Add ₹${remaining} more for <strong>FREE Shipping</strong> 🚚`;
            totalVal.textContent = subtotal + SHIP_COST;
        }

        checkoutBtn.disabled = false;
    }

    // Cart item events (delegation)
    cartBody.addEventListener('click', (e) => {
        const item = e.target.closest('.cart-item');
        if (!item) return;
        const idx = parseInt(item.dataset.idx);

        if (e.target.closest('.ci-remove')) {
            cart.splice(idx, 1);
            saveCart();
        } else if (e.target.closest('.ci-minus')) {
            if (cart[idx].qty > 1) cart[idx].qty--;
            else cart.splice(idx, 1);
            saveCart();
        } else if (e.target.closest('.ci-plus')) {
            cart[idx].qty++;
            saveCart();
        }
    });

    // ── Product Cards Logic ───────────────────────────────────────
    $$('.product-card').forEach(card => {
        const basePrice = parseInt(card.dataset.basePrice);
        const priceEl   = $('.price-val', card);
        const qtyEl     = $('.qty-num', card);
        const sizeBtns  = $$('.size-btn', card);
        const addBtn    = $('.btn-add-cart', card);
        let currentAdd  = 0;
        let qty = 1;

        // Size selection
        sizeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                sizeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentAdd = parseInt(btn.dataset.add);
                priceEl.textContent = basePrice + currentAdd;
            });
        });

        // Qty controls
        $('.minus', card).addEventListener('click', () => {
            if (qty > 1) { qty--; qtyEl.textContent = qty; }
        });
        $('.plus', card).addEventListener('click', () => {
            qty++; qtyEl.textContent = qty;
        });

        // Add to cart
        addBtn.addEventListener('click', () => {
            const activeSize = $('.size-btn.active', card);
            const price = basePrice + currentAdd;
            const name  = $('.card-title', card).textContent;
            const size  = activeSize.textContent;
            const img   = ($('.card-img', card)).src;
            const pid   = card.dataset.product;
            const uid   = `${pid}_${activeSize.dataset.add}`;

            const existing = cart.find(i => i.uid === uid);
            if (existing) {
                existing.qty += qty;
            } else {
                cart.push({ uid, pid, name, price, size, img, qty });
            }

            saveCart();
            openCart();

            // Button feedback
            addBtn.classList.add('added');
            setTimeout(() => {
                addBtn.classList.remove('added');
                qty = 1;
                qtyEl.textContent = 1;
            }, 1500);
        });
    });

    // ── Video Modal ───────────────────────────────────────────────
    function openVideo() {
        videoModal.classList.add('open');
        document.body.style.overflow = 'hidden';
        videoPlayer.play();
    }
    function closeVideo() {
        videoModal.classList.remove('open');
        document.body.style.overflow = '';
        videoPlayer.pause();
        videoPlayer.currentTime = 0;
    }

    $('#hero-video-btn').addEventListener('click', openVideo);
    $('#process-video-btn').addEventListener('click', openVideo);
    $('#video-close').addEventListener('click', closeVideo);
    videoModal.addEventListener('click', (e) => { if (e.target === videoModal) closeVideo(); });

    // ── Checkout ──────────────────────────────────────────────────
    checkoutBtn.addEventListener('click', () => {
        if (cart.length === 0) return;
        alert('🙏 Namaste! Thank you for choosing BioHerbita.\n\nThis is a demo checkout. In the live store, you\'d be redirected to secure payment.\n\nYour organic goodness is on its way! 🌿');
        cart = [];
        saveCart();
        closeCart();
    });

    // ── Newsletter Form ──────────────────────────────────────────
    const ctaForm = $('#cta-form');
    const ctaSuccess = $('#cta-success');
    if (ctaForm) {
        ctaForm.addEventListener('submit', (e) => {
            e.preventDefault();
            ctaSuccess.classList.add('show');
            ctaForm.reset();
            setTimeout(() => ctaSuccess.classList.remove('show'), 5000);
        });
    }

    // ── Scroll Reveal Animations ─────────────────────────────────
    const revealEls = $$('.product-card, .value-card, .review-card, .process-step, .sf-item, .story-img-frame, .story-floating-card');
    revealEls.forEach(el => el.classList.add('reveal'));

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach(el => observer.observe(el));

    // Also make process steps visible
    $$('.process-step').forEach(el => {
        el.classList.add('reveal');
        observer.observe(el);
    });

    // ── Init ─────────────────────────────────────────────────────
    renderCart();
});
