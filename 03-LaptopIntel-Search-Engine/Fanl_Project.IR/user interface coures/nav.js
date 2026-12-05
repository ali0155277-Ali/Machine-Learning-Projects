/* ══════════════════════════════════════════════════
   nav.js — Navbar controller
   - Scroll-aware glass effect
   - Mobile hamburger toggle
   - Page transition: fade to page2.html
══════════════════════════════════════════════════ */

(function () {
    'use strict';

    const navbar       = document.getElementById('navbar');
    const hamburger    = document.getElementById('navHamburger');
    const mobileMenu   = document.getElementById('navMobileMenu');
    const ctaBtn       = document.getElementById('goToPage2Btn');
    const ctaMobile    = document.getElementById('goToPage2Mobile');
    const transition   = document.getElementById('pageTransition');

    /* ── 1. Scroll → darker navbar ── */
    const onScroll = () => {
        if (!navbar) return;
        navbar.classList.toggle('scrolled', window.scrollY > 20);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ── 2. Mobile hamburger ── */
    if (hamburger && mobileMenu) {
        hamburger.addEventListener('click', () => {
            const isOpen = hamburger.classList.toggle('open');
            mobileMenu.classList.toggle('open', isOpen);
            hamburger.setAttribute('aria-expanded', isOpen);
        });

        // Close menu when a mobile link is tapped
        mobileMenu.querySelectorAll('.nav-mobile-link').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('open');
                mobileMenu.classList.remove('open');
                hamburger.setAttribute('aria-expanded', false);
            });
        });
    }

    /* ── 3. Page transition helper ── */
    function navigateTo(url) {
        if (!transition) { window.location.href = url; return; }

        // Fade overlay in (covers current page)
        transition.classList.add('fade-out');

        transition.addEventListener('transitionend', () => {
            window.location.href = url;
        }, { once: true });
    }

    /* ── 4. "Go to Page 2" CTA click ── */
    if (ctaBtn)    ctaBtn.addEventListener('click',    () => navigateTo('secodpage.html'));
    if (ctaMobile) ctaMobile.addEventListener('click', () => navigateTo('secodpage.html'));

    /* ── 5. Fade-in on page load ── */
    if (transition) {
        transition.classList.add('fade-out');           // start opaque
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                transition.classList.remove('fade-out'); // fade to clear
            });
        });
    }

})();
