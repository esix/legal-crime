// The HTML layer over the canvas (#ui in index.html): the parts of a frame drawn as HTML instead of into the back
// buffer (the ui/ modules build them). The layer is laid out in the screen's 800x600 pixels; port_main.ts scales it
// with the canvas.
//
// It follows the frames: while the game draws a frame, each HTML part of it is passed to addToFrame; the flip that
// shows the frame (display.ts Surface.flip) calls presentOverlay, which shows exactly those parts, stacked in the order
// they were drawn (a message box drawn after a screen covers the screen's text), and hides the rest. So the HTML
// changes together with the canvas, and a window the game stops drawing disappears with it.
//
// The layer takes no input (pointer-events: none): clicks reach the canvas and the game's own hit tests, as before.

const placed: HTMLElement[] = [];             // every part ever added to the layer
let inFrame: HTMLElement[] = [];               // the parts of the frame being drawn, in drawing order
let shown: HTMLElement[] = [];                 // the parts shown, in stacking order (bottom first)
let root: HTMLElement | null = null;

// Adds el to the frame being drawn (and to the layer the first time).
export function addToFrame(el: HTMLElement): void {
    if (!placed.includes(el)) {
        root ??= document.getElementById('ui');
        if (root === null) throw new Error('overlay: the page has no #ui element');
        el.hidden = true;
        root.appendChild(el);
        placed.push(el);
    }
    if (!inFrame.includes(el)) inFrame.push(el);
}

// Shows the parts of the frame just drawn, in drawing order, and hides the others; starts the next frame.
export function presentOverlay(): void {
    if (inFrame.length !== shown.length || inFrame.some((el, i) => el !== shown[i])) {
        for (const el of placed) {
            const hidden = !inFrame.includes(el);
            if (el.hidden !== hidden) el.hidden = hidden;
        }
        // later siblings are drawn on top; appendChild moves an element to the end
        for (const el of inFrame) root!.appendChild(el);
        shown = inFrame;
    }
    inFrame = [];
}

// Sets each element's text to the string at the same index ('' past the end of texts).
export function setTexts(els: HTMLElement[], texts: string[]): void {
    els.forEach((el, i) => setText(el, texts[i] ?? ''));
}

// Sets el's text if it differs (so an unchanged frame does not touch the page).
export function setText(el: HTMLElement, text: string): void {
    if (el.textContent !== text) el.textContent = text;
}

// A new element <tag class="className">, appended to parent when one is given.
export function makeElement(tag: string, className: string, parent?: HTMLElement): HTMLElement {
    const el = document.createElement(tag);
    el.className = className;
    if (parent) parent.appendChild(el);
    return el;
}
