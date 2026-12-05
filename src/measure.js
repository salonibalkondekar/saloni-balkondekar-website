// Measure: point at a heading, paragraph, link, button or the painting and the page is dimensioned
// like a drawing: rulers on the edges, guides off the element's sides, its width and height, and how
// far it sits from the left, right and top of the window. Hold Alt (Option) to look, or switch it on
// with the ruler button. Mouse only.
(function () {
    if (!matchMedia('(pointer: fine)').matches) return;
    const SEL = '#view-classic h1, #view-classic h2, #view-classic h3, #view-classic p, #view-classic a, #view-classic button, #view-classic img, #scene';
    const ACC = 'rgba(96, 165, 250, ', MONO = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    const isClassic = () => document.documentElement.dataset.view === 'classic';
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.className = 'measure';
    cv.setAttribute('aria-hidden', 'true');
    let on = localStorage.getItem('measure') === 'on', alt = false, el = null, px = -1, py = -1, queued = false, W = 0, H = 0;

    const btn = document.createElement('button');
    btn.className = 'measure-toggle';
    btn.title = 'Measure (or hold Alt)';
    btn.setAttribute('aria-label', 'Measure');
    btn.setAttribute('aria-pressed', on);
    btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 15.5 15.5 3.5l5 5-12 12z"/><path d="m7.5 11.5 2 2m1-5 2 2m1-5 2 2"/></svg>';
    btn.addEventListener('click', () => {
        on = !on;
        localStorage.setItem('measure', on ? 'on' : 'off');
        btn.setAttribute('aria-pressed', on);
        paint();
    });
    const tools = document.getElementById('scene-tools');
    const sound = tools ? tools.querySelector('.sound-toggle') : document.querySelector('.sound-toggle');
    sound ? sound.before(btn) : (tools || document.body).append(btn);
    document.body.append(cv);

    function fit() {
        const d = Math.min(2, devicePixelRatio || 1);
        W = document.documentElement.clientWidth; H = innerHeight;
        cv.width = W * d; cv.height = H * d;
        g.setTransform(d, 0, 0, d, 0, 0);
    }
    function paint() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
    const seg = (x1, y1, x2, y2) => { g.moveTo(x1, y1); g.lineTo(x2, y2); };
    function label(text, x, y) {
        g.font = MONO;
        const w = g.measureText(text).width + 8;
        x = Math.max(16, Math.min(W - w - 2, x - w / 2));
        g.fillStyle = 'rgba(15, 23, 42, 0.92)'; g.fillRect(x, y - 7, w, 14);
        g.strokeStyle = ACC + '0.45)'; g.strokeRect(x + 0.5, y - 6.5, w - 1, 13);
        g.fillStyle = ACC + '0.95)'; g.fillText(text, x + 4, y + 0.5);
    }
    // a dimension: the line, a tick across each end, the number in the middle
    function dim(x1, y1, x2, y2, n) {
        if (Math.hypot(x2 - x1, y2 - y1) < 6) return;
        const v = x1 === x2;
        g.beginPath(); g.strokeStyle = ACC + '0.7)';
        seg(x1, y1, x2, y2);
        v ? (seg(x1 - 3, y1, x1 + 3, y1), seg(x2 - 3, y2, x2 + 3, y2)) : (seg(x1, y1 - 3, x1, y1 + 3), seg(x2, y2 - 3, x2, y2 + 3));
        g.stroke();
        label(String(Math.round(n)), (x1 + x2) / 2, (y1 + y2) / 2);
    }

    function draw() {
        queued = false;
        g.clearRect(0, 0, W, H);
        if (!isClassic() || !(on || alt)) return;
        g.lineWidth = 1;
        g.textBaseline = 'middle';
        const r = el && el.isConnected ? el.getBoundingClientRect() : null;
        // rulers along the top and left edges
        g.fillStyle = 'rgba(15, 23, 42, 0.7)'; g.fillRect(0, 0, W, 12); g.fillRect(0, 12, 12, H);
        g.beginPath(); g.strokeStyle = ACC + '0.45)';
        for (let x = 0; x < W; x += 10) seg(x + 0.5, 0, x + 0.5, x % 100 ? x % 50 ? 3 : 6 : 12);
        for (let y = 0; y < H; y += 10) seg(0, y + 0.5, y % 100 ? y % 50 ? 3 : 6 : 12, y + 0.5);
        g.stroke();
        if (!r) return;
        const l = Math.round(r.left) + 0.5, t = Math.round(r.top) + 0.5, rt = Math.round(r.right) - 0.5, b = Math.round(r.bottom) - 0.5;
        // the element's extent on each ruler, and hatching across its band outside it
        g.fillStyle = ACC + '0.35)'; g.fillRect(l, 0, rt - l, 12); g.fillRect(0, t, 12, b - t);
        g.save();
        g.beginPath(); g.rect(12, t, l - 12, b - t); g.rect(rt, t, W - rt, b - t); g.clip();
        g.beginPath(); g.strokeStyle = ACC + '0.14)';
        for (let x = -(b - t); x < W; x += 7) seg(x, b, x + (b - t), t);
        g.stroke();
        g.restore();
        // guides off each side, edge to edge
        g.beginPath(); g.strokeStyle = ACC + '0.3)';
        seg(l, 12, l, H); seg(rt, 12, rt, H); seg(12, t, W, t); seg(12, b, W, b);
        g.stroke();
        g.strokeStyle = ACC + '0.8)'; g.strokeRect(l, t, rt - l, b - t);
        const my = Math.round((t + b) / 2) + 0.5, mx = Math.round((l + rt) / 2) + 0.5;
        const wy = b + 14 < H - 8 ? b + 12 : t - 12, hx = rt + 14 < W - 8 ? rt + 12 : l - 12;
        dim(12, my, l, my, r.left);
        dim(Math.max(rt, hx), my, W, my, W - r.right);
        if (r.top > 0) dim(mx, 12, mx, t, r.top);
        dim(l, wy, rt, wy, r.width);
        dim(hx, t, hx, b, r.height);
    }

    function look(x, y) {
        const t = document.elementFromPoint(x, y);
        const hit = t && t.closest ? t.closest(SEL) : null;
        el = hit && !hit.closest('.measure-toggle, .sound-toggle, .view-pill, .span') ? hit : null;
        paint();
    }
    addEventListener('pointermove', e => {
        if (!isClassic() || e.pointerType !== 'mouse') return;
        px = e.clientX; py = e.clientY;
        if (alt !== e.altKey) alt = e.altKey;
        if (on || alt) look(px, py);
    }, { passive: true });
    addEventListener('keydown', e => { if (isClassic() && e.key === 'Alt' && !alt) { alt = true; if (px >= 0) look(px, py); } });
    addEventListener('keyup', e => { if (e.key === 'Alt') { alt = false; paint(); } });
    addEventListener('blur', () => { alt = false; paint(); });
    document.documentElement.addEventListener('mouseleave', () => { el = null; paint(); });
    addEventListener('scroll', () => { if (isClassic() && (on || alt) && px >= 0) look(px, py); }, { passive: true });
    addEventListener('resize', () => { fit(); paint(); });
    addEventListener('view:change', () => { el = null; alt = false; paint(); });
    fit();
    paint();
})();
