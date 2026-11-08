// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const navMenu   = document.getElementById('navMenu');
if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => navMenu.classList.toggle('open'));
    document.addEventListener('click', e => {
        if (!navToggle.contains(e.target) && !navMenu.contains(e.target)) {
            navMenu.classList.remove('open');
        }
    });
}

// Plans tabs
// document.querySelectorAll('.tab-btn').forEach(btn => {
//     btn.addEventListener('click', () => {
//         document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
//         document.querySelectorAll('.plans-grid').forEach(g => g.style.display = 'none');
//         btn.classList.add('active');
//         const tab = document.getElementById('tab-' + btn.dataset.tab);
//         if (tab) tab.style.display = 'grid';
//     });
// });

// Toast notification — non-blocking replacement for alert()
// function toast(msg, type) {
//     let stack = document.querySelector('.toast-stack');
//     if (!stack) {
//         stack = document.createElement('div');
//         stack.className = 'toast-stack';
//         document.body.appendChild(stack);
//     }
//     const t = document.createElement('div');
//     t.className = 'toast' + (type ? ' toast-' + type : '');
//     t.setAttribute('role', type === 'error' ? 'alert' : 'status');
//     t.textContent = msg;
//     stack.appendChild(t);
//     requestAnimationFrame(() => t.classList.add('show'));
//     setTimeout(() => {
//         t.classList.remove('show');
//         setTimeout(() => t.remove(), 250);
//     }, 3500);
// }
// window.toast = toast;

// Shared cart badge updater (desktop pill + mobile bottom-nav badge)
// function updateCartBadge(count) {
//     if (!(count > 0)) return;
//     let badge = document.querySelector('.cart-count');
//     if (!badge) {
//         const cartBtn = document.querySelector('.cart-btn');
//         if (cartBtn) {
//             badge = document.createElement('span');
//             badge.className = 'cart-count';
//             cartBtn.appendChild(badge);
//         }
//     }
//     if (badge) badge.textContent = count;
//     document.querySelectorAll('.mbn-badge').forEach(el => {
//         el.textContent = count;
//         el.style.display = '';
//     });
// }

// Add to cart (AJAX) — shop index page (.add-to-cart buttons)
// document.querySelectorAll('.add-to-cart').forEach(btn => {
//     btn.addEventListener('click', async () => {
//         const id   = btn.dataset.id;
//         const csrf = btn.dataset.csrf;
//         btn.disabled = true;
//         btn.textContent = 'Adding...';

//         const data = new FormData();
//         data.append('product_id', id);
//         data.append('qty', '1');
//         data.append('csrf', csrf);

//         try {
//             const res  = await fetch('/shop/cart/add', { method: 'POST', body: data });
//             const json = await res.json();
//             if (json.csrf_token) btn.dataset.csrf = json.csrf_token; // token is single-use — refresh it for the next click
//             updateCartBadge(json.count);
//             if (json.warning) toast(json.warning, 'warn');
//             btn.textContent = 'Added!';
//             btn.classList.add('btn-added');
//             setTimeout(() => {
//                 btn.textContent = 'Add to Cart';
//                 btn.classList.remove('btn-added');
//                 btn.disabled = false;
//             }, 1800);
//         } catch {
//             toast('Could not add to cart. Please try again.', 'error');
//             btn.textContent = 'Add to Cart';
//             btn.disabled = false;
//         }
//     });
// });

// Add to cart (AJAX) — product detail page (form submit)
// const cartForm = document.querySelector('.add-to-cart-form');
// if (cartForm) {
//     cartForm.addEventListener('submit', async (e) => {
//         e.preventDefault();
//         const btn      = cartForm.querySelector('button[type="submit"]');
//         const origText = btn.textContent;
//         btn.disabled   = true;
//         btn.textContent = 'Adding...';
//         try {
//             const res  = await fetch('/shop/cart/add', { method: 'POST', body: new FormData(cartForm) });
//             const json = await res.json();
//             if (json.csrf_token) {
//                 const csrfInput = cartForm.querySelector('input[name="csrf"]');
//                 if (csrfInput) csrfInput.value = json.csrf_token; // token is single-use — refresh it for the next submit
//             }
//             updateCartBadge(json.count);
//             if (json.warning) toast(json.warning, 'warn');
//             btn.textContent = 'Added!';
//             btn.classList.add('btn-added');
//             setTimeout(() => {
//                 btn.textContent = origText;
//                 btn.classList.remove('btn-added');
//                 btn.disabled = false;
//             }, 1800);
//         } catch {
//             toast('Could not add to cart. Please try again.', 'error');
//             btn.textContent = origText;
//             btn.disabled = false;
//         }
//     });
// }

// Product gallery thumbnails
const mainImg = document.getElementById('mainProductImg');
if (mainImg) {
    const thumbs = document.querySelectorAll('.product-thumb');
    thumbs.forEach(thumb => {
        thumb.addEventListener('click', () => {
            if (thumb.dataset.src === mainImg.src) return;
            mainImg.style.opacity = '0.4';
            const done = () => { mainImg.style.opacity = '1'; mainImg.removeEventListener('load', done); };
            mainImg.addEventListener('load', done);
            mainImg.src = thumb.dataset.src;
            thumbs.forEach(t => { t.classList.remove('active'); t.removeAttribute('aria-current'); });
            thumb.classList.add('active');
            thumb.setAttribute('aria-current', 'true');
        });
    });
}

// Site dark/light mode toggle
(function(){
    function doToggle(){
        var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('siteTheme', next);
    }
    document.querySelectorAll('#siteThemeToggle,#siteThemeToggleMobile').forEach(function(btn){
        btn.addEventListener('click', doToggle);
    });
})();

// Carousels (shop banner + home hero) — one implementation.
// Respects reduced-motion, pauses on hover/focus/tab-hidden, supports swipe + arrow keys.
function initCarousel(rootId, slideSel, dotSel, prevId, nextId, interval) {
    var root = document.getElementById(rootId);
    if (!root) return;
    var slides = Array.prototype.slice.call(root.querySelectorAll(slideSel));
    var dots   = Array.prototype.slice.call(root.querySelectorAll(dotSel));
    if (slides.length <= 1) return;

    var reduce  = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var current = 0, timer = null, paused = false;

    function render() {
        slides.forEach(function (s, i) {
            s.classList.toggle('active', i === current);
            s.setAttribute('aria-hidden', i === current ? 'false' : 'true');
        });
        dots.forEach(function (d, i) {
            d.classList.toggle('active', i === current);
            if (i === current) d.setAttribute('aria-current', 'true');
            else d.removeAttribute('aria-current');
        });
    }
    function goTo(i) { current = (i + slides.length) % slides.length; render(); }
    function next() { goTo(current + 1); }
    function prev() { goTo(current - 1); }
    function stop()  { if (timer) { clearInterval(timer); timer = null; } }
    function start() { if (reduce || interval <= 0) return; stop(); timer = setInterval(function () { if (!paused) next(); }, interval); }
    function bump()  { stop(); start(); }

    var p = document.getElementById(prevId), n = document.getElementById(nextId);
    if (p) p.addEventListener('click', function () { prev(); bump(); });
    if (n) n.addEventListener('click', function () { next(); bump(); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { goTo(i); bump(); }); });

    root.addEventListener('mouseenter', function () { paused = true; });
    root.addEventListener('mouseleave', function () { paused = false; });
    root.addEventListener('focusin',    function () { paused = true; });
    root.addEventListener('focusout',   function () { paused = false; });
    document.addEventListener('visibilitychange', function () { paused = document.hidden; });

    var x0 = null;
    root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener('touchend', function (e) {
        if (x0 === null) return;
        var dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 40) { dx < 0 ? next() : prev(); bump(); }
        x0 = null;
    }, { passive: true });
    root.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft')  { prev(); bump(); }
        if (e.key === 'ArrowRight') { next(); bump(); }
    });

    render();
    start();
}
initCarousel('shopCarousel', '.carousel-slide', '.carousel-dot', 'carPrev', 'carNext', 5000);
initCarousel('homeCarousel', '.home-slide',     '.hcar-dot',     'homePrev', 'homeNext', 6000);
