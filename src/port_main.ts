// Page entry point (loaded by index.html): boots the host layer on the page's 800x600 canvas.
import { boot } from './host/winmain.ts';
import { cheat } from './dev/cheat.ts';   // user-requested developer cheat console (not part of the port)

const SCREEN_W = 800;   // the game's display mode is 800x600
const SCREEN_H = 600;

const canvas = document.getElementById('screen') as HTMLCanvasElement;

// Integer scale to fit the viewport (at least 1x), no fullscreen API. Mouse coordinates are mapped
// back to 800x600 by src/host/input.ts from the canvas bounding rectangle.
function fit(): void {
    const k = Math.max(1, Math.floor(Math.min(window.innerWidth / SCREEN_W, window.innerHeight / SCREEN_H)));
    canvas.style.width = (SCREEN_W * k) + 'px';
    canvas.style.height = (SCREEN_H * k) + 'px';
}
window.addEventListener('resize', fit);
fit();

// Load errors (EXE / asset fetch, image size check) are shown as text; nothing is shown otherwise.
boot(canvas).catch((e) => {
    const el = document.getElementById('err') as HTMLElement;
    el.textContent = String(e && e.stack ? e.stack : e);
    el.hidden = false;
    throw e;
});
(window as Window & { cheat?: typeof cheat }).cheat = cheat;   // dev tool: type cheat.help() in the browser console
