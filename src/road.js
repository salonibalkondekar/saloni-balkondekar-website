// The road strip at the foot of the page. A little truck carries a parcel from the yellow
// node at the port, through town, to the pink node at the farm: the route in her S mark.
// Space, click or tap to hop over cones, pallets and potholes. A knock costs the parcel.
(function () {
    const strip = document.querySelector('.road-strip');
    if (!strip) return;
    const cv = strip.querySelector('canvas'), g = cv.getContext('2d'), hint = strip.querySelector('.road-hint'), tally = strip.querySelector('.road-count');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (matchMedia('(pointer: coarse)').matches) hint.textContent = 'tap to jump';
    const C = { navy: '#1b3249', red: '#e3292e', yellow: '#f3b72f', orange: '#ee8b2a', cream: '#fbf7ee', shade: '#efe7d8', blue: '#1f78b6', lblue: '#a9d8ea', teal: '#11876f', green: '#4f9442', sea: '#2d7fc1', brown: '#8b5a34', pink: '#fb8ca5', kraft: '#d9a25f' };
    const BOX = [C.red, C.yellow, C.blue, C.teal, C.orange];
    const H = 180, L = 3600, B = 134, G = 157, YN = 330, PN = 3420, SPEED = 170;

    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
    const rect = (c, x, y, w, h, fill, r = 0) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    const dot = (c, x, y, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
    const poly = (c, fill, ...p) => { c.fillStyle = fill; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.fill(); };
    const line = (c, stroke, w, ...p) => { c.strokeStyle = stroke; c.lineWidth = w; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };

    // ---- scenery, painted once into long strips that loop -------------------------------
    const crate = (c, x, y, i) => { rect(c, x, y, 20, 8, BOX[i % 5], 1); line(c, 'rgba(0,0,0,.15)', 1, x + 7, y + 1.5, x + 7, y + 6.5); line(c, 'rgba(0,0,0,.15)', 1, x + 13, y + 1.5, x + 13, y + 6.5); };
    const tree = (c, x, h) => { rect(c, x - 1.2, B - h * 0.45, 2.4, h * 0.45, C.brown); dot(c, x, B - h * 0.62, h * 0.3, C.green); dot(c, x - h * 0.16, B - h * 0.5, h * 0.22, '#5ea34e'); };
    const bush = (c, x, fill) => { dot(c, x, B - 3, 6, fill); dot(c, x + 6, B - 4, 7, fill); dot(c, x + 12, B - 2, 5, fill); };
    const node = (c, x, fill) => { rect(c, x - 1, B - 26, 2, 26, C.navy); dot(c, x, B - 30, 7.5, C.cream); dot(c, x, B - 30, 5.5, fill); };
    const house = (c, x, w, h, wall, roof) => {
        rect(c, x, B - h, w, h, wall);
        poly(c, roof, x - 3, B - h, x + w / 2, B - h - w * 0.42, x + w + 3, B - h);
        rect(c, x + w / 2 - 3, B - 9, 6, 9, C.navy);
        rect(c, x + 4, B - h + 5, 5, 5, C.navy); rect(c, x + w - 9, B - h + 5, 5, 5, C.navy);
    };
    const tower = (c, x, w, h, fill, win) => {
        rect(c, x, B - h, w, h, fill, 1);
        for (let y = B - h + 5; y < B - 6; y += 7) for (let wx = x + 4; wx < x + w - 5; wx += 6) rect(c, wx, y, 3, 3.5, win);
    };
    function mid(c) {
        // ground, road, verge
        rect(c, 0, 118, L, 62, '#6aa84f');
        rect(c, 0, B, L, 28, '#56627a'); rect(c, 0, B, L, 2.5, '#d9d2bf'); rect(c, 0, 162, L, 18, C.green); rect(c, 0, 162, L, 1.5, '#3f7d36');
        for (let x = 10; x < L; x += 44) rect(c, x, 147, 18, 1.8, 'rgba(251,247,238,.7)');
        // the port: a quay of boxes, the crane, a ship at berth, sheds
        rect(c, 0, 118, 1000, 16, '#d9d2bf');
        rect(c, 440, 116, 560, 18, C.sea);
        for (let x = 460; x < 990; x += R(18, 34)) rect(c, x, R(119, 130), R(8, 16), 1.2, 'rgba(255,255,255,.35)');
        for (let x = 30; x < 290; x += 24) for (let y = B - 9, n = R(1, 4) | 0; n--; y -= 8) crate(c, x, y, R(0, 5) | 0);
        node(c, YN, C.yellow);
        const ship = 600;
        for (let x = ship + 50; x < ship + 330; x += 21) for (let y = 104, n = R(1, 3) | 0; n--; y -= 8) crate(c, x, y, R(0, 5) | 0);
        rect(c, ship + 6, 82, 34, 30, C.cream, 1); rect(c, ship + 9, 87, 28, 4, C.navy); rect(c, ship + 26, 70, 9, 12, C.red); rect(c, ship + 26, 70, 9, 3, C.navy);
        poly(c, C.navy, ship, 112, ship + 342, 112, ship + 362, 106, ship + 352, 128, ship + 8, 128);
        rect(c, ship + 5, 124, 348, 4, C.red);
        // ship-to-shore crane: legs, braces, the boom out over the ship, a box on the hook
        const cx = 400;
        for (const lx of [cx, cx + 40]) rect(c, lx, 56, 4, B - 56, C.red);
        line(c, C.red, 2, cx + 2, 70, cx + 42, 100, cx + 2, 130); line(c, C.red, 2, cx + 42, 70, cx + 2, 100, cx + 42, 130);
        rect(c, cx - 50, 54, 280, 5, C.red);
        line(c, C.red, 1.6, cx - 50, 56, cx + 22, 26, cx + 230, 56); rect(c, cx + 18, 24, 8, 32, C.red);
        rect(c, cx - 2, 44, 30, 10, C.cream, 1);
        rect(c, cx + 150, 59, 12, 5, C.navy); line(c, C.navy, 1, cx + 156, 64, cx + 156, 82); crate(c, cx + 146, 82, 1);
        rect(c, 1010, 96, 74, 38, C.shade); poly(c, C.blue, 1006, 96, 1047, 82, 1088, 96); rect(c, 1030, 112, 16, 22, C.navy);
        rect(c, 1100, 104, 60, 30, C.cream); poly(c, C.teal, 1096, 104, 1130, 92, 1164, 104);
        tree(c, 1180, 30);
        // the town
        for (let x = 1215; x < 2380;) {
            const k = rnd();
            if (x > 1880 && x < 1960) {      // the yellow water tower from the painting
                line(c, C.navy, 1.5, 1905, B, 1912, 84, 1919, B); line(c, C.navy, 1.5, 1909, 110, 1915, 110);
                rect(c, 1898, 68, 28, 20, C.yellow, 8); rect(c, 1898, 76, 28, 2, '#e0a020'); poly(c, C.orange, 1896, 71, 1912, 58, 1928, 71);
                x = 1962; continue;
            }
            if (k < 0.4) { const w = R(30, 44) | 0; house(c, x, w, R(17, 24), pick([C.cream, C.shade, '#f6dcc3']), pick([C.red, C.red, C.orange])); x += w + R(8, 16); }
            else if (k < 0.62) { const w = R(22, 32) | 0; tower(c, x, w, R(46, 74), pick([C.navy, C.blue, C.teal]), pick(['#fbf7ee', '#ffd75e', '#a9d8ea'])); x += w + R(4, 10); }
            else if (k < 0.82) { tree(c, x + 8, R(24, 36)); x += R(18, 26); }
            else { bush(c, x, pick([C.pink, C.red, '#5ea34e'])); x += 22; }
        }
        // the fields: wheat, silos, a freight train, the barn, the farm with the pink node
        c.fillStyle = '#86b85a'; c.beginPath(); c.moveTo(2400, 118); c.quadraticCurveTo(2900, 98, 3600, 116); c.lineTo(3600, B); c.lineTo(2400, B); c.fill();
        rect(c, 2400, 120, 1150, 14, '#f0c75e');
        for (let x = 2402; x < 3548; x += 3.2) line(c, rnd() < 0.5 ? '#e0a93a' : '#f7dc8a', 1.1, x, B, x + R(-1.5, 1.5), 118 + R(-3, 2));
        for (const sx of [2470, 2494]) { rect(c, sx, 80, 20, 54, C.shade); dot(c, sx + 10, 80, 10, C.cream); }
        rect(c, 2600, 112, 300, 1.5, C.navy);
        rect(c, 2858, 96, 40, 15, C.red, 2); rect(c, 2876, 88, 18, 9, C.navy, 1);
        for (let x = 2610; x < 2850; x += 24) { rect(c, x, 107, 22, 4, C.navy); crate(c, x + 1, 99, R(0, 5) | 0); }
        rect(c, 3010, 98, 52, 36, C.red); poly(c, '#b51f24', 3005, 98, 3036, 78, 3067, 98); rect(c, 3027, 112, 18, 22, C.cream); line(c, C.red, 1.5, 3027, 112, 3045, 134);
        tree(c, 3110, 34); tree(c, 3300, 30);
        house(c, 3360, 46, 24, C.cream, C.red); node(c, PN, C.pink);
        tree(c, 3480, 36); bush(c, 3530, C.pink);
        // flowers on the verge, thickest in the fields
        for (let x = 4; x < L; x += R(8, 22)) if (x > 2380 || rnd() < 0.3) {
            const y = R(167, 175); line(c, '#2f6d2a', 1, x, y, x, 180);
            dot(c, x, y, 2.6, pick([C.red, C.pink, C.cream, C.yellow])); dot(c, x, y, 1, C.yellow);
        }
    }
    // flecks of paint, light and dark, the tooth the painting has
    function grain(c, len) {
        for (let i = len * 0.9; i--;) { c.globalAlpha = 0.18; dot(c, R(0, len), R(98, H), R(0.4, 1), rnd() < 0.6 ? '#fff' : '#2a1c10'); }
        c.globalAlpha = 1;
    }
    function far(c) {
        c.fillStyle = '#a9cce3'; c.beginPath(); c.moveTo(0, 120);
        for (let x = 0; x <= 1900; x += 190) c.quadraticCurveTo(x + 95, R(98, 110), x + 190, 116);
        c.lineTo(1900, 122); c.lineTo(0, 122); c.fill();
        for (let x = 20; x < 1880; x += R(26, 90)) { const w = R(12, 26), h = R(14, 38); rect(c, x, 120 - h, w, h, rnd() < 0.5 ? '#9cbfd8' : '#b6d3e6'); }
    }
    function clouds(c) {
        for (let x = 60; x < 1450; x += R(260, 420)) {
            const y = R(22, 52), s = R(0.7, 1.2);
            c.fillStyle = C.cream; c.beginPath();
            c.arc(x, y, 12 * s, Math.PI, 0); c.arc(x + 18 * s, y - 6 * s, 15 * s, Math.PI, 0); c.arc(x + 38 * s, y, 11 * s, Math.PI, 0); c.fill();
        }
    }
    const layers = [[mid, L, 1], [far, 1900, 0.35], [clouds, 1500, 0.07]];
    let k = 0, s = 1, Wu = 0, sky;
    function build() {
        seed = 7;
        for (const ly of layers) {
            const o = ly[3] || (ly[3] = document.createElement('canvas'));
            o.width = Math.ceil(ly[1] * k); o.height = Math.ceil(H * k);
            const c = o.getContext('2d'); c.scale(k, k); ly[0](c); if (ly[2] === 1) grain(c, L);
        }
        sky = g.createLinearGradient(0, 0, 0, 120); sky.addColorStop(0, '#86b9e3'); sky.addColorStop(1, '#d6eaf7');
    }
    function size() {
        const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const dpr = Math.min(devicePixelRatio || 1, 3), nk = h / H * dpr;
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        s = h / H; Wu = w / s;
        if (nk !== k) { k = nk; build(); }
        draw();
    }

    // ---- the run --------------------------------------------------------------------------
    let cam = YN - 120, speed = SPEED, y = 0, vy = 0, carry = true, buffered = 0, shake = 0, t = 0, manual = false, count = 0;
    let obs = [], bits = [], next = cam + 700;
    const TX = () => Math.max(60, Wu * 0.16), place = x => Math.round(x * k) / k;

    function jump(user) {
        if (user && !manual) { manual = true; count = 0; hint.classList.add('gone'); }
        if (y > 0) { buffered = 0.12; return; }
        vy = 470; y = 0.01;
    }
    function lose() {
        shake = 0.45; speed = 80;
        if (carry) { carry = false; bits.push({ x: TX() + 8, y: G - 30, vx: -60, vy: 220, r: 0, a: 1, free: true }); }
    }
    function cross(n, a, b) { return Math.floor((b - n) / L) !== Math.floor((a - n) / L); }

    function step(dt) {
        t += dt;
        const tx = TX(), before = cam + tx + 30;
        speed += (SPEED - speed) * Math.min(1, dt * 1.5);
        cam += speed * dt;
        const at = cam + tx + 30;
        if (cross(YN, before, at) && !carry) { carry = true; bits.push({ load: 0 }); }
        if (cross(PN, before, at) && carry) {
            carry = false; bits.push({ x: tx + 8, y: G - 30 - y, deliver: 0, to: at });
            if (manual) { count++; tally.textContent = count + (count > 1 ? ' parcels' : ' parcel') + ' delivered'; tally.classList.add('on'); }
        }
        // jump physics
        if (y > 0) { vy -= 2000 * dt; y += vy * dt; if (y <= 0) { y = 0; vy = 0; if (buffered > 0) jump(); } }
        buffered -= dt; shake -= dt;
        // obstacles: new ones ahead, old ones dropped, keep clear of the two nodes
        while (next < cam + Wu + 60) {
            let p = ((next % L) + L) % L;
            if (Math.abs(p - YN) < 140 || Math.abs(p - PN) < 140) { next += 220; continue; }
            obs.push({ x: next, kind: pick(['cone', 'cone', 'pallet', 'hole']), r: 0, dx: 0 });
            next += R(380, 900);
        }
        obs = obs.filter(o => o.x + o.dx - cam > -60);
        for (const o of obs) {
            const ox = o.x + o.dx - cam, w = o.kind === 'cone' ? 12 : 18, tall = o.kind === 'cone' ? 15 : o.kind === 'pallet' ? 9 : 1, d = ox - tx - 43;
            if (!manual && !o.hit && d > 0 && d < 22 - w / 2) jump();
            if (!o.hit && y < tall && ox < tx + 43 && ox + w > tx + 4) { o.hit = true; if (o.kind !== 'hole') o.spin = 1; lose(); }
            if (o.spin) { o.dx += 120 * dt * o.spin; o.r += 6 * dt * o.spin; o.spin = Math.max(0, o.spin - dt * 1.6); }
        }
        for (const b of bits) {
            if (b.free) { b.vy -= 900 * dt; b.y -= b.vy * dt; b.x += (b.vx - (b.y >= G - 16 ? speed : 0)) * dt; b.r += 5 * dt; if (b.y > G - 16) { b.y = G - 16; b.vy = 0; b.vx = 0; b.r = 0.3; } b.a -= dt * 0.5; }
            if (b.load !== undefined) b.load += dt * 3;
            if (b.deliver !== undefined) b.deliver += dt * 1.8;
        }
        bits = bits.filter(b => (b.a === undefined || b.a > 0) && !(b.load > 1) && !(b.deliver > 1));
    }

    function parcel(x, y0, r = 0, a = 1) {
        g.save(); g.globalAlpha = a; g.translate(x + 10, y0 + 8); g.rotate(r);
        rect(g, -10, -8, 20, 16, C.kraft, 1.5); rect(g, -1.5, -8, 3, 16, '#b98243'); dot(g, 5, -3, 1.6, C.pink);
        g.restore();
    }
    function truck(x) {
        const lift = y + (y === 0 ? Math.sin(t * 22) * 0.35 : 0), jolt = shake > 0 ? Math.sin(t * 60) * 1.6 * shake : 0, b = G - lift;
        g.fillStyle = 'rgba(15,23,42,.22)'; g.beginPath(); g.ellipse(x + 23, G + 1, 23 * (1 - Math.min(y, 60) / 120), 3, 0, 0, 7); g.fill();
        g.save(); g.translate(x, G); g.scale(1.12, 1.12); g.rotate(jolt * 0.01); g.translate(0, -G);
        rect(g, 0, b - 13, 46, 6, C.navy, 2);
        rect(g, 1, b - 16, 29, 4, '#2c4a68', 1);
        rect(g, 29, b - 27, 17, 18, C.yellow, 3); rect(g, 35, b - 24, 9, 7, C.lblue, 1.5); rect(g, 44, b - 14, 3, 3, C.cream, 1);
        let drop = 0;
        for (const p of bits) if (p.load !== undefined) drop = (1 - p.load) * -36;
        if (carry) parcel(5, b - 32 + drop);
        for (const wx of [10, 37]) { dot(g, wx, b - 5, 5.5, '#111827'); dot(g, wx, b - 5, 2, '#d9d2bf'); }
        g.restore();
    }
    function obstacle(o) {
        const x = place(o.x + o.dx - cam);
        if (x > Wu + 30) return;
        if (o.kind === 'hole') { g.fillStyle = '#2b3240'; g.beginPath(); g.ellipse(x + 9, G - 1, 10, 3, 0, 0, 7); g.fill(); return; }
        g.save(); g.translate(x + 6, G); g.rotate(o.r);
        if (o.kind === 'cone') { rect(g, -7, -2, 14, 2, C.orange, 1); poly(g, C.orange, -5, -2, -1.5, -15, 1.5, -15, 5, -2); poly(g, C.cream, -3.6, -6.5, -2.6, -10, 2.6, -10, 3.6, -6.5); }
        else { for (const sy of [-9, -3]) rect(g, -6, sy, 18, 3, '#b07a45'); for (const sx of [-5, 2.5, 9]) rect(g, sx, -6, 3, 6, C.brown); }
        g.restore();
    }
    function draw() {
        if (!k) return;
        const dpr = cv.width / cv.clientWidth;
        g.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
        g.fillStyle = sky; g.fillRect(0, 0, Wu, H);
        dot(g, Wu - 70, 34, 13, '#fbc944'); dot(g, Wu - 70, 34, 9, '#ffd75e');
        for (let i = layers.length; i--;) {
            const [, len, f, img] = layers[i];
            for (let x = place(-(((cam * f) % len) + len) % len); x < Wu; x += len) g.drawImage(img, x, 0, len, H);
        }
        obs.forEach(obstacle);
        const tx = TX();
        for (const b of bits) {
            if (b.free) parcel(b.x, b.y, b.r, Math.max(0, b.a));
            if (b.deliver !== undefined) {
                const e = b.deliver, nx = b.to - cam - 10;
                parcel(b.x + (nx - b.x) * e, b.y + (B - 46 - b.y) * e - Math.sin(e * Math.PI) * 40, 0, 1 - e * e);
            }
        }
        truck(tx);
    }

    let visible = false, room = false, last = 0, raf = 0;
    function frame(now) {
        step(Math.min(0.05, (now - last) / 1000 || 0)); last = now; draw();
        raf = requestAnimationFrame(frame);
    }
    function run() {
        const go = visible && !document.hidden && !still;
        if (go && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
        if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    }
    new ResizeObserver(size).observe(cv);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; room = e.intersectionRatio >= 0.5; run(); }, { threshold: [0, 0.5, 1] }).observe(strip);
    document.addEventListener('visibilitychange', run);
    if (still) { hint.remove(); return; }
    strip.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button) return;
        e.stopPropagation();        // not the start of a selection box (tools.js)
        jump(true);
    });
    addEventListener('keydown', e => {
        if (e.code !== 'Space' || !room || !raf || e.ctrlKey || e.metaKey || e.altKey) return;
        const el = document.activeElement;
        if (el && el !== document.body && el.closest('input, textarea, select, button, a, [contenteditable]')) return;
        e.preventDefault();
        if (!e.repeat) jump(true);
    });
})();
