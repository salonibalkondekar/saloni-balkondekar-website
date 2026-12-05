// Mouse glow effect (classic view only)
(function () {
    let isMouseMoving = false;
    let mouseTimeout;
    const isClassic = () => document.documentElement.dataset.view === 'classic';

    document.addEventListener('mousemove', function (e) {
        if (!isClassic()) return;
        const x = (e.clientX / window.innerWidth) * 100;
        const y = (e.clientY / window.innerHeight) * 100;

        document.documentElement.style.setProperty('--mouse-x', x + '%');
        document.documentElement.style.setProperty('--mouse-y', y + '%');

        if (!isMouseMoving) {
            isMouseMoving = true;
            document.body.style.setProperty('--glow-opacity', '1');
        }

        clearTimeout(mouseTimeout);
        mouseTimeout = setTimeout(() => {
            isMouseMoving = false;
            document.body.style.setProperty('--glow-opacity', '0');
        }, 2000);
    });

    document.addEventListener('mouseenter', function () {
        if (!isClassic()) return;
        document.body.style.setProperty('--glow-opacity', '1');
    });

    document.addEventListener('mouseleave', function () {
        document.body.style.setProperty('--glow-opacity', '0');
    });

    window.addEventListener('view:change', function (e) {
        if (!e.detail || e.detail.view !== 'classic') {
            isMouseMoving = false;
            clearTimeout(mouseTimeout);
            document.body.style.setProperty('--glow-opacity', '0');
        }
    });
})();
