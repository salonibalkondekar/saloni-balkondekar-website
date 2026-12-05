// Small delights for the Minimal view, plus the bloom reverse trigger back to the painting.
(function () {
    const view = document.getElementById('view-minimal');
    if (!view) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    if (!still) root.classList.add('js');

    const intro = view.querySelector('.intro');
    const cap = view.querySelector('.dropcap');
    const route = cap && cap.querySelector('.dc-route');
    const parcel = cap && cap.querySelector('.dc-parcel');
    const bloom = cap && cap.querySelector('.dc-bloom');
    const signature = view.querySelector('.signature');

    let running = false;
    function deliver() {
        if (still || running || !route || !parcel || root.dataset.view !== 'minimal') return;
        running = true;
        const L = route.getTotalLength(), t0 = performance.now(), T = 1500;
        (function step(now) {
            const t = Math.min(1, (now - t0) / T), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            const p = route.getPointAtLength(e * L);
            parcel.setAttribute('cx', p.x);
            parcel.setAttribute('cy', p.y);
            if (t < 1) requestAnimationFrame(step); else running = false;
        })(t0);
    }

    if (!still && cap) {
        if (root.dataset.view === 'minimal') setTimeout(deliver, 500);
        cap.addEventListener('pointerenter', deliver);
    }

    if (!still && intro && root.dataset.view === 'minimal') {
        requestAnimationFrame(() => requestAnimationFrame(() => intro.classList.add('ready')));
    }

    // Reverse creative trigger: clicking the little orange flower beside the S reassembles the painting.
    if (bloom) {
        const triggerBack = e => {
            e.preventDefault();
            e.stopPropagation();
            if (!window.switchView) return;
            const r = bloom.getBoundingClientRect();
            const x = e.clientX || (r.left + r.width / 2);
            const y = e.clientY || (r.top + r.height / 2);
            window.switchView('classic', { x, y });
        };
        bloom.addEventListener('click', triggerBack);
        bloom.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') triggerBack(e);
        });
    }

    // Project stacks lean a little toward the cursor.
    if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) {
        view.querySelectorAll('.project a').forEach(a => {
            const stack = a.querySelector('.stack');
            a.addEventListener('pointermove', e => {
                const r = stack.getBoundingClientRect();
                const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
                stack.style.setProperty('--ry', (Math.max(-0.5, Math.min(0.5, x)) * 14).toFixed(2) + 'deg');
                stack.style.setProperty('--rx', (Math.max(-0.5, Math.min(0.5, y)) * -10).toFixed(2) + 'deg');
            });
            a.addEventListener('pointerleave', () => { stack.style.removeProperty('--rx'); stack.style.removeProperty('--ry'); });
        });
    }

    // The signature writes itself when it scrolls into view, and again on hover.
    let sigObserver = null;
    function initSignatureObserver() {
        if (sigObserver) { sigObserver.disconnect(); sigObserver = null; }
        if (still || !signature || !('IntersectionObserver' in window) || signature.classList.contains('drawn')) return;
        sigObserver = new IntersectionObserver(entries => {
            if (!entries[0].isIntersecting || root.dataset.view !== 'minimal') return;
            signature.classList.add('drawn');
            sigObserver.disconnect();
            sigObserver = null;
        }, { threshold: 0.6 });
        sigObserver.observe(signature);
    }
    if (!still && signature) {
        initSignatureObserver();
        signature.addEventListener('pointerenter', () => {
            if (!signature.classList.contains('drawn') || signature.getAnimations({ subtree: true }).length) return;
            signature.classList.remove('drawn');
            void signature.getBoundingClientRect();
            signature.classList.add('drawn');
        });
    }

    // Called by view.js whenever entering Minimal view
    window.onMinimalEnter = function () {
        if (intro) {
            intro.classList.remove('ready');
            if (!still) requestAnimationFrame(() => requestAnimationFrame(() => intro.classList.add('ready')));
            else intro.classList.add('ready');
        }
        if (signature) {
            signature.classList.remove('drawn');
            initSignatureObserver();
        }
        if (!still && cap) setTimeout(deliver, 380);
    };
})();
