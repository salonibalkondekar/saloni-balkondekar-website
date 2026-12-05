// The strip at the foot of the page: a pencil sketch of a suspension bridge over water, drawn straight
// onto the page, scrolling past for ever. A container train cruises across the deck; space, a click or a
// tap expedites it for a moment, and holding space keeps it at express speed.
(function () {
    const strip = document.querySelector('.span-strip');
    if (!strip) return;
    const cv = strip.querySelector('canvas'), g = cv.getContext('2d'), hint = strip.querySelector('.span-hint');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // design units: the strip is drawn 190 tall and scaled to fit
    const H0 = 190, DECK = 100, DECKB = 107, WATER = 146, TOP = 30, SAG = 88, L = 560, SPEED = 70, FAST = 3.8;
    const INK = 'rgba(236, 229, 212, 0.82)', FAINT = 'rgba(236, 229, 212, 0.36)', DIM = 'rgba(236, 229, 212, 0.3)';
    const RED = '#ec6a4c', YEL = '#f3b72f', PINK = '#fb8ca5';
    let k = 1, dpr = 1, Ww = 0, dist = 0, clock = 0, last = 0, raf = 0, seen = 0;
    let m = 1, held = false, until = -1, touched = false, cur = 0;
    const boats = [], halos = new Map();

    // pencil wobble: smooth noise keyed to a point's position, so each line keeps its shape as it scrolls
    const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
    const noise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1; };
    function trace(pts, close) {
        const n = pts.length, end = close ? n : n - 1;
        g.beginPath();
        for (let s = 0; s < end; s++) {
            const [ax, ay] = pts[s], [bx, by] = pts[(s + 1) % n], steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 9));
            for (let j = s ? 1 : 0; j <= steps; j++) {
                const px = ax + (bx - ax) * j / steps, py = ay + (by - ay) * j / steps;
                g.lineTo(px + 0.6 * noise(px * 0.06 + py * 0.11 + 7), py + 0.6 * noise(px * 0.05 - py * 0.08 + 91));
            }
        }
        if (close) g.closePath();
    }
    function line(pts, col = INK, fill = false) {
        trace(pts, fill);
        if (fill === true) { g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over'; }
        else if (fill) { g.fillStyle = fill; g.fill(); }
        g.strokeStyle = col;
        g.stroke();
    }
    const box = (x, t, w, h, col, fill = true) => line([[x, t], [x + w, t], [x + w, t + h], [x, t + h]], col, fill);
    const ring = (cx, cy, r, col, fill = true) => line(Array.from({ length: 12 }, (_, i) => [cx + r * Math.cos(i * Math.PI / 6), cy + r * Math.sin(i * Math.PI / 6)]), col, fill);
    const along = (from, to, step, f) => { const p = []; for (let x = from; x < to + step; x += step) p.push([Math.min(x, to), f(Math.min(x, to))]); return p; };
    const cable = x => { const t = (((x % L) + L) % L) / L; return TOP + (SAG - TOP) * (1 - (2 * t - 1) ** 2); };
    const hill = x => WATER - Math.max(0, 26 * Math.sin(x / 230) + 12 * Math.sin(x / 89 + 1.7) + 5 * Math.sin(x / 37 + 0.3) - 6);
    // ripples thin out in the bottom-right corner, under the ruler and sound buttons
    const wave = (x, wy, w) => x - cur > Ww - 90 / k && wy > WATER + 12 && hash(x) > 0.2 ? 0 : line([0, 0.25, 0.5, 0.75, 1].map(u => [x - w / 2 + u * w, wy - 1.6 * Math.sin(Math.PI * u)]), FAINT);
    function layer(speed, f) { const off = cur = dist * speed; g.save(); g.translate(-off, 0); f(off, off + Ww); g.restore(); }
    function at(x, yy, f) { g.save(); g.translate(x, yy); f(); g.restore(); }
    // drafting marks are ruled, not sketched
    function rule(pts, dash = []) { g.setLineDash(dash); g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.strokeStyle = DIM; g.stroke(); g.setLineDash([]); }

    function bridge(a, b) {
        for (let n = Math.floor(a / L) - 1; n * L < b + L; n++) {
            const x = n * L;
            rule([[x, 6], [x, H0 - 6]], [12, 3, 2, 3]);
            box(x - 9, DECKB, 18, WATER + 3 - DECKB, INK);
            line([[x - 15, WATER + 3], [x - 11, WATER + 3]], FAINT); line([[x + 11, WATER + 3], [x + 15, WATER + 3]], FAINT);
            line([[x - 6, DECKB], [x - 4, TOP], [x + 4, TOP], [x + 6, DECKB]], RED, true);
            [TOP + 14, TOP + 40, DECK - 16].forEach(h => { const s = 4 + 2 * (h - TOP) / (DECKB - TOP); line([[x - s, h], [x + s, h]], RED); });
            box(x - 5.5, TOP - 4, 11, 4, RED);
            const ends = along(x, x + L, 14, cable);
            line(ends, RED);
            for (let h = x + 14; h < x + L - 8; h += 14) line([[h, cable(h) + 1], [h, DECK]], FAINT);
            ring(x, TOP - 6, 2.4, n % 2 ? PINK : YEL, n % 2 ? PINK : YEL);
            const h = clock - (halos.get(n) ?? -9);
            if (h < 0.8) { g.globalAlpha = 1 - h / 0.8; ring(x, TOP - 6, 3 + h * 16, n % 2 ? PINK : YEL, false); g.globalAlpha = 1; }
            // the span, dimensioned between tower centre lines
            const m = x + L / 2;
            rule([[x, 16], [m - 26, 16]]); rule([[m + 26, 16], [x + L, 16]]);
            rule([[x - 3, 19], [x + 3, 13]]); rule([[x + L - 3, 19], [x + L + 3, 13]]);
            g.fillStyle = DIM; g.font = '8.5px ui-monospace, SFMono-Regular, Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillText('1280 m', m, 16.5);
        }
        line([[a - 10, DECK], [b + 10, DECK], [b + 10, DECKB], [a - 10, DECKB]], INK, true);
        const z = []; for (let x = Math.floor(a / 8) * 8 - 8; x < b + 16; x += 8) z.push([x, x % 16 ? DECKB : DECK]);
        line(z, FAINT);
    }
    // a low intermodal train, origin at the rear coupler: three container flats behind a short locomotive
    function train() {
        [YEL, PINK, INK].forEach((c, i) => {
            const x = i * 30;
            box(x + 1, -6, 28, 2, INK);
            box(x + 2.5, -14.5, 25, 8.5, c);
            [9, 14, 19].forEach(r => line([[x + 2.5 + r, -13], [x + 2.5 + r, -7.5]], FAINT));
            [6, 24].forEach(w => ring(x + w, -2, 1.9, INK));
            line([[x + 29, -5], [x + 31, -5]], INK);
        });
        line([[91, -4], [91, -13], [110, -13], [119, -8.5], [121, -4]], INK, true);
        line([[110, -12], [113, -12], [116.5, -8.5], [110, -8.5]], FAINT);
        line([[92, -8], [108, -8]], YEL);
        [96, 104, 115].forEach(w => ring(w, -2, 1.9, INK));
    }
    const sail = () => {
        line([[-13, -3], [13, -3], [9, 2], [-9, 2]], INK, true);
        line([[0, -3], [0, -28]]);
        line([[1.5, -27], [1.5, -6], [13, -6]], INK, true);
        line([[-1.5, -22], [-1.5, -6], [-10, -6]], INK, true);
        line([[0, -28], [5, -26.5], [0, -25]], PINK, PINK);
    };
    const ship = () => {
        line([[-33, -6], [30, -6], [27, 2], [-28, 2]], INK, true);
        [INK, PINK, YEL, INK].forEach((c, i) => box(-25 + i * 10, -12, 10, 6, c));
        box(18, -17, 10, 11, INK);
        line([[20, -13.5], [26, -13.5]], FAINT);
        box(21, -22, 4, 5, RED);
    };

    function draw() {
        g.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
        g.clearRect(0, 0, Ww, H0);
        g.lineWidth = 1.1 / k;
        g.lineJoin = g.lineCap = 'round';
        layer(0.35, (a, b) => line(along(a - 10, b + 10, 8, hill), FAINT));
        layer(1, (a, b) => {
            line(along(a - 10, b + 10, 12, () => WATER));
            for (let i = Math.floor(a / 38) - 1; i * 38 < b + 38; i++) if (hash(i * 3.1 + 5) > 0.45) wave(i * 38 + hash(i * 7.7) * 20, WATER + 8 + hash(i * 1.3 + 2) * 12, 6 + hash(i * 5.1) * 7);
            bridge(a, b);
            const tx = a + trainAt(), e = Math.max(0, Math.min(1, (m - 1) / (FAST - 1)));
            if (e > 0.02) {     // slipstream off the last container
                g.globalAlpha = e;
                for (let i = 0; i < 4; i++) {
                    const d = (clock * 260 + i * 37) % 70, yy = DECK - 13 + i * 3.2;
                    line([[tx - 4 - d, yy], [tx - 14 - d - 6 * hash(i), yy]], FAINT);
                }
                g.globalAlpha = 1;
            }
            at(tx, DECK, train);
        });
        layer(1.25, (a, b) => { for (let i = Math.floor(a / 44) - 1; i * 44 < b + 44; i++) if (hash(i * 2.3 + 9) > 0.5) wave(i * 44 + hash(i * 4.9) * 24, WATER + 24 + hash(i * 6.1) * 14, 7 + hash(i * 3.7) * 8); });
        boats.forEach(o => at(o.x, o.y + Math.sin(clock * 1.7 + o.y) * 0.7, o.f));
        const e = (m - 1) / (FAST - 1);
        if (e > 0.02) {
            g.globalAlpha = Math.min(1, e * 3); g.fillStyle = DIM; g.font = '8.5px ui-monospace, SFMono-Regular, Menlo, monospace'; g.textAlign = 'center';
            g.fillText(Math.round(60 + 160 * e) + ' km/h', trainAt() + 61, 7);
            g.globalAlpha = 1;
        }
    }
    // the train's rear on screen: cruising it holds its place; expedited it noses up to 28 units ahead
    const trainAt = () => Math.max(40, Ww * 0.22) + 28 * Math.max(0, (m - 1) / (FAST - 1));

    function step(dt) {
        clock += dt;
        const want = held || clock < until ? FAST : 1;
        m += (want - m) * (1 - Math.exp(-dt / (want > m ? 0.07 : 0.15)));     // crisp kick, exponential coast
        if (Math.abs(m - want) < 0.003) m = want;
        dist += SPEED * m * dt;
        const nose = (dist + trainAt() + 121) / L, n = Math.round(nose);
        if (m > 2.5 && Math.abs(nose - n) * L < 8 && !halos.has(n)) halos.set(n, clock);
        for (const [h, t] of halos) if (clock - t > 2) halos.delete(h);
        boats.forEach(o => { o.x += (o.v - SPEED * m * 1.25) * dt; if (o.x < -50) o.x = Ww + 50 + Math.random() * Ww * 0.6; });
    }
    function press(hold) {
        if (!touched) { touched = true; hint.classList.add('gone'); }
        until = clock + 1.2;
        if (hold) held = true;
    }

    function tick(now) {
        step(Math.min(0.05, (now - last) / 1000));
        last = now;
        draw();
        raf = requestAnimationFrame(tick);
    }
    function run() {
        const go = seen > 0 && !document.hidden && !still;
        if (go && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
        if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    function fit() {
        const w = strip.clientWidth, h = strip.clientHeight;
        dpr = Math.min(2, devicePixelRatio || 1);
        k = h / H0;
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        if (!Ww) {      // first fit: boats in the water
            boats.push({ x: (w / k) * 0.5, y: WATER + 18, v: 22, f: sail }, { x: (w / k) * 0.86, y: WATER + 34, v: -12, f: ship });
        }
        Ww = w / k;
        draw();
    }
    new ResizeObserver(fit).observe(strip);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting ? e.intersectionRatio : 0; run(); }, { threshold: [0, 0.5] }).observe(strip);
    document.addEventListener('visibilitychange', run);
    if (still) return;

    hint.textContent = matchMedia('(hover: none)').matches ? 'tap to expedite' : 'hold space to expedite';
    strip.addEventListener('pointerdown', e => {
        e.stopPropagation();        // not the start of a selection box (tools.js)
        if (e.button === 0) press(false);
    });
    addEventListener('keydown', e => {
        if (e.code !== 'Space' || seen < 0.5 || e.ctrlKey || e.metaKey || e.altKey) return;
        const f = document.activeElement;
        if (f && f !== document.body && f.closest('input, textarea, select, button, a, [contenteditable], [tabindex]')) return;
        e.preventDefault();
        if (!e.repeat) press(true);
    });
    addEventListener('keyup', e => { if (e.code === 'Space') held = false; });      // a quick tap still gets its full burst
    addEventListener('blur', () => { held = false; });
})();
