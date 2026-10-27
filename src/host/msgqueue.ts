// The USER32 message queue and timers (GetMessageA, PostMessageA, SetTimer) emulated on the browser main thread.
//
// The original GetMessageA blocks; here the game runs on the browser main thread and WinMain's loop is
// inverted (winmain.ts). This module provides the non-blocking retrieval `hostGetMessage(msg)` (steps 1..6
// below; the final "wait" step is replaced by the scheduler in winmain.ts yielding to the browser), plus
// `hostPeekMessage()` and `hostNextTimerDelay()` for that scheduler. These are host helpers, not original
// functions.
//
// Queue records (host objects, not game structs):
//   { hwnd, message, wParam, lParam, time, x, y, key, ctrl, alt }
//   time = GetTickCount at enqueue, (x, y) = cursor position at enqueue (MSG.pt, never read by the game),
//   key/ctrl/alt = KeyboardEvent.key and modifiers captured with a keyboard message (used only by
//   TranslateMessage).
import { H } from './state.ts';
import { hostTickMs } from '../runtime/hosttime.ts';
import type { ChildWindow, Hwnd, LParam, QueuedMessage, TimerProc, WParam, WndProc } from './state.ts';
import type { WinMsg } from '../port/structs.ts';

// An input record before enqueueInput stamps its time and cursor position.
export type InputRecord = Omit<QueuedMessage, 'time' | 'x' | 'y'> & Partial<Pick<QueuedMessage, 'time' | 'x' | 'y'>>;

// Message numbers (Win32 SDK winuser.h values).
export const WM_CREATE = 0x1;
export const WM_DESTROY = 0x2;         // handler 0x41bac1
export const WM_PAINT = 0xf;           // (UpdateWindow)
export const WM_CLOSE = 0x10;
export const WM_QUIT = 0x12;
export const WM_ACTIVATEAPP = 0x1c;    // handler 0x41ae6e
export const WM_SETCURSOR = 0x20;      // handler 0x41ae88
export const WM_KEYDOWN = 0x100;       // handler 0x41b209
export const WM_KEYUP = 0x101;         // (key-state table only)
export const WM_CHAR = 0x102;          // handler 0x41b196 (TranslateMessage)
export const WM_SYSKEYDOWN = 0x104;    // (F10, Alt+key; DefWindowProc only)
export const WM_SYSKEYUP = 0x105;      // (key-state table only)
export const WM_TIMER = 0x113;         // handler 0x41aeae
export const WM_MOUSEMOVE = 0x200;     // handler 0x41b9c5
export const WM_LBUTTONDOWN = 0x201;   // handler 0x41b709
export const WM_LBUTTONUP = 0x202;     // handler 0x41b905
export const WM_RBUTTONDOWN = 0x204;   // handler 0x41b995
export const HTCLIENT = 1;             // WM_SETCURSOR lParam low word

// ---- window send (SendMessage semantics) ----
// Main game window: the registered window procedure (mainWindowProc, from RegisterClassA @0x419fe4) called
// synchronously. Child host windows (the MCIWnd video window owned by the video module)
// carry their own host procedure `hostWndProc(hwnd, msg, wParam, lParam)` (contract documented in state.ts).
// Anything else (0, destroyed window) → 0 without a call, as SendMessage to an invalid window fails.
export function hostSend(hwnd: Hwnd, message: number, wParam: WParam, lParam: LParam): any {
    if (hwnd === 0 || hwnd.destroyed) return 0;
    if (hwnd === H.hwnd) return (H.wndProc as WndProc)(hwnd, message, wParam, lParam);
    if ((hwnd as ChildWindow).hostWndProc) return (hwnd as ChildWindow).hostWndProc(hwnd as ChildWindow, message, wParam, lParam);
    return 0;
}

// The pump scheduler (winmain.ts) installs H.wake; producers call it after queueing (the scheduler yields to
// the browser until the next input event or the earliest timer due time).
export function wakeHost(): void {
    if (H.wake) H.wake();
}

// ---- producers ----
// Posted FIFO: PostMessageA and TranslateMessage's WM_CHAR.
export function enqueuePosted(hwnd: Hwnd, message: number, wParam: WParam, lParam: LParam): void {
    H.msgQueue.posted.push({
        hwnd, message, wParam, lParam, time: hostTickMs(), x: H.cursorPos.x, y: H.cursorPos.y,
        key: '', ctrl: false, alt: false,
    });
    wakeHost();
}

// Input FIFO, filled by the DOM handlers in input.ts.
// Step 1: if the last queued input message is WM_MOUSEMOVE, a new WM_MOUSEMOVE replaces it.
export function enqueueInput(rec: InputRecord): void {
    const q = H.msgQueue.input;
    rec.time = hostTickMs();                                  // MSG.time = GetTickCount at enqueue
    rec.x = H.cursorPos.x;                                    // MSG.pt = cursor position at enqueue
    rec.y = H.cursorPos.y;
    if (rec.message === WM_MOUSEMOVE && q.length > 0 && q[q.length - 1].message === WM_MOUSEMOVE) {
        q[q.length - 1] = rec as QueuedMessage;
    } else {
        q.push(rec as QueuedMessage);
    }
    wakeHost();
}

// ---- timers: {hwnd, id, period, proc, nextDue, ready} (state.ts HostTimer), keyed by window and id ----
function timerKey(hwnd: Hwnd, id: number): string {
    return hwnd === 0 ? '0:' + (id >>> 0) : 'w' + hwnd.hostId + ':' + (id >>> 0);
}
export function timerSet(hwnd: Hwnd, id: number, period: number, proc: TimerProc | 0): void {
    const now = hostTickMs();
    // UNVERIFIED: replacing an existing timer clears its pending WM_TIMER flag here; the game always calls
    // KillTimer first (sub_4198a0 @0x4199c4) except for the very first SetTimer (sub_419f10 @0x41a316).
    H.timers.set(timerKey(hwnd, id), {
        hwnd, id: id >>> 0, period: period >>> 0, proc,
        nextDue: (now + (period >>> 0)) >>> 0,                // next due = now + period (no quantisation)
        ready: false,
    });
}
export function timerKill(hwnd: Hwnd, id: number): boolean {
    return H.timers.delete(timerKey(hwnd, id));               // removes the timer and its pending WM_TIMER flag
}
export function timersKillWindow(hwnd: Hwnd): void {
    for (const [k, t] of H.timers) if (t.hwnd === hwnd) H.timers.delete(k);
}
// Step 2: for each timer with now >= nextDue: ready = true; nextDue = now + period (one pending WM_TIMER at
// most; expirations during a long handler/Sleep coalesce). UNVERIFIED approximation of USER32 internals.
function updateTimers(now: number): void {
    for (const t of H.timers.values()) {
        if (((now - t.nextDue) | 0) >= 0) {                   // wrap-safe now >= nextDue on the 32-bit tick
            t.ready = true;
            t.nextDue = (now + t.period) >>> 0;
        }
    }
}

// ---- message-time key state (GetKeyState; step 5) ----
function updateKeyState(rec: QueuedMessage): void {
    const vk = (rec.wParam as number) & 0xff;                  // input records carry a virtual key
    if (rec.message === WM_KEYDOWN || rec.message === WM_SYSKEYDOWN) {
        // Toggle bit 0 flips on an up→down transition (autorepeat keeps it). Win32 GetKeyState semantics.
        if ((H.keyState[vk] & 0x80) === 0) H.keyState[vk] ^= 0x01;
        H.keyState[vk] |= 0x80;
    } else if (rec.message === WM_KEYUP || rec.message === WM_SYSKEYUP) {
        H.keyState[vk] &= ~0x80;
    }
}

// The keyboard record most recently returned by hostGetMessage (TranslateMessage reads the KeyboardEvent.key
// captured with the WM_KEYDOWN).
let lastRetrieved: QueuedMessage | null = null;
export function lastRetrievedMessage(): QueuedMessage | null {
    return lastRetrieved;
}

// Fill a W32_MSG struct (zeroInit 'W32_MSG': +0 hwnd, +4 message, +8 wParam, +0xc lParam, +0x10 time,
// +0x14 W32_POINT pt).
function fillMsg(msg: WinMsg, hwnd: Hwnd, message: number, wParam: WParam, lParam: LParam, time: number, x: number, y: number): void {
    msg.hwnd = hwnd;
    msg.message = message;
    msg.wParam = wParam;
    msg.lParam = lParam;
    msg.time = time >>> 0;
    msg.pt.x = x | 0;
    msg.pt.y = y | 0;
}

// Non-blocking GetMessageA(msg, 0, 0, 0) (steps 1..6). Returns 1 (message filled), 0 (WM_QUIT
// filled) or -1 (nothing available: the original would block here; the caller yields to the browser).
export function hostGetMessage(msg: WinMsg): number {
    const q = H.msgQueue;
    const now = hostTickMs();
    // Step 1: input is already in q.input (DOM handlers enqueue directly on the main thread).
    updateTimers(now);                                        // step 2
    if (q.posted.length > 0) {                                // step 3: posted
        const rec = q.posted.shift() as QueuedMessage;
        lastRetrieved = rec;
        fillMsg(msg, rec.hwnd, rec.message, rec.wParam, rec.lParam, rec.time, rec.x, rec.y);
        return 1;
    }
    if (q.quitPending) {                                      // step 4: WM_QUIT (UNVERIFIED placement)
        q.quitPending = false;                                // the quit flag is consumed by the retrieval
        lastRetrieved = null;
        fillMsg(msg, 0, WM_QUIT, q.exitCode, 0, now, H.cursorPos.x, H.cursorPos.y);
        return 0;
    }
    if (q.input.length > 0) {                                 // step 5: input
        const rec = q.input.shift() as QueuedMessage;
        updateKeyState(rec);
        if (rec.message >= WM_MOUSEMOVE && rec.message <= WM_RBUTTONDOWN) {
            // Mouse message: first send WM_SETCURSOR (wParam = hwnd, lParam = HTCLIENT | msg << 16).
            hostSend(rec.hwnd, WM_SETCURSOR, rec.hwnd as WParam, (HTCLIENT | (rec.message << 16)) | 0);
        }
        lastRetrieved = rec;
        fillMsg(msg, rec.hwnd, rec.message, rec.wParam, rec.lParam, rec.time, rec.x, rec.y);
        return 1;
    }
    for (const t of H.timers.values()) {                      // step 6: WM_TIMER
        if (t.ready) {
            t.ready = false;
            lastRetrieved = null;
            // wParam = id, lParam = TIMERPROC (0 at both game sites, @0x41a30b / sub_4198a0), hwnd = timer hwnd.
            fillMsg(msg, t.hwnd, WM_TIMER, t.id, t.proc, now, H.cursorPos.x, H.cursorPos.y);
            return 1;
        }
    }
    return -1;                                                // step 7 replaced by the scheduler
}

// True when hostGetMessage would return a message now (a queued message or a due timer). Runs the same timer
// update as step 2.
export function hostPeekMessage(): boolean {
    const q = H.msgQueue;
    if (q.posted.length > 0 || q.quitPending || q.input.length > 0) return true;
    updateTimers(hostTickMs());
    for (const t of H.timers.values()) if (t.ready) return true;
    return false;
}

// Milliseconds until the earliest timer falls due (0 if one is ready), or -1 if there is no timer.
export function hostNextTimerDelay(): number {
    const now = hostTickMs();
    let best = -1;
    for (const t of H.timers.values()) {
        const d = t.ready ? 0 : Math.max(0, (t.nextDue - now) | 0);
        if (best < 0 || d < best) best = d;
    }
    return best;
}
