// Small delights, all skipped under reduced motion.
(function () {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.documentElement;
    root.classList.add('js');
    requestAnimationFrame(() => requestAnimationFrame(() => document.querySelector('.intro').classList.add('ready')));

    // The S in the opening is a route: a parcel runs it from the yellow node to the pink one, on load and on hover.
    const cap = document.querySelector('.dropcap');
    const route = cap && cap.querySelector('.dc-route'), parcel = cap && cap.querySelector('.dc-parcel');
    let running = false;
    function deliver() {
        if (running || !route) return;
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
    if (cap) { setTimeout(deliver, 500); cap.addEventListener('pointerenter', deliver); }

    // Project stacks lean a little toward the cursor.
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
        document.querySelectorAll('.project a').forEach(a => {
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
    const signature = document.querySelector('.signature');
    if (signature && 'IntersectionObserver' in window) {
        new IntersectionObserver((entries, observer) => {
            if (!entries[0].isIntersecting) return;
            signature.classList.add('drawn');
            observer.disconnect();
        }, { threshold: 0.6 }).observe(signature);
        signature.addEventListener('pointerenter', () => {
            if (!signature.classList.contains('drawn') || signature.getAnimations({ subtree: true }).length) return;
            signature.classList.remove('drawn');
            void signature.getBoundingClientRect();
            signature.classList.add('drawn');
        });
    }
})();
