// The little switch in the corner: minimal (the default) or classic (the painting).
// The choice lives in localStorage under "view"; each page's <head> redirects to it before painting.
(function () {
    const me = document.currentScript, here = me.dataset.view, there = here === 'minimal' ? 'classic' : 'minimal';
    const href = here === 'minimal' ? 'classic/' : '../';
    const css = `
.view-switch { position: fixed; left: 14px; bottom: 14px; z-index: 60; display: inline-flex; align-items: center; gap: 8px;
  height: 32px; padding: 4px 12px 4px 4px; border-radius: 99px; background: #fbfaf7; color: #161616;
  font: 500 12px/1 ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; letter-spacing: .01em;
  text-decoration: none; box-shadow: 0 0 0 1px rgba(22,22,22,.08), 0 2px 4px rgba(22,22,22,.06), 0 8px 18px rgba(22,22,22,.08);
  transition: transform .25s cubic-bezier(.2,.8,.25,1.2), box-shadow .25s; -webkit-tap-highlight-color: transparent; cursor: pointer; }
.view-switch:hover { transform: translateY(-2px); }
.view-switch:focus-visible { outline: 2px solid #2368ad; outline-offset: 3px; }
.view-switch .vs-track { position: relative; width: 40px; height: 24px; border-radius: 99px; background: #ecebe5; box-shadow: inset 0 0 0 1px rgba(22,22,22,.06); flex: none; }
.view-switch .vs-knob { position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; transition: transform .32s cubic-bezier(.3,1.4,.5,1); }
.view-switch[data-here="classic"] .vs-knob { transform: translateX(16px); }
.view-switch:hover .vs-knob, .view-switch:focus-visible .vs-knob, .view-switch.go .vs-knob { transform: translateX(8px) rotate(25deg); }
.view-switch.go .vs-knob { transform: translateX(${here === 'minimal' ? 16 : 0}px) rotate(90deg); }
.view-switch .vs-knob svg { display: block; width: 100%; height: 100%; overflow: visible; }
.view-switch[data-here="classic"] { background: rgba(15,23,42,.88); color: #ece5d4; box-shadow: 0 0 0 1px rgba(236,229,212,.18), 0 8px 18px rgba(0,0,0,.25); }
.view-switch[data-here="classic"] .vs-track { background: rgba(236,229,212,.1); box-shadow: inset 0 0 0 1px rgba(236,229,212,.12); }
.view-switch[data-here="classic"] .vs-label i { color: rgba(236,229,212,.6); }
.view-switch[data-here="classic"]:focus-visible { outline-color: #f3b72f; }
.view-switch .vs-label { white-space: nowrap; }
.view-switch .vs-label b { font-weight: 500; }
.view-switch .vs-label i { font-style: normal; color: #75746e; }
@media (max-width: 520px) { .view-switch { left: 10px; bottom: 10px; padding-right: 4px; } .view-switch .vs-label { display: none; } }
@media (prefers-reduced-motion: reduce) { .view-switch, .view-switch .vs-knob { transition: none; } }`;
    // the knob: a paper dot for minimal, a painted sun for classic
    const paper = '<circle cx="9" cy="9" r="8.5" fill="#fff" stroke="rgba(22,22,22,.18)"/><path d="M5 9.5q2-2.5 4 0t4 0" fill="none" stroke="#161616" stroke-width="1.2" stroke-linecap="round"/>';
    const sun = '<g fill="none" stroke="#e0521b" stroke-width="1.6" stroke-linecap="round">' +
        [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M9 0.6v2" transform="rotate(${a} 9 9)"/>`).join('') +
        '</g><circle cx="9" cy="9" r="5.4" fill="#f6ba2c"/><circle cx="7.4" cy="7.6" r="1.6" fill="#fcebb8"/>';
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    const a = document.createElement('a');
    a.className = 'view-switch';
    a.href = href;
    a.dataset.here = here;
    a.setAttribute('aria-label', `Switch to the ${there} view of this site (you are on the ${here} view)`);
    a.innerHTML = `<span class="vs-track" aria-hidden="true"><span class="vs-knob"><svg viewBox="0 0 18 18">${here === 'minimal' ? paper : sun}</svg></span></span>` +
        `<span class="vs-label" aria-hidden="true"><b>${here}</b> <i>&harr; ${there}</i></span>`;
    a.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
        e.preventDefault();
        try { localStorage.setItem('view', there); } catch (_) {}
        a.classList.add('go');
        setTimeout(() => location.assign(href + location.hash), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260);
    });
    document.body.appendChild(a);
})();
