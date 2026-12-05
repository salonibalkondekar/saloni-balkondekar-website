// The strip at the foot of the page, drawn as a quiet chart: one route from port to warehouse to farm, and a parcel on it.
// → or space expedites, ← slows, ↓ reroutes the leg it is on. On touch: tap to expedite, tap a node to reroute.
(function () {
    const strip = document.querySelector('.span-strip');
    if (!strip) return;
    const cv = strip.querySelector('canvas'), g = cv.getContext('2d'), read = strip.querySelector('.span-read'), note = strip.querySelector('.span-note');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const H0 = 180, Y = 46, BOW = 34, DAYS = 3.4, TRIP = 18, FAST = 3, SLOW = 0.4, RATE = DAYS / TRIP;
    const INK = 'rgba(236, 229, 212, 0.4)', MUTE = 'rgba(236, 229, 212, 0.2)', RED = '#ec6a4c';
    const NAMES = ['port', 'warehouse', 'farm'];
    let k = 1, dpr = 1, Ww = 0, nodes = [], legs = [], v0 = 1, clock = 0, last = 0, raf = 0, seen = 0, shown = '';
    let m = 1, held = false, left = false, until = -1, slowUntil = -1;
    let leg = 0, path = null, s = 0, alt = null, pending = false, elapsed = 0, landed = -9;
    strip.title = matchMedia('(hover: none)').matches ? '' : '→ expedite · ← slow · ↓ reroute';
    cv.style.maskImage = cv.style.webkitMaskImage = 'linear-gradient(90deg, transparent, #000 4%, #000 96%, transparent)';

    // pencil wobble, keyed to position so a line keeps its shape
    const hash = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    const noise = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1; };
    function curve(a, c, b) {       // a quadratic from a to b through control c, sampled, with running length
        const n = Math.max(6, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)), pts = [], len = [0];
        for (let i = 0; i <= n; i++) {
            const t = i / n, u = 1 - t;
            pts.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
            if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        }
        return { pts, len, L: len[n] };
    }
    function point(p, d) {
        let i = 1;
        while (i < p.len.length - 1 && p.len[i] < d) i++;
        const a = p.pts[i - 1], b = p.pts[i], t = Math.max(0, Math.min(1, (d - p.len[i - 1]) / (p.len[i] - p.len[i - 1] || 1)));
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    function stroke(pts, col, dash) {
        g.beginPath();
        pts.forEach(([x, y]) => g.lineTo(x + 0.5 * noise(x * 0.06 + y * 0.11 + 7), y + 0.5 * noise(x * 0.05 - y * 0.08 + 91)));
        g.setLineDash(dash ? [3 / k, 4 / k] : []);
        g.strokeStyle = col;
        g.stroke();
        g.setLineDash([]);
    }
    const fade = (a, f) => { g.globalAlpha = Math.max(0, Math.min(1, a)); f(); g.globalAlpha = 1; };
    const dot = (x, y, r, col, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = col; g.fill(); } else { g.strokeStyle = col; g.stroke(); } };

    // the delivery estimate: days so far plus what is left at the current pace
    const remaining = () => path ? (path.L - s) / (path.fast || 1) + legs.slice(leg + 1).reduce((a, p) => a + p.L, 0) : 0;
    const estimate = () => elapsed + remaining() / (v0 * m) * RATE;

    function start() {
        leg = 0; path = legs[0]; alt = null; pending = false;
        s = still ? path.L * 0.45 : 0;
        elapsed = s / v0 * RATE;
    }
    function reroute() {
        if (!path) return;
        if ((alt && alt.leg === leg && !alt.gone) || path.L - s < 50) { if (leg < legs.length - 1) pending = true; return; }
        const a = point(path, s), b = path.pts[path.pts.length - 1];
        alt = Object.assign(curve(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - (leg ? 4 : 10)], b), { leg, born: clock, gone: 0, fast: 1.6 });       // the better route is quicker, not just shorter
        path = alt; s = 0;
    }

    function step(dt) {
        clock += dt;
        if (!path) { if (clock - landed > 1.6) start(); else return; }
        const want = left || clock < slowUntil ? SLOW : held || clock < until ? FAST : 1;
        m += (want - m) * (1 - Math.exp(-dt / (want > m ? 0.12 : 0.3)));
        if (Math.abs(m - want) < 0.003) m = want;
        s += v0 * m * (path.fast || 1) * dt;
        elapsed += dt * RATE;
        if (s < path.L) return;
        if (alt && alt.leg === leg) alt.gone = clock;
        if (leg === legs.length - 1) { show(elapsed); landed = clock; path = null; return; }
        s -= path.L; path = legs[++leg];
        if (pending) { pending = false; reroute(); }
    }
    function show(d) { const t = 'lead time ' + d.toFixed(1) + ' days'; if (t !== shown) read.textContent = shown = t; }

    function draw() {
        g.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
        g.clearRect(0, 0, Ww, H0);
        g.lineWidth = 1.1 / k;
        g.lineJoin = g.lineCap = 'round';
        legs.forEach(p => stroke(p.pts, MUTE));
        if (alt) {
            const a = Math.min(1, (clock - alt.born) / 0.35) * (alt.gone ? 1 - (clock - alt.gone) / 1.2 : 1);
            if (a > 0) fade(a, () => stroke(alt.pts, RED, true)); else if (alt.gone) alt = null;
        }
        const e = Math.max(0, (m - 1) / (FAST - 1));
        if (path && e > 0.02) {         // a faint trail when expedited
            const tail = [];
            for (let d = Math.max(0, s - 90 * e); d < s; d += 5) tail.push(point(path, d));
            tail.push(point(path, s));
            fade(0.45 * e, () => stroke(tail, RED));
        }
        g.font = 10 / k + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
        g.textBaseline = 'top';
        nodes.forEach(([x, y], i) => {
            g.globalCompositeOperation = 'destination-out'; dot(x, y, 3.2, '#000', true); g.globalCompositeOperation = 'source-over';
            dot(x, y, 3.2, INK);
            g.fillStyle = INK;
            g.textAlign = ['left', 'center', 'right'][i];
            g.fillText(NAMES[i], x + [-3.2, 0, 3.2][i], y + 12 / k);
        });
        const t = clock - landed, [fx, fy] = nodes[2];
        if (t < 1.2) fade(1 - t / 1.2, () => dot(fx, fy, 3.2 + t * 14, RED));
        if (path) { const [x, y] = point(path, s); dot(x, y, 2.6, RED, true); show(estimate()); }
        else if (t < 0.5) dot(fx, fy, 2.6, RED, true);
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
        const w = strip.clientWidth, h = strip.clientHeight, r = strip.getBoundingClientRect();
        if (!w || !h) return;
        dpr = Math.min(2, devicePixelRatio || 1);
        k = h / H0;
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        Ww = w / k;
        // port sits under the caption's left edge, farm mirrors it on the right
        const x0 = (note.getBoundingClientRect().left - r.left) / k + 3.2, x2 = Ww - x0, x1 = (x0 + x2) / 2;
        nodes = [[x0, Y], [x1, Y], [x2, Y]];
        const f = path ? s / path.L : 0;
        legs = [curve(nodes[0], [(x0 + x1) / 2, Y + BOW], nodes[1]), curve(nodes[1], [(x1 + x2) / 2, Y - BOW], nodes[2])];
        v0 = (legs[0].L + legs[1].L) / TRIP;
        if (path) { path = legs[leg]; s = f * path.L; alt = null; } else start();
        draw();
    }
    new ResizeObserver(fit).observe(strip);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting ? e.intersectionRatio : 0; run(); }, { threshold: [0, 0.5] }).observe(strip);
    document.addEventListener('visibilitychange', run);
    if (still) return;

    const press = hold => { until = clock + 1.2; slowUntil = -1; if (hold) held = true; };
    strip.addEventListener('pointerdown', e => {
        e.stopPropagation();        // not the start of a selection box (tools.js)
        if (e.button !== 0) return;
        const r = strip.getBoundingClientRect(), x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
        nodes.some(([nx, ny]) => Math.hypot(x - nx, y - ny) < 26) ? reroute() : press(false);
    });
    const KEYS = ['Space', 'ArrowRight', 'ArrowLeft', 'ArrowDown'];
    addEventListener('keydown', e => {
        if (document.documentElement.dataset.view !== 'classic') return;
        if (!KEYS.includes(e.code) || seen < 0.5 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        const f = document.activeElement;
        if (f && f !== document.body && f.closest('input, textarea, select, button, a, [contenteditable], [tabindex]')) return;
        e.preventDefault();
        if (e.repeat) return;
        if (e.code === 'ArrowLeft') { left = true; until = -1; held = false; }
        else if (e.code === 'ArrowDown') reroute();
        else press(true);
    });
    addEventListener('keyup', e => {
        if (e.code === 'Space' || e.code === 'ArrowRight') held = false;
        if (e.code === 'ArrowLeft') left = false;
    });
    addEventListener('blur', () => { held = left = false; });
})();
