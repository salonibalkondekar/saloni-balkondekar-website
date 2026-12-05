// The strip at the foot of the page: a pencil sketch of a long suspension bridge over open water, scrolling
// past for ever. A container train crosses it and a container ship passes underneath, now and then.
// → or space expedites, ← brakes, ↓ drops a container (onto the ship, if it is there), ↑ sounds the horn.
// On touch: tap to expedite, tap the ship or the train to drop, swipe left to brake.
(function () {
    const strip = document.querySelector('.span-strip');
    if (!strip) return;
    const cv = strip.querySelector('canvas'), g = cv.getContext('2d'), hint = strip.querySelector('.span-hint'), read = strip.querySelector('.span-read');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // design units: the strip is drawn 180 tall and scaled to fit
    const H0 = 180, TOP = 18, DECK = 92, DECKB = 97, WATER = 134, SHIPY = 156, SAG = 70, L = 1150, HANG = 32;
    const SPEED = 70, FAST = 3.8, SLOW = 0.22, GRAV = 520;
    const INK = 'rgba(236, 229, 212, 0.82)', FAINT = 'rgba(236, 229, 212, 0.34)', QUIET = 'rgba(236, 229, 212, 0.16)';
    const RED = '#ec6a4c', YEL = '#f3b72f', PINK = '#fb8ca5', CARGO = [YEL, PINK, INK];
    let k = 1, dpr = 1, Ww = 0, rear = 0, rear0 = 0, dist = 0, clock = 0, last = 0, raf = 0, seen = 0, cur = 0;
    let m = 1, shown = '', held = false, left = false, until = -1, slowUntil = -1, touched = false;
    let lastDrop = -9, horned = -9, delivered = 0, ship = null;
    const slots = [-9, -9, -9], falling = [], splashes = [], floats = [], halos = new Map();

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
    const ring = (cx, cy, r, col, fill = true, sq = 1) => line(Array.from({ length: 14 }, (_, i) => [cx + r * Math.cos(i * Math.PI / 7), cy + sq * r * Math.sin(i * Math.PI / 7)]), col, fill);
    const arc = (cx, cy, r, a, b, col) => line(Array.from({ length: 6 }, (_, i) => [cx + r * Math.cos(a + (b - a) * i / 5), cy + r * Math.sin(a + (b - a) * i / 5)]), col);
    const along = (from, to, step, f) => { const p = []; for (let x = from; x < to + step; x += step) p.push([Math.min(x, to), f(Math.min(x, to))]); return p; };
    const cable = x => { const t = (((x % L) + L) % L) / L; return TOP + (SAG - TOP) * (1 - (2 * t - 1) ** 2); };
    const hill = x => WATER - Math.max(0, 18 * Math.sin(x / 260) + 8 * Math.sin(x / 97 + 1.7) - 7);
    // a ripple now and then; none in the bottom-right corner, under the ruler and sound buttons
    const wave = (x, wy, w) => x - cur > Ww - 110 / k && wy > WATER + 10 ? 0 : line([0, 0.25, 0.5, 0.75, 1].map(u => [x - w / 2 + u * w, wy - 1.5 * Math.sin(Math.PI * u)]), QUIET);
    function layer(speed, f) { const off = cur = dist * speed; g.save(); g.translate(-off, 0); f(off, off + Ww); g.restore(); }
    function at(x, yy, f) { g.save(); g.translate(x, yy); f(); g.restore(); }
    const fade = (a, f) => { g.globalAlpha = Math.max(0, Math.min(1, a)); f(); g.globalAlpha = 1; };

    function bridge(a, b) {
        for (let n = Math.floor(a / L) - 1; n * L < b + L; n++) {
            const x = n * L, c = n % 2 ? PINK : YEL;
            box(x - 9, DECKB, 18, WATER + 2 - DECKB, INK);
            line([[x - 6, DECKB], [x - 4, TOP], [x + 4, TOP], [x + 6, DECKB]], RED, true);
            [TOP + 22, DECK - 18].forEach(h => line([[x - 5, h], [x + 5, h]], RED));
            line(along(x, x + L, 16, cable), RED);
            for (let h = x + HANG; h < x + L - 16; h += HANG) line([[h, cable(h) + 1], [h, DECK]], QUIET);
            ring(x, TOP - 5, 2.2, c, c);
            const t = clock - (halos.get(n) ?? -9);
            if (t < 0.8) fade(1 - t / 0.8, () => ring(x, TOP - 5, 3 + t * 16, c, false));
        }
        line([[a - 10, DECK], [b + 10, DECK], [b + 10, DECKB], [a - 10, DECKB]], INK, true);
        for (let x = Math.ceil(a / HANG) * HANG; x < b; x += HANG) line([[x, DECK + 1], [x, DECKB - 1]], QUIET);
    }
    // a low intermodal train, origin at the rear coupler: three container flats behind a short locomotive
    const CAR = 30, NOSE = 121, WHEELS = [6, 24, 36, 54, 66, 84, 96, 104, 115];
    function train() {
        CARGO.forEach((c, i) => {
            const x = i * CAR;
            box(x + 1, -6, 28, 2, INK);
            if (slots[i] !== null) fade((clock - slots[i]) / 0.3, () => {
                box(x + 2.5, -14.5, 25, 8.5, c);
                [9, 14, 19].forEach(r => line([[x + 2.5 + r, -13], [x + 2.5 + r, -7.5]], FAINT));
            });
            else line([[x + 4, -7.5], [x + 4, -9]], QUIET), line([[x + 26, -7.5], [x + 26, -9]], QUIET);     // an empty slot, just its two pins
            line([[x + 29, -5], [x + 31, -5]], INK);
        });
        line([[91, -4], [91, -13], [110, -13], [119, -8.5], [NOSE, -4]], INK, true);
        line([[110, -12], [113, -12], [116.5, -8.5], [110, -8.5]], FAINT);
        line([[92, -8], [108, -8]], YEL);
        WHEELS.forEach(w => ring(w, -2, 1.9, INK));
        const brake = Math.min(1, (m - SLOW) * 4);
        if ((left || clock < slowUntil) && brake > 0) fade(brake, () => [6, 36, 66, 96, 115].forEach((w, i) => {
            const s = hash(Math.floor(clock * 24) + i * 13);       // sparks flicker, a few at a time
            if (s > 0.25) line([[w - 1, 0], [w - 6 - 7 * s, -2 - 4 * hash(s * 9)]], YEL), line([[w, 0.5], [w - 5 - 4 * s, 0.5]], YEL);
            if (i === 4) line([[NOSE + 3, -2], [NOSE + 8, -3]], FAINT), line([[NOSE + 3, 0.5], [NOSE + 9, 0.5]], FAINT);
        }));
        const h = clock - horned;
        if (h < 0.7) fade(1 - h / 0.7, () => [5, 9].forEach(r => arc(NOSE - 4, -12, r + h * 10, -1.25, -0.25, INK)));
    }
    function boat() {
        line([[-58, -9], [44, -7], [40, 3], [-50, 3]], INK, true);
        box(26, -27, 14, 20, INK);
        line([[29, -21], [37, -21]], FAINT);
        box(31, -33, 5, 6, RED);
        ship.cargo.forEach(c => {
            const t = clock - c.t, bump = t < 0.6 ? -4 * Math.abs(Math.sin(t * 11)) * Math.exp(-t * 7) : 0;
            box(c.dx, -7 - 8.5 * (c.lvl + 1) + bump, 25, 8.5, c.c);
            [9, 14, 19].forEach(r => line([[c.dx + r, -5.5 - 8.5 * (c.lvl + 1) + bump], [c.dx + r, -8.5 - 8.5 * c.lvl + bump]], FAINT));
        });
    }
    const newShip = x => ({ x, v: -30, kick: -9, cargo: [{ dx: -48, lvl: 0, c: INK, t: -9 }] });

    function draw() {
        g.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
        g.clearRect(0, 0, Ww, H0);
        g.lineWidth = 1.1 / k;
        g.lineJoin = g.lineCap = 'round';
        g.font = '10px ui-monospace, Menlo, monospace';
        layer(0.35, (a, b) => line(along(a - 10, b + 10, 8, hill), QUIET));
        layer(1, (a, b) => {
            line(along(a - 10, b + 10, 12, () => WATER));
            for (let i = Math.floor(a / 90) - 1; i * 90 < b + 90; i++) if (hash(i * 3.1 + 5) > 0.55) wave(i * 90 + hash(i * 7.7) * 40, WATER + 8 + hash(i * 1.3 + 2) * 30, 7 + hash(i * 5.1) * 7);
            bridge(a, b);
        });
        const e = Math.max(0, (m - 1) / (FAST - 1));
        if (e > 0.02) fade(e, () => { for (let i = 0; i < 3; i++) {     // slipstream off the last container
            const d = (clock * 260 + i * 37) % 70, yy = DECK - 12 + i * 3.5;
            line([[rear - 4 - d, yy], [rear - 14 - d - 6 * hash(i), yy]], FAINT);
        } });
        at(trainX(), DECK, train);
        falling.forEach(f => box(f.x, f.y, 25, 8.5, f.c));
        at(ship.x, SHIPY + Math.sin(clock * 1.6) * 0.6 + 1.5 * Math.exp(-(clock - ship.kick) * 6), boat);
        splashes.forEach(s => {
            const t = clock - s.t;
            fade(1 - t / 1.4, () => {
                [0, 0.25].forEach(d => t > d && ring(s.x, SHIPY + 2, 6 + (t - d) * 34, FAINT, false, 0.2));
                if (t < 0.45) [-1, -0.4, 0.4, 1].forEach(u => line([[s.x + u * 4, SHIPY - 2 - t * 20], [s.x + u * (6 + t * 18), SHIPY - 6 - t * 30 + t * t * 60]], INK));
            });
        });
        floats.forEach(f => { const t = clock - f.t; fade(1.4 - t, () => { g.fillStyle = YEL; g.fillText('+1', ship.x + f.dx, SHIPY - 40 - t * 14); }); });
        const v = Math.round(m < 1 ? 60 * m : 60 + 160 * e) + ' km/h';
        if (v !== shown) read.textContent = '1280 m span · ' + (shown = v);
    }
    // the train's rear on screen: it holds its place, nosing a little ahead when expedited
    const trainX = () => (rear = rear0 + 28 * Math.max(0, (m - 1) / (FAST - 1)));

    function step(dt) {
        clock += dt;
        const want = left || clock < slowUntil ? SLOW : held || clock < until ? FAST : 1;
        m += (want - m) * (1 - Math.exp(-dt / (want > m ? (want > 1 ? 0.07 : 0.4) : (want < 1 ? 0.22 : 0.15))));
        if (Math.abs(m - want) < 0.003) m = want;
        const moved = SPEED * m * dt, before = Math.floor((dist + rear) / L);
        dist += moved;
        const n = Math.floor((dist + rear) / L);        // the rear has passed a tower: the flats are loaded again
        if (n > before && slots.includes(null)) { slots.forEach((s, i) => s === null && (slots[i] = clock)); halos.set(n, clock); }
        if (clock - lastDrop > 4) slots.forEach((s, i) => s === null && (slots[i] = clock));
        const nose = (dist + rear + NOSE) / L, t = Math.round(nose);
        if (m > 2.5 && Math.abs(nose - t) * L < 8 && !halos.has(t)) halos.set(t, clock);
        for (const [h, s] of halos) if (clock - s > 2) halos.delete(h);
        ship.x += (ship.v - SPEED * m) * dt;
        if (ship.x < -80) ship = newShip(Ww + 80 + Math.random() * Ww * 0.25);
        for (let i = falling.length; i--;) {
            const f = falling[i], y0 = f.y + 8.5;
            f.vy += GRAV * dt; f.y += f.vy * dt;
            const dx = Math.max(-48, Math.min(-1, f.x - ship.x)), mid = f.x + 12.5 - ship.x;
            const lvl = ship.cargo.filter(c => Math.abs(c.dx - dx) < 22).length, top = SHIPY - 7 - 8.5 * lvl;
            if (mid > -44 && mid < 20 && y0 <= top && f.y + 8.5 >= top && lvl < 3) {
                ship.cargo.push({ dx, lvl, c: f.c, t: clock }); ship.kick = clock;
                floats.push({ dx: dx + 6, t: clock });
                hint.textContent = ++delivered + (delivered > 1 ? ' containers' : ' container') + ' delivered';
                hint.classList.remove('gone');
                sound('pop', { rate: 0.75, vol: 0.5 });
                falling.splice(i, 1);
            } else if (f.y + 8.5 >= SHIPY + 2) { splashes.push({ x: f.x + 12.5, t: clock }); falling.splice(i, 1); }
        }
        splashes.forEach(s => s.x -= moved);
        while (splashes[0] && clock - splashes[0].t > 1.4) splashes.shift();
        while (floats[0] && clock - floats[0].t > 1.4) floats.shift();
    }
    const sound = (name, o) => window.playSound && window.playSound(name, o);
    function use() { if (!touched) { touched = true; hint.classList.add('gone'); } }
    function press(hold) { use(); until = clock + 1.2; slowUntil = -1; if (hold) held = true; }
    function drop() {
        use();
        const i = slots.findIndex(s => s !== null);
        if (i < 0 || clock - lastDrop < 0.9) return;
        slots[i] = null; lastDrop = clock;
        falling.push({ x: rear + i * CAR + 2.5, y: DECK - 14.5, vy: 0, c: CARGO[i] });
    }
    function horn() { use(); if (clock - horned > 0.8) { horned = clock; sound('train', { vol: 0.4, rate: 1.1 }); } }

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
        const w = strip.clientWidth, h = strip.clientHeight, col = document.querySelector('.left-section');
        dpr = Math.min(2, devicePixelRatio || 1);
        k = h / H0;
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        Ww = w / k;
        // the locomotive's nose lines up with the right edge of the text column above
        rear0 = Math.min(col ? col.getBoundingClientRect().right / k : Ww, Ww * 0.56) - NOSE;
        ship = ship || newShip(Ww * 0.82);
        trainX();
        draw();
    }
    new ResizeObserver(fit).observe(strip);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting ? e.intersectionRatio : 0; run(); }, { threshold: [0, 0.5] }).observe(strip);
    document.addEventListener('visibilitychange', run);
    if (still) return;

    hint.textContent = matchMedia('(hover: none)').matches ? 'tap to expedite · tap ship to drop' : '→ expedite · ← brake · ↓ drop';
    let down = null;
    strip.addEventListener('pointerdown', e => {
        e.stopPropagation();        // not the start of a selection box (tools.js)
        if (e.button !== 0) return;
        const r = strip.getBoundingClientRect(), x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
        down = { x: e.clientX, y: e.clientY };
        const onShip = Math.abs(x - ship.x + 6) < 70 && y > WATER - 30, onTrain = x > rear - 12 && x < rear + NOSE + 12 && Math.abs(y - DECK + 6) < 24;
        onShip || onTrain ? drop() : press(false);
    });
    strip.addEventListener('pointermove', e => {
        if (!down) return;
        const dx = e.clientX - down.x;
        if (dx < -28 && Math.abs(dx) > Math.abs(e.clientY - down.y)) { until = -1; slowUntil = clock + 1.6; down = null; }
    });
    addEventListener('pointerup', () => { down = null; });
    const KEYS = ['Space', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'];
    addEventListener('keydown', e => {
        if (!KEYS.includes(e.code) || seen < 0.5 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        const f = document.activeElement;
        if (f && f !== document.body && f.closest('input, textarea, select, button, a, [contenteditable], [tabindex]')) return;
        e.preventDefault();
        if (e.repeat) return;
        if (e.code === 'ArrowLeft') { use(); left = true; until = -1; held = false; }
        else if (e.code === 'ArrowDown') drop();
        else if (e.code === 'ArrowUp') horn();
        else press(true);
    });
    addEventListener('keyup', e => {      // a quick tap still gets its full burst
        if (e.code === 'Space' || e.code === 'ArrowRight') held = false;
        if (e.code === 'ArrowLeft') left = false;
    });
    addEventListener('blur', () => { held = left = false; });
})();
