// port_main.js — entry point of the faithful port (index.html). Boots the host layer (src/host/winmain.js boot,
// docs/specs/host-layer.md §2.1 / §3.5) on the page's 800x600 canvas.
// New host code (not an original function).
import { boot } from './host/winmain.js';
import { cheat } from './dev/cheat.js';   // user-requested developer cheat console (not part of the port)

const SCREEN_W = 800;   // display mode 800x600 (sub_419f10 SetDisplayMode @0x41a1f2, host-layer.md §4.1)
const SCREEN_H = 600;

const canvas = document.getElementById('screen');

// §3.6 Q-UI-1: integer scale to fit the viewport (at least 1x), no fullscreen API. Mouse coordinates are mapped
// back to 800x600 by src/host/input.js from the canvas bounding rectangle.
function fit() {
    const k = Math.max(1, Math.floor(Math.min(window.innerWidth / SCREEN_W, window.innerHeight / SCREEN_H)));
    canvas.style.width = (SCREEN_W * k) + 'px';
    canvas.style.height = (SCREEN_H * k) + 'px';
}
window.addEventListener('resize', fit);
fit();

// Load errors (EXE / asset fetch, image size check) are shown as text; nothing is shown otherwise.
boot(canvas).catch((e) => {
    const el = document.getElementById('err');
    el.textContent = String(e && e.stack ? e.stack : e);
    el.hidden = false;
    throw e;
});
window.cheat = cheat;   // dev tool: type cheat.help() in the browser console
