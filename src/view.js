// Painting-break-apart and reassemble FLIP transition between Classic and Minimal views.
(function () {
    const VW = 816, VH = 1488;
    const root = document.documentElement;
    const classicView = document.getElementById('view-classic');
    const minimalView = document.getElementById('view-minimal');
    const scene = document.getElementById('scene');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const toMinimalBtn = document.getElementById('to-minimal');
    const toClassicBtn = document.getElementById('to-classic');
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    let busy = false;
    let prefetched = null;

    function updateMeta(view) {
        if (themeMeta) themeMeta.setAttribute('content', view === 'minimal' ? '#f4f3ef' : '#0f172a');
    }

    function parsePiece(str) {
        return str.split(',').map(Number);
    }

    // Idle prefetch all 10 card webps so shatter shards never show an empty frame
    function prefetchCards() {
        if (prefetched) return prefetched;
        const urls = [...new Set(
            [...minimalView.querySelectorAll('.project .card[data-piece], .posters img[data-piece]')]
                .map(el => el.getAttribute('src'))
        )];
        prefetched = Promise.all(urls.map(src => {
            const img = new Image();
            img.src = src;
            return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
        }));
        return prefetched;
    }

    if (root.dataset.view === 'classic') {
        const schedule = window.requestIdleCallback || (fn => setTimeout(fn, 600));
        schedule(() => prefetchCards());
    }
    updateMeta(root.dataset.view);

    // Exact projection of a [vx, vy, vw, vh] region of the 816x1488 painting into viewport pixels
    function pieceRectInScene(sceneRect, [vx, vy, vw, vh]) {
        const s = Math.max(sceneRect.width / VW, sceneRect.height / VH);
        const ox = sceneRect.left + (sceneRect.width - VW * s) / 2;
        const oy = sceneRect.top + (sceneRect.height - VH * s) / 2;
        return {
            left: ox + vx * s,
            top: oy + vy * s,
            width: vw * s,
            height: vh * s
        };
    }

    // Fallback virtual scene box if the user scrolled away from the painting on mobile
    function getSceneRect() {
        const r = scene ? scene.getBoundingClientRect() : null;
        if (r && r.width > 40 && r.height > 40 && r.bottom > 40 && r.top < innerHeight - 20) {
            return r;
        }
        const h = Math.min(innerHeight * 0.62, 560);
        const w = Math.min(innerWidth - 40, h * (VW / VH));
        const left = (innerWidth - w) / 2;
        const top = Math.max(24, (innerHeight - h) * 0.35);
        return { left, top, width: w, height: h, right: left + w, bottom: top + h };
    }

    // Exact unrotated destination box of a fanned project card inside .stack
    function cardTargetRect(cardEl) {
        const stack = cardEl.closest('.stack');
        stack.style.removeProperty('--rx');
        stack.style.removeProperty('--ry');
        const sr = stack.getBoundingClientRect();
        const isFirst = cardEl === stack.children[0];
        const xOffset = isFirst ? -0.22 * sr.width : 0;
        const angle = isFirst ? -9 : -1;
        const z = isFirst ? 94 : 96;
        return {
            left: sr.left + xOffset,
            top: sr.top,
            width: sr.width,
            height: sr.height,
            angle,
            z,
            radius: 12
        };
    }

    function posterTargetRect(imgEl) {
        const r = imgEl.getBoundingClientRect();
        return {
            left: r.left,
            top: r.top,
            width: r.width,
            height: r.height,
            angle: 0,
            z: 95,
            radius: 6
        };
    }

    // Clip insets in local shard pixel coordinates when a piece extends slightly past sceneRect
    function initialClipPath(sceneRect, startRect, destW, destH, endRadius) {
        const overL = Math.max(0, sceneRect.left - startRect.left);
        const overR = Math.max(0, (startRect.left + startRect.width) - (sceneRect.left + sceneRect.width));
        const overT = Math.max(0, sceneRect.top - startRect.top);
        const overB = Math.max(0, (startRect.top + startRect.height) - (sceneRect.top + sceneRect.height));
        if (overL < 0.5 && overR < 0.5 && overT < 0.5 && overB < 0.5) return null;
        const clipL = Math.min(destW - 4, (overL / startRect.width) * destW);
        const clipR = Math.min(destW - 4 - clipL, (overR / startRect.width) * destW);
        const clipT = Math.min(destH - 4, (overT / startRect.height) * destH);
        const clipB = Math.min(destH - 4 - clipT, (overB / startRect.height) * destH);
        return {
            from: `inset(${clipT.toFixed(1)}px ${clipR.toFixed(1)}px ${clipB.toFixed(1)}px ${clipL.toFixed(1)}px round 3px)`,
            to: `inset(0px 0px 0px 0px round ${endRadius}px)`
        };
    }

    function makeWave(cx, cy, color) {
        const maxR = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) + 40;
        const wave = document.createElement('div');
        wave.className = 'shatter-wave';
        wave.style.left = (cx - maxR) + 'px';
        wave.style.top = (cy - maxR) + 'px';
        wave.style.width = (maxR * 2) + 'px';
        wave.style.height = (maxR * 2) + 'px';
        wave.style.background = color;
        return wave;
    }

    function makeCrackFrame(sceneRect, wasNight) {
        const frame = document.createElement('div');
        frame.className = 'shatter-frame';
        frame.style.left = sceneRect.left + 'px';
        frame.style.top = sceneRect.top + 'px';
        frame.style.width = sceneRect.width + 'px';
        frame.style.height = sceneRect.height + 'px';
        frame.style.background = wasNight ? '#1b264e' : '#8fbfe6';

        const paper = document.createElement('div');
        paper.className = 'shatter-frame-paper';
        frame.appendChild(paper);

        // Crisp cut-lines matching the 10 shards across the 816x1488 canvas
        const ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('class', 'shatter-cracks');
        svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
        const cuts = [
            'M0 390L816 398',
            'M0 785L816 792',
            'M0 1120L816 1135',
            'M280 0L272 790',
            'M526 0L532 820',
            'M480 790L492 1488',
            'M244 1120L256 1488'
        ];
        cuts.forEach(d => {
            const p = document.createElementNS(ns, 'path');
            p.setAttribute('d', d);
            p.setAttribute('pathLength', '1');
            svg.appendChild(p);
        });
        frame.appendChild(svg);
        return { frame, paper, paths: [...svg.querySelectorAll('path')] };
    }

    function createShard(src, left, top, width, height, radius, zIndex) {
        const wrap = document.createElement('div');
        wrap.className = 'shatter-shard';
        wrap.style.left = left + 'px';
        wrap.style.top = top + 'px';
        wrap.style.width = width + 'px';
        wrap.style.height = height + 'px';
        wrap.style.borderRadius = radius + 'px';
        wrap.style.zIndex = String(zIndex);

        const img = document.createElement('img');
        img.className = 'shatter-shard-img';
        img.src = src;
        img.alt = '';
        wrap.appendChild(img);
        return { wrap, img };
    }

    function syncUrl(targetView, mode) {
        if (!history || !history.pushState) return;
        const url = new URL(location.href);
        if (targetView === 'minimal') url.searchParams.set('view', 'minimal');
        else url.searchParams.delete('view');
        const method = mode === 'replace' ? 'replaceState' : 'pushState';
        history[method]({ view: targetView }, '', url.pathname + url.search + url.hash);
    }

    function applyInstant(targetView, historyMode) {
        root.dataset.view = targetView;
        updateMeta(targetView);
        window.scrollTo(0, 0);
        if (targetView === 'minimal' && window.onMinimalEnter) window.onMinimalEnter();
        if (historyMode !== 'none') syncUrl(targetView, historyMode);
        window.dispatchEvent(new CustomEvent('view:change', { detail: { view: targetView } }));
    }

    async function transitionToMinimal(opts = {}) {
        const historyMode = opts.history || 'push';
        if (reduced()) {
            applyInstant('minimal', historyMode);
            return;
        }

        busy = true;
        const cx = opts.x || (scene ? scene.getBoundingClientRect().left + scene.getBoundingClientRect().width * 0.5 : innerWidth * 0.68);
        const cy = opts.y || (scene ? scene.getBoundingClientRect().top + scene.getBoundingClientRect().height * 0.72 : innerHeight * 0.65);
        const sy = window.scrollY;
        const sceneRect = getSceneRect();
        const wasNight = !!(scene && scene.classList.contains('night'));

        // Give card images up to 250ms to finish decoding so no blank card flashes on takeoff
        await Promise.race([prefetchCards(), new Promise(r => setTimeout(r, 250))]);

        if (window.playSound) window.playSound('switch', { rate: 1.08, vol: 0.7 });

        // Hold Classic fixed at current scroll offset underneath the expanding wave while Minimal lays out cleanly
        root.style.setProperty('--classic-y', -sy + 'px');
        root.dataset.transition = 'to-minimal';
        root.dataset.view = 'minimal';
        updateMeta('minimal');

        // Prepare Minimal entering state before scrollTo(0, 0) & measurement
        const cards = [...minimalView.querySelectorAll('.project .card[data-piece]')];
        cards.forEach(c => c.classList.add('landing-hidden'));
        minimalView.classList.remove('minimal-revealed');
        minimalView.classList.add('minimal-entering');
        window.scrollTo(0, 0);
        window.dispatchEvent(new CustomEvent('view:change', { detail: { view: 'minimal' } }));

        // Force layout of Minimal and measure exact destinations
        const items = cards.map(card => {
            const end = cardTargetRect(card);
            const piece = parsePiece(card.dataset.piece);
            const start = pieceRectInScene(sceneRect, piece);
            const sx = start.left + start.width / 2;
            const syCenter = start.top + start.height / 2;
            const ex = end.left + end.width / 2;
            const ey = end.top + end.height / 2;
            const dist = Math.hypot(sx - cx, syCenter - cy);
            return { card, piece, start, end, sx, syCenter, ex, ey, dist };
        });

        const maxDist = Math.max(1, ...items.map(it => it.dist));
        const stage = document.createElement('div');
        stage.id = 'shatter-stage';

        // 1. Outgoing classic backdrop fades smoothly
        const curtain = document.createElement('div');
        curtain.className = 'shatter-curtain';
        curtain.style.background = '#0f172a';

        // 2. Radial paper bloom expanding from click origin (cx, cy)
        const wave = makeWave(cx, cy, '#f4f3ef');

        // 3. Fracture frame at exact sceneRect
        const { frame, paper, paths } = makeCrackFrame(sceneRect, wasNight);

        stage.append(curtain, wave, frame);
        document.body.appendChild(stage);

        // Animate outgoing Classic + curtain + wave
        classicView.animate([
            { opacity: 1 },
            { opacity: 0 }
        ], { duration: 300, delay: 40, easing: 'ease-out', fill: 'forwards' });

        curtain.animate([
            { opacity: 1 },
            { opacity: 1, offset: 0.45 },
            { opacity: 0 }
        ], { duration: 680, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

        wave.animate([
            { transform: 'scale(0.01)', opacity: 0.96 },
            { transform: 'scale(1)', opacity: 1, offset: 0.65 },
            { transform: 'scale(1)', opacity: 0 }
        ], { duration: 840, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

        paper.animate([
            { opacity: 0 },
            { opacity: 1 }
        ], { duration: 220, delay: 40, easing: 'ease-out', fill: 'forwards' });

        paths.forEach((p, idx) => {
            p.animate([
                { strokeDashoffset: 1, opacity: 0.95 },
                { strokeDashoffset: 0, opacity: 0.95, offset: 0.55 },
                { strokeDashoffset: 0, opacity: 0 }
            ], { duration: 360, delay: idx * 14, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
        });

        frame.animate([
            { opacity: 1 },
            { opacity: 1, offset: 0.4 },
            { opacity: 0 }
        ], { duration: 540, easing: 'ease-out', fill: 'forwards' });

        // 4. Launch each painting piece from its exact slice inside sceneRect to its card slot
        const cardShadowRest = '0 0 0 1px rgba(22,22,22,.05), 0 1px 1px rgba(22,22,22,.04), 0 2px 2px rgba(22,22,22,.04), 0 4px 4px rgba(22,22,22,.04), 0 8px 8px rgba(22,22,22,.04), 0 16px 16px rgba(22,22,22,.04)';
        const cardShadowLift = '0 22px 44px -10px rgba(22,22,22,.22), 0 6px 14px rgba(22,22,22,.10)';

        const shardPromises = items.map(it => {
            const { wrap, img } = createShard(it.card.getAttribute('src'), it.end.left, it.end.top, it.end.width, it.end.height, it.end.radius, it.end.z);
            stage.appendChild(wrap);

            const dx0 = it.sx - it.ex;
            const dy0 = it.syCenter - it.ey;
            const scaleX = it.start.width / it.end.width;
            const scaleY = it.start.height / it.end.height;

            // Gentle outward radial crack impulse away from (cx, cy)
            const ux = it.dist > 1 ? (it.sx - cx) / it.dist : 0;
            const uy = it.dist > 1 ? (it.syCenter - cy) / it.dist : -1;
            const push = 16;
            const midX = dx0 + ux * push;
            const midY = dy0 + uy * push - 10;
            const midScaleX = scaleX * 1.05;
            const midScaleY = scaleY * 1.05;
            const midRot = (ux * 5).toFixed(2);

            const delay = Math.round((it.dist / maxDist) * 140);
            const clip = initialClipPath(sceneRect, it.start, it.end.width, it.end.height, it.end.radius);
            if (clip) {
                img.animate([
                    { clipPath: clip.from },
                    { clipPath: clip.to }
                ], { duration: 340, delay, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
            }

            const startFilter = wasNight ? 'brightness(0.76) saturate(0.86)' : 'brightness(1) saturate(1)';
            const anim = wrap.animate([
                {
                    transform: `translate(${dx0.toFixed(2)}px, ${dy0.toFixed(2)}px) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)}) rotate(0deg)`,
                    borderRadius: '3px',
                    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.16)',
                    filter: startFilter
                },
                {
                    transform: `translate(${midX.toFixed(2)}px, ${midY.toFixed(2)}px) scale(${midScaleX.toFixed(4)}, ${midScaleY.toFixed(4)}) rotate(${midRot}deg)`,
                    borderRadius: '10px',
                    boxShadow: cardShadowLift,
                    filter: 'brightness(1) saturate(1)',
                    offset: 0.22
                },
                {
                    transform: `translate(0px, 0px) scale(1, 1) rotate(${it.end.angle}deg)`,
                    borderRadius: `${it.end.radius}px`,
                    boxShadow: cardShadowRest
                }
            ], {
                duration: 780,
                delay,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'forwards'
            });
            return anim.finished;
        });

        // Midway through flight, smoothly reveal Minimal headings/bio and fan out the white blueprint cards
        const revealTimer = setTimeout(() => {
            minimalView.classList.remove('minimal-entering');
            minimalView.classList.add('minimal-revealed');
            if (window.onMinimalEnter) window.onMinimalEnter();
        }, 420);

        await Promise.all(shardPromises);

        clearTimeout(revealTimer);
        minimalView.classList.remove('minimal-entering');
        minimalView.classList.remove('minimal-revealed');
        cards.forEach(c => c.classList.remove('landing-hidden'));

        classicView.getAnimations().forEach(a => a.cancel());
        delete root.dataset.transition;
        root.style.removeProperty('--classic-y');
        stage.remove();

        if (historyMode !== 'none') syncUrl('minimal', historyMode);
        busy = false;
    }

    async function transitionToClassic(opts = {}) {
        const historyMode = opts.history || 'push';
        if (reduced()) {
            applyInstant('classic', historyMode);
            return;
        }

        busy = true;
        const cx = opts.x || (innerWidth - 70);
        const cy = opts.y || (innerHeight - 36);
        const sy = window.scrollY;

        // Pick whichever visual tiles from Minimal are currently on screen (projects first, then writing covers)
        const projectCards = [...minimalView.querySelectorAll('.project .card[data-piece]')];
        const posterImgs = [...minimalView.querySelectorAll('.posters img[data-piece]')];
        const projectsRect = minimalView.querySelector('.projects').getBoundingClientRect();
        const postersRect = minimalView.querySelector('.posters').getBoundingClientRect();
        const projectsInView = projectsRect.bottom > 40 && projectsRect.top < innerHeight - 20;
        const postersInView = postersRect.bottom > 40 && postersRect.top < innerHeight - 20;

        let sources = [];
        if (projectsInView) {
            sources = projectCards.map(el => ({ el, rect: cardTargetRect(el), piece: parsePiece(el.dataset.piece) }));
        } else if (postersInView) {
            sources = posterImgs
                .map(el => ({ el, rect: posterTargetRect(el), piece: parsePiece(el.dataset.piece) }))
                .filter(item => item.rect.right > -40 && item.rect.left < innerWidth + 40);
        }
        // Fallback if scrolled down to footer on phone: gather project cards from lower screen area
        if (!sources.length) {
            sources = projectCards.map((el, i) => ({
                el: null,
                piece: parsePiece(el.dataset.piece),
                rect: {
                    left: (innerWidth * 0.14) + (i % 5) * (innerWidth * 0.15),
                    top: innerHeight + 40 + Math.floor(i / 5) * 90,
                    width: 96,
                    height: 120,
                    angle: (i % 2 ? 7 : -8),
                    z: 95,
                    radius: 12
                }
            }));
        }

        sources.forEach(s => { if (s.el) s.el.classList.add('landing-hidden'); });

        if (window.playSound) window.playSound('switch', { rate: 0.94, vol: 0.7 });

        // Hold Minimal fixed at current scroll offset while Classic lays out underneath
        root.style.setProperty('--minimal-y', -sy + 'px');
        root.dataset.transition = 'to-classic';
        root.dataset.view = 'classic';
        updateMeta('classic');
        window.scrollTo(0, 0);
        window.dispatchEvent(new CustomEvent('view:change', { detail: { view: 'classic' } }));

        const classicLeft = classicView.querySelector('.left-section');
        const sceneBar = classicView.querySelector('.scene-bar');
        const spanFooter = classicView.querySelector('.span');
        if (scene) scene.style.opacity = '0';
        if (sceneBar) sceneBar.style.opacity = '0';
        if (spanFooter) spanFooter.style.opacity = '0';
        if (classicLeft) {
            classicLeft.style.opacity = '0';
            classicLeft.style.transform = 'translateX(-14px)';
        }

        const sceneRect = getSceneRect();
        const wasNight = !!(scene && scene.classList.contains('night'));

        const stage = document.createElement('div');
        stage.id = 'shatter-stage';

        const curtain = document.createElement('div');
        curtain.className = 'shatter-curtain';
        curtain.style.background = '#f4f3ef';

        const wave = makeWave(cx, cy, '#0f172a');
        const { frame } = makeCrackFrame(sceneRect, wasNight);
        frame.style.opacity = '0';

        stage.append(curtain, wave, frame);
        document.body.appendChild(stage);

        minimalView.animate([
            { opacity: 1 },
            { opacity: 0 }
        ], { duration: 280, easing: 'ease-out', fill: 'forwards' });

        curtain.animate([
            { opacity: 1 },
            { opacity: 1, offset: 0.35 },
            { opacity: 0 }
        ], { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

        wave.animate([
            { transform: 'scale(0.01)', opacity: 0.96 },
            { transform: 'scale(1)', opacity: 1, offset: 0.56 },
            { transform: 'scale(1)', opacity: 0 }
        ], { duration: 840, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });

        frame.animate([
            { opacity: 0 },
            { opacity: 1, offset: 0.5 },
            { opacity: 0 }
        ], { duration: 860, easing: 'ease-out', fill: 'forwards' });

        const maxSrcDist = Math.max(1, ...sources.map(s => Math.hypot((s.rect.left + s.rect.width / 2) - cx, (s.rect.top + s.rect.height / 2) - cy)));

        const shardPromises = sources.map((s, idx) => {
            const target = pieceRectInScene(sceneRect, s.piece);
            const { wrap, img } = createShard((s.el || projectCards[idx]).getAttribute('src'), target.left, target.top, target.width, target.height, 4, s.rect.z);
            stage.appendChild(wrap);

            const sx = s.rect.left + s.rect.width / 2;
            const syCenter = s.rect.top + s.rect.height / 2;
            const ex = target.left + target.width / 2;
            const ey = target.top + target.height / 2;

            const dx0 = sx - ex;
            const dy0 = syCenter - ey;
            const scaleX = s.rect.width / target.width;
            const scaleY = s.rect.height / target.height;
            const dist = Math.hypot(sx - cx, syCenter - cy);
            const delay = Math.round((dist / maxSrcDist) * 110);

            const clip = initialClipPath(sceneRect, target, target.width, target.height, s.rect.radius);
            if (clip) {
                img.animate([
                    { clipPath: clip.to },
                    { clipPath: clip.from }
                ], { duration: 360, delay: delay + 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
            }

            const endFilter = wasNight ? 'brightness(0.76) saturate(0.86)' : 'brightness(1) saturate(1)';
            const anim = wrap.animate([
                {
                    transform: `translate(${dx0.toFixed(2)}px, ${dy0.toFixed(2)}px) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)}) rotate(${s.rect.angle}deg)`,
                    borderRadius: `${s.rect.radius}px`,
                    boxShadow: '0 14px 30px rgba(22,22,22,.16)',
                    filter: 'brightness(1) saturate(1)'
                },
                {
                    transform: `translate(${(dx0 * 0.48).toFixed(2)}px, ${(dy0 * 0.48 - 22).toFixed(2)}px) scale(${((scaleX + 1) / 2).toFixed(4)}, ${((scaleY + 1) / 2).toFixed(4)}) rotate(${(s.rect.angle * 0.35).toFixed(2)}deg)`,
                    borderRadius: '8px',
                    boxShadow: '0 22px 42px rgba(15,23,42,.26)',
                    filter: 'brightness(1) saturate(1)',
                    offset: 0.34
                },
                {
                    transform: 'translate(0px, 0px) scale(1, 1) rotate(0deg)',
                    borderRadius: '3px',
                    boxShadow: '0 0 0 rgba(0,0,0,0)',
                    filter: endFilter
                }
            ], {
                duration: 720,
                delay,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'forwards'
            });
            return anim.finished;
        });

        // Crossfade live painting & left text back in as shards lock into place
        const revealClassicTimer = setTimeout(() => {
            if (scene) {
                scene.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out', fill: 'forwards' });
            }
            if (sceneBar) {
                sceneBar.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out', fill: 'forwards' });
            }
            if (spanFooter) {
                spanFooter.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'ease-out', fill: 'forwards' });
            }
            if (classicLeft) {
                classicLeft.animate([
                    { opacity: 0, transform: 'translateX(-14px)' },
                    { opacity: 1, transform: 'translateX(0px)' }
                ], { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' });
            }
        }, 520);

        await Promise.all(shardPromises);
        await new Promise(r => setTimeout(r, 120));

        clearTimeout(revealClassicTimer);
        if (scene) {
            scene.getAnimations().forEach(a => a.cancel());
            scene.style.removeProperty('opacity');
        }
        if (sceneBar) {
            sceneBar.getAnimations().forEach(a => a.cancel());
            sceneBar.style.removeProperty('opacity');
        }
        if (spanFooter) {
            spanFooter.getAnimations().forEach(a => a.cancel());
            spanFooter.style.removeProperty('opacity');
        }
        if (classicLeft) {
            classicLeft.getAnimations().forEach(a => a.cancel());
            classicLeft.style.removeProperty('opacity');
            classicLeft.style.removeProperty('transform');
        }

        minimalView.getAnimations().forEach(a => a.cancel());
        sources.forEach(s => { if (s.el) s.el.classList.remove('landing-hidden'); });
        delete root.dataset.transition;
        root.style.removeProperty('--minimal-y');
        stage.remove();

        if (historyMode !== 'none') syncUrl('classic', historyMode);
        busy = false;
    }

    function switchView(targetView, opts = {}) {
        if (busy) return;
        const current = root.dataset.view === 'minimal' ? 'minimal' : 'classic';
        if (targetView === current) return;
        if (targetView === 'minimal') return transitionToMinimal(opts);
        return transitionToClassic(opts);
    }

    window.switchView = switchView;

    if (toMinimalBtn) {
        toMinimalBtn.addEventListener('click', e => {
            const r = toMinimalBtn.getBoundingClientRect();
            const x = e.clientX || (r.left + r.width / 2);
            const y = e.clientY || (r.top + r.height / 2);
            switchView('minimal', { x, y });
        });
    }

    if (toClassicBtn) {
        toClassicBtn.addEventListener('click', e => {
            const r = toClassicBtn.getBoundingClientRect();
            const x = e.clientX || (r.left + r.width / 2);
            const y = e.clientY || (r.top + r.height / 2);
            switchView('classic', { x, y });
        });
    }

    addEventListener('popstate', () => {
        const target = new URLSearchParams(location.search).get('view') === 'minimal' ? 'minimal' : 'classic';
        if (target !== root.dataset.view) {
            if (busy) applyInstant(target, 'none');
            else switchView(target, { history: 'none' });
        }
    });
})();
