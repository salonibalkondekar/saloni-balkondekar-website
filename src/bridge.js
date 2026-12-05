// The strip at the foot of the page: a pencil sketch of a suspension bridge over water, drawn on a
// drawing sheet, scrolling past for ever. A small truck carries a parcel across the deck; space, a
// click or a tap hops it over the cones and crates. A bump only knocks the obstacle over.
(function () {
    const strip = document.querySelector('.span-strip');
    if (!strip) return;
    const cv = strip.querySelector('canvas'), g = cv.getContext('2d'), hint = strip.querySelector('.span-hint');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // design units: the strip is drawn 190 tall and scaled to fit
    const H0 = 190, DECK = 100, DECKB = 107, WATER = 146, TOP = 30, SAG = 88, L = 560, SPEED = 100;
    const BG = '#0f172a', INK = 'rgba(236, 229, 212, 0.82)', FAINT = 'rgba(236, 229, 212, 0.36)', DIM = 'rgba(236, 229, 212, 0.3)';
    const RED = '#ec6a4c', YEL = '#f3b72f', PINK = '#fb8ca5';
    let k = 1, dpr = 1, Ww = 0, dist = 0, clock = 0, last = 0, raf = 0, seen = 0;
    let y = 0, vy = 0, buffered = -1, landed = -1, touched = false, next = 0;
    const obs = [], boats = [];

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
        if (fill) { g.fillStyle = fill === true ? BG : fill; g.fill(); }
        g.strokeStyle = col;
        g.stroke();
    }
    const box = (x, t, w, h, col, fill = true) => line([[x, t], [x + w, t], [x + w, t + h], [x, t + h]], col, fill);
    const ring = (cx, cy, r, col, fill = true) => line(Array.from({ length: 12 }, (_, i) => [cx + r * Math.cos(i * Math.PI / 6), cy + r * Math.sin(i * Math.PI / 6)]), col, fill);
    const along = (from, to, step, f) => { const p = []; for (let x = from; x < to + step; x += step) p.push([Math.min(x, to), f(Math.min(x, to))]); return p; };
    const cable = x => { const t = (((x % L) + L) % L) / L; return TOP + (SAG - TOP) * (1 - (2 * t - 1) ** 2); };
    const hill = x => WATER - Math.max(0, 26 * Math.sin(x / 230) + 12 * Math.sin(x / 89 + 1.7) + 5 * Math.sin(x / 37 + 0.3) - 6);
    const wave = (x, wy, w) => line([0, 0.25, 0.5, 0.75, 1].map(u => [x - w / 2 + u * w, wy - 1.6 * Math.sin(Math.PI * u)]), FAINT);
    function layer(speed, f) { const off = dist * speed; g.save(); g.translate(-off, 0); f(off, off + Ww); g.restore(); }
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
    function cone(x) {
        line([[x - 7, DECK], [x + 7, DECK]], RED);
        line([[x - 5, DECK], [x - 1.3, DECK - 12], [x + 1.3, DECK - 12], [x + 5, DECK]], RED, true);
        line([[x - 3.2, DECK - 6], [x + 3.2, DECK - 6]], RED);
    }
    function crate(x) {
        box(x - 5.5, DECK - 11, 11, 11, INK);
        line([[x - 5.5, DECK - 11], [x + 5.5, DECK]], FAINT); line([[x + 5.5, DECK - 11], [x - 5.5, DECK]], FAINT);
    }
    function truck() {
        box(-1, -11, 27, 3, PINK);
        line([[26, -8], [26, -23], [34, -23], [40, -15], [40, -8]], PINK, true);
        line([[28.5, -20.5], [33.2, -20.5], [37, -15.5], [28.5, -15.5]], PINK, true);
        box(3, -25, 18, 14, YEL);
        line([[12, -25], [12, -11]], YEL);
        const turn = dist / 4;
        [8, 31].forEach(wx => {
            ring(wx, -4, 4, INK);
            line([[wx - 2.2 * Math.cos(turn), -4 - 2.2 * Math.sin(turn)], [wx + 2.2 * Math.cos(turn), -4 + 2.2 * Math.sin(turn)]], FAINT);
        });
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
            obs.forEach(o => {
                const tip = o.hit < 0 ? 0 : Math.min(1, (clock - o.hit) / 0.3);
                g.globalAlpha = o.hit < 0 ? 1 : Math.max(0, 1 - (clock - o.hit - 0.5) / 0.6);
                at(o.x + 6, DECK, () => { g.rotate(tip * Math.PI / 2); g.translate(-o.x - 6, -DECK); (o.cone ? cone : crate)(o.x); });
                g.globalAlpha = 1;
            });
            const tx = a + truckAt();
            if (clock - landed < 0.35) for (let i = 0; i < 3; i++) line([[landed * SPEED + truckAt() - 3 - i * 5 - (clock - landed) * 30, DECK - 1 - i * 1.5], [landed * SPEED + truckAt() - 6 - i * 5 - (clock - landed) * 30, DECK - 1 - i * 1.5]], FAINT);
            at(tx, DECK + y, truck);
        });
        layer(1.25, (a, b) => { for (let i = Math.floor(a / 44) - 1; i * 44 < b + 44; i++) if (hash(i * 2.3 + 9) > 0.5) wave(i * 44 + hash(i * 4.9) * 24, WATER + 24 + hash(i * 6.1) * 14, 7 + hash(i * 3.7) * 8); });
        boats.forEach(o => at(o.x, o.y + Math.sin(clock * 1.7 + o.y) * 0.7, o.f));
    }
    const truckAt = () => Math.max(56, Ww * 0.24);

    function spawn() {
        while (next < dist + Ww + 60) {
            let x = next;
            if (Math.abs(((x % L) + L) % L - L / 2) > L / 2 - 24) x += 40;      // not at a tower
            obs.push({ x, cone: Math.random() < 0.55, hit: -1 });
            if (Math.random() < 0.15) obs.push({ x: x + 20, cone: true, hit: -1 });
            next = x + 300 + Math.random() * 420;
        }
        while (obs.length && obs[0].x < dist - 40) obs.shift();
    }
    function step(dt) {
        clock += dt;
        dist += SPEED * dt;
        spawn();
        const tx = dist + truckAt();
        if (!touched && !y) for (const o of obs) if (o.hit < 0 && o.x - tx - 19 > 0 && o.x - tx - 19 <= 32) jump();
        if (buffered >= 0 && clock - buffered < 0.15 && !y && !vy) { buffered = -1; jump(); }
        if (y < 0 || vy < 0) {
            vy += 950 * dt; y += vy * dt;
            if (y >= 0) { y = 0; vy = 0; landed = clock; }
        }
        for (const o of obs) if (o.hit < 0 && o.x + 3.5 > tx + 4 && o.x - 3.5 < tx + 34 && -y < (o.cone ? 11 : 10)) { o.hit = clock; if (!y) vy = -70; }
        boats.forEach(o => { o.x += (o.v - SPEED * 1.25) * dt; if (o.x < -50) o.x = Ww + 50 + Math.random() * Ww * 0.6; });
    }
    function jump() { if (!y && !vy) vy = -300; else buffered = clock; }
    function press() {
        if (!touched) { touched = true; hint.classList.add('gone'); }
        jump();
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
        if (!Ww) {      // first fit: one obstacle already on screen, boats in the water
            next = (w / k) * 0.62;
            boats.push({ x: (w / k) * 0.5, y: WATER + 18, v: 22, f: sail }, { x: (w / k) * 0.86, y: WATER + 34, v: -12, f: ship });
        }
        Ww = w / k;
        spawn();
        draw();
    }
    new ResizeObserver(fit).observe(strip);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting ? e.intersectionRatio : 0; run(); }, { threshold: [0, 0.5] }).observe(strip);
    document.addEventListener('visibilitychange', run);
    if (still) return;

    hint.textContent = matchMedia('(hover: none)').matches ? 'tap to jump' : 'space to jump';
    strip.addEventListener('pointerdown', e => {
        e.stopPropagation();        // not the start of a selection box (tools.js)
        if (e.button === 0) press();
    });
    addEventListener('keydown', e => {
        if (e.code !== 'Space' || seen < 0.5 || e.ctrlKey || e.metaKey || e.altKey) return;
        const f = document.activeElement;
        if (f && f !== document.body && f.closest('input, textarea, select, button, a, [contenteditable], [tabindex]')) return;
        e.preventDefault();
        if (!e.repeat) press();
    });
})();
