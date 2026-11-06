// The HTML layer over the canvas (#ui in index.html): the parts of a frame drawn as HTML instead of into the back
// buffer (the ui/ modules build them). The layer is laid out in the screen's 800x600 pixels; port_main.ts scales it
// with the canvas.
//
// It follows the frames: while the game draws a frame, each HTML part of it is passed to addToFrame; the flip that
// shows the frame (display.ts Surface.flip) calls presentOverlay, which shows exactly those parts, stacked in the order
// they were drawn (a message box drawn after a screen covers the screen's text), and hides the rest. So the HTML
// changes together with the canvas, and a window the game stops drawing disappears with it.
//
// A picture drawn into the frame after an HTML part hides that part where it overlaps, as it would hide text drawn
// into the frame (the sync panel drawn over a message box): the drawing code reports such a picture with
// coverInFrame, and the part is clipped there. Each part sits in a full-screen wrapper (div.part), so its clip is in
// screen coordinates.
//
// The layer takes no input (pointer-events: none): clicks reach the canvas and the game's own hit tests, as before.

interface Part {
    wrapper: HTMLElement;      // div.part, a child of #ui
    covers: string[];          // the holes of its clip in the frame being drawn ("l t, r t, r b, l b, l t")
}

const parts = new Map<HTMLElement, Part>();   // every part ever added to the layer
let inFrame: Part[] = [];                     // the parts of the frame being drawn, in drawing order
let shown: Part[] = [];                       // the parts shown, in stacking order (bottom first)
let root: HTMLElement | null = null;

// Adds el to the frame being drawn (and to the layer the first time).
export function addToFrame(el: HTMLElement): void {
    let part = parts.get(el);
    if (part === undefined) {
        root ??= document.getElementById('ui');
        if (root === null) throw new Error('overlay: the page has no #ui element');
        part = { wrapper: makeElement('div', 'part'), covers: [] };
        part.wrapper.hidden = true;
        part.wrapper.appendChild(el);
        root.appendChild(part.wrapper);
        parts.set(el, part);
    }
    if (!inFrame.includes(part)) inFrame.push(part);
}

// Whether el is a part of the frame being drawn.
export function isInFrame(el: HTMLElement): boolean {
    const part = parts.get(el);
    return part !== undefined && inFrame.includes(part);
}

// A picture covering [left, right) x [top, bottom) was drawn into the frame: the parts added so far are hidden there.
export function coverInFrame(left: number, top: number, right: number, bottom: number): void {
    for (const part of inFrame) part.covers.push(`${left}px ${top}px, ${right}px ${top}px, ${right}px ${bottom}px, ${left}px ${bottom}px, ${left}px ${top}px`);
}

// Shows the parts of the frame just drawn, in drawing order and clipped by what covers them, and hides the others;
// starts the next frame.
export function presentOverlay(): void {
    if (inFrame.length !== shown.length || inFrame.some((part, i) => part !== shown[i])) {
        for (const part of parts.values()) {
            const hidden = !inFrame.includes(part);
            if (part.wrapper.hidden !== hidden) part.wrapper.hidden = hidden;
        }
        // later siblings are drawn on top; appendChild moves an element to the end
        for (const part of inFrame) root!.appendChild(part.wrapper);
        shown = inFrame;
    }
    for (const part of inFrame) {
        // the screen with a hole per cover: one polygon, each hole reached from and left back to the corner 0 0,
        // filled by the even-odd rule
        const clip = part.covers.length === 0 ? ''
            : `polygon(evenodd, 0px 0px, 800px 0px, 800px 600px, 0px 600px, 0px 0px, ${part.covers.join(', 0px 0px, ')}, 0px 0px)`;
        if (part.wrapper.style.clipPath !== clip) part.wrapper.style.clipPath = clip;
        part.covers = [];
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

// Sets el's class attribute if it differs.
export function setClass(el: HTMLElement, className: string): void {
    if (el.className !== className) el.className = className;
}

// Sets an inline style property of el (such as a position, '12px') if it differs.
export function setStyle(el: HTMLElement, name: 'left' | 'top', value: string): void {
    if (el.style[name] !== value) el.style[name] = value;
}

// Shows or hides el.
export function setHidden(el: HTMLElement, hidden: boolean): void {
    if (el.hidden !== hidden) el.hidden = hidden;
}

// Makes list, the children of parent that the caller keeps, n <div class="className"> elements: adds or removes them
// at the end.
export function resizeList(parent: HTMLElement, list: HTMLElement[], n: number, className: string): void {
    while (list.length < n) list.push(makeElement('div', className, parent));
    while (list.length > n) parent.removeChild(list.pop()!);
}

// A new element <tag class="className">, appended to parent when one is given.
export function makeElement(tag: string, className: string, parent?: HTMLElement): HTMLElement {
    const el = document.createElement(tag);
    el.className = className;
    if (parent) parent.appendChild(el);
    return el;
}
