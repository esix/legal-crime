// DOM input capture -> the emulated USER32 input queue.
//
// Mouse: client coordinates of the 800x600 popup at (0,0) = screen coordinates. x = floor(cssX * 800 / cssWidth),
// y likewise, clamped to 0..799 / 0..599. mousedown 0 → WM_LBUTTONDOWN, mouseup 0 → WM_LBUTTONUP,
// mousedown 2 → WM_RBUTTONDOWN, mousemove → WM_MOUSEMOVE (coalesced in msgqueue.enqueueInput); lParam = x | y << 16;
// wParam = MK_ flags (unused by the game). Right button up / middle / wheel: not generated. contextmenu suppressed.
// Keyboard: WM_KEYDOWN / WM_KEYUP (WM_SYSKEYDOWN / WM_SYSKEYUP for F10 and Alt combinations, except Alt+Enter,
// which toggles fullscreen and never reaches the game); wParam = VK from
// KeyboardEvent.code (layout-independent US-101 table); lParam = repeat 1 | Set-1 scancode << 16 | KF_EXTENDED
// (bit 24, read by the game's key handling) | bit 30 previous state | bit 31 transition (key up) | bit 29 Alt.
// The KeyboardEvent.key and Ctrl/Alt state are stored with the record for TranslateMessage (WM_CHAR).
import { H } from './state.ts';
import { enqueueInput } from './msgqueue.ts';
import {
    SCREEN_H, SCREEN_W, VK_CONTROL, VK_F10, VK_MENU, VK_SHIFT, WM_KEYDOWN, WM_KEYUP, WM_SYSKEYDOWN, WM_SYSKEYUP,
    WM_MOUSEMOVE, WM_LBUTTONDOWN, WM_LBUTTONUP, WM_RBUTTONDOWN,
} from '../runtime/winsdk.ts';

// KeyboardEvent.code → [VK, Set-1 make code, KF_EXTENDED]. Keys the game uses: letters 0x41..0x5A, digits 0x30..0x39,
// F1..F12 0x70..0x7B, Esc 0x1B, Enter 0x0D, Tab 0x09, Backspace 0x08, Space 0x20, PgUp/PgDn/End/Home/arrows
// 0x21..0x28 (extended), Insert 0x2D, Delete 0x2E, Shift 0x10, Ctrl 0x11, ScrollLock 0x91, numpad 0x60..0x69 with
// NumLock; extended: grey navigation cluster, arrows, right Ctrl/Alt, numpad Enter and '/'.
// The remaining US-101 keys (OEM punctuation, Alt, CapsLock, NumLock, numpad operators, Pause, PrintScreen, Win,
// Menu) use the standard Win32 VK_* / scan code set 1 values (winuser.h; IBM PC AT scan code set 1).
const KEYMAP: Record<string, [number, number, number]> = {
    KeyA: [0x41, 0x1e, 0], KeyB: [0x42, 0x30, 0], KeyC: [0x43, 0x2e, 0], KeyD: [0x44, 0x20, 0],
    KeyE: [0x45, 0x12, 0], KeyF: [0x46, 0x21, 0], KeyG: [0x47, 0x22, 0], KeyH: [0x48, 0x23, 0],
    KeyI: [0x49, 0x17, 0], KeyJ: [0x4a, 0x24, 0], KeyK: [0x4b, 0x25, 0], KeyL: [0x4c, 0x26, 0],
    KeyM: [0x4d, 0x32, 0], KeyN: [0x4e, 0x31, 0], KeyO: [0x4f, 0x18, 0], KeyP: [0x50, 0x19, 0],
    KeyQ: [0x51, 0x10, 0], KeyR: [0x52, 0x13, 0], KeyS: [0x53, 0x1f, 0], KeyT: [0x54, 0x14, 0],
    KeyU: [0x55, 0x16, 0], KeyV: [0x56, 0x2f, 0], KeyW: [0x57, 0x11, 0], KeyX: [0x58, 0x2d, 0],
    KeyY: [0x59, 0x15, 0], KeyZ: [0x5a, 0x2c, 0],
    Digit1: [0x31, 0x02, 0], Digit2: [0x32, 0x03, 0], Digit3: [0x33, 0x04, 0], Digit4: [0x34, 0x05, 0],
    Digit5: [0x35, 0x06, 0], Digit6: [0x36, 0x07, 0], Digit7: [0x37, 0x08, 0], Digit8: [0x38, 0x09, 0],
    Digit9: [0x39, 0x0a, 0], Digit0: [0x30, 0x0b, 0],
    F1: [0x70, 0x3b, 0], F2: [0x71, 0x3c, 0], F3: [0x72, 0x3d, 0], F4: [0x73, 0x3e, 0], F5: [0x74, 0x3f, 0],
    F6: [0x75, 0x40, 0], F7: [0x76, 0x41, 0], F8: [0x77, 0x42, 0], F9: [0x78, 0x43, 0], F10: [0x79, 0x44, 0],
    F11: [0x7a, 0x57, 0], F12: [0x7b, 0x58, 0],
    Escape: [0x1b, 0x01, 0], Enter: [0x0d, 0x1c, 0], Tab: [0x09, 0x0f, 0], Backspace: [0x08, 0x0e, 0],
    Space: [0x20, 0x39, 0],
    PageUp: [0x21, 0x49, 1], PageDown: [0x22, 0x51, 1], End: [0x23, 0x4f, 1], Home: [0x24, 0x47, 1],
    ArrowLeft: [0x25, 0x4b, 1], ArrowUp: [0x26, 0x48, 1], ArrowRight: [0x27, 0x4d, 1], ArrowDown: [0x28, 0x50, 1],
    Insert: [0x2d, 0x52, 1], Delete: [0x2e, 0x53, 1],
    ShiftLeft: [0x10, 0x2a, 0], ShiftRight: [0x10, 0x36, 0],
    ControlLeft: [0x11, 0x1d, 0], ControlRight: [0x11, 0x1d, 1],
    AltLeft: [0x12, 0x38, 0], AltRight: [0x12, 0x38, 1],
    ScrollLock: [0x91, 0x46, 0], CapsLock: [0x14, 0x3a, 0], NumLock: [0x90, 0x45, 1], Pause: [0x13, 0x45, 0],
    PrintScreen: [0x2c, 0x37, 1], MetaLeft: [0x5b, 0x5b, 1], MetaRight: [0x5c, 0x5c, 1], ContextMenu: [0x5d, 0x5d, 1],
    Minus: [0xbd, 0x0c, 0], Equal: [0xbb, 0x0d, 0], BracketLeft: [0xdb, 0x1a, 0], BracketRight: [0xdd, 0x1b, 0],
    Backslash: [0xdc, 0x2b, 0], Semicolon: [0xba, 0x27, 0], Quote: [0xde, 0x28, 0], Backquote: [0xc0, 0x29, 0],
    Comma: [0xbc, 0x33, 0], Period: [0xbe, 0x34, 0], Slash: [0xbf, 0x35, 0], IntlBackslash: [0xe2, 0x56, 0],
    NumpadMultiply: [0x6a, 0x37, 0], NumpadSubtract: [0x6d, 0x4a, 0], NumpadAdd: [0x6b, 0x4e, 0],
    NumpadDivide: [0x6f, 0x35, 1], NumpadEnter: [0x0d, 0x1c, 1],
};
// Numpad digit keys: [VK with NumLock on (0x60..0x69), VK with NumLock off (non-extended navigation keys),
// scancode]. NumLock state is taken from KeyboardEvent.key (a digit → NumLock on).
const NUMPAD: Record<string, [number, number, number]> = {
    Numpad0: [0x60, 0x2d, 0x52], Numpad1: [0x61, 0x23, 0x4f], Numpad2: [0x62, 0x28, 0x50], Numpad3: [0x63, 0x22, 0x51],
    Numpad4: [0x64, 0x25, 0x4b], Numpad5: [0x65, 0x0c, 0x4c], Numpad6: [0x66, 0x27, 0x4d], Numpad7: [0x67, 0x24, 0x47],
    Numpad8: [0x68, 0x26, 0x48], Numpad9: [0x69, 0x21, 0x49], NumpadDecimal: [0x6e, 0x2e, 0x53],
};

/** → { vk, sc, ext } or null for an unmapped key (no message, as no VK exists for it in the table). */
export function mapKey(code: string, key: string): { vk: number, sc: number, ext: number } | null {
    const n = NUMPAD[code];
    if (n) {
        const numOn = key.length === 1 && ((key >= '0' && key <= '9') || key === '.' || key === ',');
        return { vk: numOn ? n[0] : n[1], sc: n[2], ext: 0 };
    }
    const m = KEYMAP[code];
    return m ? { vk: m[0], sc: m[1], ext: m[2] } : null;
}

/**
 * Keyboard lParam (WM_KEYDOWN / WM_KEYUP / WM_SYSKEY*): bits 0..15 repeat 1, 16..23 scancode, 24 extended,
 * 29 context (Alt down, SYS messages), 30 previous key state, 31 transition (1 = key up).
 *
 * Win32 keyboard docs.
 */
export function keyLParam(sc: number, ext: number, altCtx: boolean, prevDown: boolean, up: boolean): number {
    return (1 | (sc << 16) | (ext ? 1 << 24 : 0) | (altCtx ? 1 << 29 : 0) | (prevDown ? 1 << 30 : 0) | (up ? 1 << 31 : 0)) | 0;
}

/** Mouse coordinates in 800x600 surface space accounting for CSS scaling, clamped. */
function surfacePos(canvas: HTMLCanvasElement, e: MouseEvent): [number, number] {
    const r = canvas.getBoundingClientRect();
    let x = Math.floor((e.clientX - r.left) * SCREEN_W / r.width);
    let y = Math.floor((e.clientY - r.top) * SCREEN_H / r.height);
    x = x < 0 ? 0 : (x > SCREEN_W - 1 ? SCREEN_W - 1 : x);
    y = y < 0 ? 0 : (y > SCREEN_H - 1 ? SCREEN_H - 1 : y);
    return [x, y];
}

/** MK_ flags (winuser.h): MK_LBUTTON 1, MK_RBUTTON 2, MK_SHIFT 4, MK_CONTROL 8, MK_MBUTTON 0x10. */
function mkFlags(e: MouseEvent): number {
    return ((e.buttons & 1) ? 0x1 : 0) | ((e.buttons & 2) ? 0x2 : 0) | (e.shiftKey ? 0x4 : 0) |
           (e.ctrlKey ? 0x8 : 0) | ((e.buttons & 4) ? 0x10 : 0);
}

// Key-state resync ("lost key-up"). GetKeyState reads H.keyState, which only WM_KEYDOWN/WM_KEYUP
// update. A key-up the page never receives (window switched or a system shortcut taken while the key is held)
// would leave the key "down" for good; Win32 resynchronises a thread's key state with the physical keyboard, so the
// game never sees that. Every DOM mouse / keydown event carries the physical Shift / Ctrl / Alt state, so a
// modifier the event reports released has its down bit (0x80) cleared; the toggle bit is kept. No message is posted.
const MOD_VKS: [number, 'shiftKey' | 'ctrlKey' | 'altKey'][] = [[VK_SHIFT, 'shiftKey'], [VK_CONTROL, 'ctrlKey'], [VK_MENU, 'altKey']];
function resyncModifiers(e: MouseEvent | KeyboardEvent): void {
    for (const [vk, prop] of MOD_VKS) if (!e[prop]) H.keyState[vk] &= ~0x80;
}

function windowReady(): boolean {
    return H.hwnd !== 0 && !H.hwnd.destroyed;          // input before CreateWindowExA has no window to go to
}

function mouseRecord(message: number, canvas: HTMLCanvasElement, e: MouseEvent): void {
    resyncModifiers(e);
    const [x, y] = surfacePos(canvas, e);
    H.cursorPos.x = x;                                 // real-time position (GetCursorPos)
    H.cursorPos.y = y;
    if (!windowReady()) return;
    enqueueInput({ hwnd: H.hwnd, message, wParam: mkFlags(e), lParam: ((x & 0xffff) | ((y & 0xffff) << 16)) | 0,
                   key: '', ctrl: false, alt: false });
}

/** Enters the page's fullscreen mode, or leaves it (port_main.ts fits the canvas to the new size). */
function toggleFullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) {   // missing in old Safari (prefixed only): no fullscreen
        void document.documentElement.requestFullscreen().catch(() => {});   // refused: stays in the window
    }
}

/**
 * Installs the DOM listeners.
 *
 * Mouse down on the canvas; move/up on the window so that positions outside the canvas clamp to the screen edge (the
 * original popup covers the whole 800x600 screen). Keyboard on the window (the fullscreen popup always has the focus
 * and is never deactivated).
 */
export function installInput(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); });
    canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) mouseRecord(WM_LBUTTONDOWN, canvas, e);
        else if (e.button === 2) mouseRecord(WM_RBUTTONDOWN, canvas, e);
        else return;                                   // middle button: no handled message
        e.preventDefault();
    });
    window.addEventListener('mouseup', (e) => {
        if (e.button === 0) mouseRecord(WM_LBUTTONUP, canvas, e);
    });
    window.addEventListener('mousemove', (e) => {
        mouseRecord(WM_MOUSEMOVE, canvas, e);
    });
    let fullscreenKeyHeld = false;                     // Alt+Enter went down: its Enter key-up is not the game's
    const onKey = (e: KeyboardEvent, up: boolean) => {
        // Alt+Enter toggles the page's fullscreen mode, a browser feature: the game never sees the Enter (the
        // original ignores WM_SYSKEYDOWN; Windows handles it), only the Alt.
        if (e.code === 'Enter' || e.code === 'NumpadEnter') {
            if (!up && e.altKey && !e.ctrlKey) {
                e.preventDefault();
                if (!e.repeat) toggleFullscreen();
                fullscreenKeyHeld = true;
                return;
            }
            if (up && fullscreenKeyHeld) {
                fullscreenKeyHeld = false;
                return;
            }
        }
        const k = mapKey(e.code, e.key);
        if (!k) return;
        e.preventDefault();                            // the game receives F1..F12, Tab, Backspace, ...
        if (!windowReady()) return;
        if (!up) resyncModifiers(e);                   // keydown only: a modifier's own keyup reports it released
        const alt = e.altKey;
        const ctrl = e.ctrlKey;
        // F10 and any key with Alt held → WM_SYSKEY*. Alt with Ctrl (AltGr) stays WM_KEY* (Win32 rule).
        const sys = k.vk === VK_F10 || (k.vk === VK_MENU && !ctrl) || (alt && !ctrl);
        const message = up ? (sys ? WM_SYSKEYUP : WM_KEYUP) : (sys ? WM_SYSKEYDOWN : WM_KEYDOWN);
        const lParam = keyLParam(k.sc, k.ext, sys && alt, up ? true : e.repeat, up);
        enqueueInput({ hwnd: H.hwnd, message, wParam: k.vk, lParam, key: up ? '' : e.key, ctrl, alt });
    };
    window.addEventListener('keydown', (e) => onKey(e, false));
    window.addEventListener('keyup', (e) => onKey(e, true));
    // Page lost the focus: key-ups from now on go elsewhere, so every held key is released (down bits cleared,
    // toggle bits kept), as Win32 resynchronises the key state of a thread that is no longer receiving input.
    window.addEventListener('blur', () => {
        for (let vk = 0; vk < 256; vk++) H.keyState[vk] &= ~0x80;
        fullscreenKeyHeld = false;
    });
}
