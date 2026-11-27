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
// coverInFrame (coverBlit for a blit), and the part is clipped there. Each part sits in a full-screen wrapper
// (div.part), so its clip is in screen coordinates.
//
// Adding text to a window (CMoneyWindow and ui/moneyWindow.ts are a small example):
// - the window's draw method blits its picture, calls coverBlit right after it, and passes the texts as plain strings
//   and numbers to the show function of its ui/ module;
// - the module builds its elements once (makeElement), keeps them in module variables, updates them with setText,
//   setClass, setStyle and resizeList (ui/gameEndScreen.ts for lists of varying length), and passes its root
//   element to addToFrame each time;
// - positions, fonts and colours go in a ui.css block, relative to the picture;
// - a loose line of text is a label: port/textStyle.ts showShadowedText.
// The replays (test/env.mjs) fake the DOM: createElement makes only div and span elements (and canvases, and a stub for
// Vite's link preload check), which have className, hidden, textContent, style, appendChild and removeChild, and no
// classList, innerHTML, setAttribute or insertBefore. The tags, classes, inline styles and texts of the shown elements
// are hashed with the frame, so a change of the visible text changes the frame hashes (re-record the goldens). The
// stylesheet is not: the replays never load ui/ui.css, so a change there (a font, a colour, a position) passes every
// replay; check it in the browser. A position or colour set inline (setStyle: a label, ui/labels.ts) is hashed. Never
// store an element on a game object: the state digest (test/replay.mjs) throws on an object that is neither of a
// classes.ts class nor a known host class (a plain { ... } object counts as a host object: it is hashed as "host",
// without its contents, so a plain object holding game state goes unchecked; runtime/globals.ts header).
//
// The layer takes no input (pointer-events: none): clicks reach the canvas and the game's own hit tests, as before.
//
// A host window is not a part of a frame: the MCIWnd video window (media.ts, a <video> element) is in the layer from
// its creation to its DestroyWindow, whatever the frames draw (showWindowElement, removeWindowElement), above the parts
// (ui.css .mciwnd), as a child window covers the DirectDraw picture. In the replays it is hashed like the parts.
import type { RectLike } from "./display.ts";

type Rect = [left: number, top: number, right: number, bottom: number];

interface Part {
    wrapper: HTMLElement;      // div.part, a child of #ui
    covers: Rect[];            // the pictures drawn over it in the frame being drawn
}

const parts = new Map<HTMLElement, Part>();   // every part ever added to the layer
let inFrame: Part[] = [];                     // the parts of the frame being drawn, in drawing order
let shown: Part[] = [];                       // the parts shown, in stacking order (bottom first)
let root: HTMLElement | null = null;
let frameCount = 0;                           // frames presented so far
let stamp = 0;                                // counts addToFrame and coverInFrame calls
const presentHooks: (() => void)[] = [];
const windows = new Set<HTMLElement>();       // host window elements in the layer (showWindowElement)

/** Adds el to the frame being drawn (and to the layer the first time). */
export function addToFrame(el: HTMLElement): void {
    let part = parts.get(el);
    if (part === undefined) {
        root ??= document.getElementById("ui");
        if (root === null) throw new Error("overlay: the page has no #ui element");
        part = { wrapper: makeElement("div", "part"), covers: [] };
        part.wrapper.hidden = true;
        part.wrapper.appendChild(el);
        root.appendChild(part.wrapper);
        parts.set(el, part);
    }
    if (!inFrame.includes(part)) inFrame.push(part);
    stamp++;
}

/** Adds a host window's element to the layer, until removeWindowElement. */
export function showWindowElement(el: HTMLElement): void {
    root ??= document.getElementById("ui");
    if (root === null) throw new Error("overlay: the page has no #ui element");
    root.appendChild(el);
    windows.add(el);
}

/** Removes a host window's element from the layer. */
export function removeWindowElement(el: HTMLElement): void {
    if (!windows.delete(el)) return;
    root!.removeChild(el);
}

/** The number of frames presented so far: it changes when a new frame starts. */
export function frameNumber(): number {
    return frameCount;
}

/**
 * A number that changes with every addToFrame and coverInFrame: a caller that added the last part sees it unchanged
 * until something else is added or covered (ui/labels.ts keeps adding labels to that part until then).
 */
export function frameStamp(): number {
    return stamp;
}

/** Registers fn to run at each present, before the parts are shown (to finish what a frame left over). */
export function beforePresent(fn: () => void): void {
    presentHooks.push(fn);
}

/** Whether el is a part of the frame being drawn. */
export function isInFrame(el: HTMLElement): boolean {
    const part = parts.get(el);
    return part !== undefined && inFrame.includes(part);
}

/**
 * A picture covering [left, right) x [top, bottom) was drawn into the frame: the parts added so far are hidden there.
 */
function coverInFrame(left: number, top: number, right: number, bottom: number): void {
    for (const part of inFrame) part.covers.push([left, top, right, bottom]);
    stamp++;
}

/**
 * A picture blitted from the source rectangle src to (x, y) was drawn into the frame: coverInFrame for the rectangle
 * it fills.
 */
export function coverBlit(src: RectLike, x: number, y: number): void {
    coverInFrame(x, y, (x + src.right - src.left) | 0, (y + src.bottom - src.top) | 0);
}

/**
 * The CSS clip-path showing the screen minus the covers ('' for none).
 *
 * The screen is cut into a grid along every cover edge; the cells no cover contains are the visible area, listed as one
 * polygon whose loops are joined at the corner 0 0 and filled by the even-odd rule (the cells do not overlap, so each
 * is filled once).
 */
function clipPath(covers: Rect[]): string {
    if (covers.length === 0) return "";
    const edges = (i: number, j: number, size: number) => [...new Set([0, size, ...covers.flatMap((c) => [c[i], c[j]])])]
        .map((v) => Math.min(Math.max(v, 0), size)).sort((p, q) => p - q);
    const xs = edges(0, 2, 800), ys = edges(1, 3, 600);
    const loops: string[] = [];
    for (let j = 0; j + 1 < ys.length; j++) {
        for (let i = 0; i + 1 < xs.length; i++) {
            const [l, t, r, b] = [xs[i], ys[j], xs[i + 1], ys[j + 1]];
            if (l === r || t === b) continue;
            if (covers.some((c) => c[0] <= l && r <= c[2] && c[1] <= t && b <= c[3])) continue;
            loops.push(`${l}px ${t}px, ${r}px ${t}px, ${r}px ${b}px, ${l}px ${b}px, ${l}px ${t}px`);
        }
    }
    if (loops.length === 0) return "inset(50%)";   // covered entirely
    return `polygon(evenodd, 0px 0px, ${loops.join(", 0px 0px, ")}, 0px 0px)`;
}

/**
 * Shows the parts of the frame just drawn, in drawing order and clipped by what covers them, and hides the others;
 * starts the next frame.
 */
export function presentOverlay(): void {
    for (const fn of presentHooks) fn();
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
        const clip = clipPath(part.covers);
        if (part.wrapper.style.clipPath !== clip) part.wrapper.style.clipPath = clip;
        part.covers = [];
    }
    inFrame = [];
    frameCount++;
}

/** Sets each element's text to the string at the same index ('' past the end of texts). */
export function setTexts(els: HTMLElement[], texts: string[]): void {
    els.forEach((el, i) => setText(el, texts[i] ?? ""));
}

/** Sets el's text if it differs (so an unchanged frame does not touch the page). */
export function setText(el: HTMLElement, text: string): void {
    if (el.textContent !== text) el.textContent = text;
}

/** Sets el's class attribute if it differs. */
export function setClass(el: HTMLElement, className: string): void {
    if (el.className !== className) el.className = className;
}

/** Sets an inline style property of el (such as a position, '12px') if it differs. */
export function setStyle(el: HTMLElement, name: "left" | "top" | "width" | "color", value: string): void {
    if (el.style[name] !== value) el.style[name] = value;
}

/** Shows or hides el. */
export function setHidden(el: HTMLElement, hidden: boolean): void {
    if (el.hidden !== hidden) el.hidden = hidden;
}

/**
 * Makes list, the children of parent that the caller keeps, n <div class="className"> elements: adds or removes them
 * at the end.
 */
export function resizeList(parent: HTMLElement, list: HTMLElement[], n: number, className: string): void {
    while (list.length < n) list.push(makeElement("div", className, parent));
    while (list.length > n) parent.removeChild(list.pop()!);
}

/** A new element <tag class="className">, appended to parent when one is given. */
export function makeElement(tag: string, className: string, parent?: HTMLElement): HTMLElement {
    const el = document.createElement(tag);
    el.className = className;
    if (parent) parent.appendChild(el);
    return el;
}
