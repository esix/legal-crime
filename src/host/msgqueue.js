// msgqueue.js — USER32 message queue and timers for the main-thread host
// (docs/specs/host-layer.md §3.3, §3.5; host-layer.json imports GetMessageA / SetTimer / PostMessageA).
//
// The original GetMessageA blocks; per the user decision of 2026-10-13 (§3.5) the game runs on the
// browser main thread and WinMain's loop is inverted (src/host/winmain.js). This module provides the
// non-blocking retrieval `hostGetMessage(msg)` (= §3.3 steps 1..6; step 7 "wait" is replaced by the
// scheduler in winmain.js yielding to the browser), plus `hostPeekMessage()` and `hostNextTimerDelay()`
// for that scheduler. These are host helpers, not original functions.
//
// Queue records (host objects, not game structs):
//   { hwnd, message, wParam, lParam, time, x, y, key, ctrl, alt }
//   time = GetTickCount at enqueue, (x, y) = cursor position at enqueue (MSG.pt, §3.3: never read by the
//   game), key/ctrl/alt = KeyboardEvent.key and modifiers captured with a keyboard message (§7, used only by
//   TranslateMessage).
import { H } from './state.js';
import { hostTickMs } from '../runtime/hosttime.js';
import { callAddr } from '../runtime/fnreg.js';

// Message numbers (Win32 SDK winuser.h values, as listed in host-layer.json "messages" / §2.3).
export const WM_CREATE = 0x1;          // §2.2
export const WM_DESTROY = 0x2;         // §2.3 handler 0x41bac1
export const WM_PAINT = 0xf;           // §2.2 (UpdateWindow)
export const WM_CLOSE = 0x10;          // §2.4
export const WM_QUIT = 0x12;           // §3.3 step 4
export const WM_ACTIVATEAPP = 0x1c;    // §2.3 handler 0x41ae6e
export const WM_SETCURSOR = 0x20;      // §2.3 handler 0x41ae88
export const WM_KEYDOWN = 0x100;       // §2.3 handler 0x41b209
export const WM_KEYUP = 0x101;         // §7 (key-state table only)
export const WM_CHAR = 0x102;          // §2.3 handler 0x41b196 (TranslateMessage)
export const WM_SYSKEYDOWN = 0x104;    // §7 (F10, Alt+key; DefWindowProc only)
export const WM_SYSKEYUP = 0x105;      // §7 (key-state table only)
export const WM_TIMER = 0x113;         // §2.3 handler 0x41aeae
export const WM_MOUSEMOVE = 0x200;     // §2.3 handler 0x41b9c5
export const WM_LBUTTONDOWN = 0x201;   // §2.3 handler 0x41b709
export const WM_LBUTTONUP = 0x202;     // §2.3 handler 0x41b905
export const WM_RBUTTONDOWN = 0x204;   // §2.3 handler 0x41b995
export const HTCLIENT = 1;             // §3.3 step 5: WM_SETCURSOR lParam low word

// ---- window send (SendMessage semantics, §3.3 last paragraph) ----
// Main game window: the registered window procedure (VA 0x4192b0 from RegisterClassA @0x419fe4) called
// synchronously with callAddr (§2.2). Child host windows (the MCIWnd video window owned by the video module)
// carry their own host procedure `hostWndProc(hwnd, msg, wParam, lParam)` (contract documented in state.js).
// Anything else (0, destroyed window) → 0 without a call, as SendMessage to an invalid window fails.
export function hostSend(hwnd, message, wParam, lParam) {
    if (hwnd === 0 || hwnd.destroyed) return 0;
    if (hwnd === H.hwnd) return callAddr(H.wndProcVA, hwnd, message, wParam, lParam);
    if (hwnd.hostWndProc) return hwnd.hostWndProc(hwnd, message, wParam, lParam);
    return 0;
}

// The pump scheduler (winmain.js) installs H.wake; producers call it after queueing (§3.5 "yields to the
// browser until the next input event or the earliest timer due time").
export function wakeHost() {
    if (H.wake) H.wake();
}

// ---- producers ----
// Posted queue (§3.3 state "posted" FIFO): PostMessageA and TranslateMessage's WM_CHAR.
export function enqueuePosted(hwnd, message, wParam, lParam) {
    H.msgQueue.posted.push({
        hwnd, message, wParam, lParam, time: hostTickMs(), x: H.cursorPos.x, y: H.cursorPos.y,
        key: '', ctrl: false, alt: false,
    });
    wakeHost();
}

// Input queue (§3.3 state "input" FIFO), filled by the DOM handlers in input.js.
// §3.3 step 1: if the last queued input message is WM_MOUSEMOVE, a new WM_MOUSEMOVE replaces it.
export function enqueueInput(rec) {
    const q = H.msgQueue.input;
    rec.time = hostTickMs();                                  // §3.3: MSG.time = GetTickCount at enqueue
    rec.x = H.cursorPos.x;                                    // §3.3: MSG.pt = cursor position at enqueue
    rec.y = H.cursorPos.y;
    if (rec.message === WM_MOUSEMOVE && q.length > 0 && q[q.length - 1].message === WM_MOUSEMOVE) {
        q[q.length - 1] = rec;
    } else {
        q.push(rec);
    }
    wakeHost();
}

// ---- timers (§3.3 state: {hwnd, id, period, nextDue, ready}) ----
function timerKey(hwnd, id) {
    return hwnd === 0 ? '0:' + (id >>> 0) : 'w' + hwnd.hostId + ':' + (id >>> 0);
}
export function timerSet(hwnd, id, period, proc) {
    const now = hostTickMs();
    // UNVERIFIED: replacing an existing timer clears its pending WM_TIMER flag here; the game always calls
    // KillTimer first (sub_4198a0 @0x4199c4) except for the very first SetTimer (sub_419f10 @0x41a316).
    H.timers.set(timerKey(hwnd, id), {
        hwnd, id: id >>> 0, period: period >>> 0, proc,
        nextDue: (now + (period >>> 0)) >>> 0,                // §10 SetTimer: next due = now + period (no quantisation, Q-TIME-2)
        ready: false,
    });
}
export function timerKill(hwnd, id) {
    return H.timers.delete(timerKey(hwnd, id));               // §10 KillTimer: remove the timer and its pending WM_TIMER flag
}
export function timersKillWindow(hwnd) {
    for (const [k, t] of H.timers) if (t.hwnd === hwnd) H.timers.delete(k);
}
// §3.3 step 2: for each timer with now >= nextDue: ready = true; nextDue = now + period (one pending WM_TIMER at
// most; expirations during a long handler/Sleep coalesce). UNVERIFIED approximation of USER32 internals (§3.3).
function updateTimers(now) {
    for (const t of H.timers.values()) {
        if (((now - t.nextDue) | 0) >= 0) {                   // wrap-safe now >= nextDue on the 32-bit tick
            t.ready = true;
            t.nextDue = (now + t.period) >>> 0;
        }
    }
}

// ---- message-time key state (§7 GetKeyState; §3.3 step 5) ----
function updateKeyState(rec) {
    const vk = rec.wParam & 0xff;
    if (rec.message === WM_KEYDOWN || rec.message === WM_SYSKEYDOWN) {
        // Toggle bit 0 flips on an up→down transition (autorepeat keeps it). Win32 GetKeyState semantics.
        if ((H.keyState[vk] & 0x80) === 0) H.keyState[vk] ^= 0x01;
        H.keyState[vk] |= 0x80;
    } else if (rec.message === WM_KEYUP || rec.message === WM_SYSKEYUP) {
        H.keyState[vk] &= ~0x80;
    }
}

// The keyboard record most recently returned by hostGetMessage (TranslateMessage reads its captured
// KeyboardEvent.key, §7 "from the KeyboardEvent.key captured with the WM_KEYDOWN").
let lastRetrieved = null;
export function lastRetrievedMessage() {
    return lastRetrieved;
}

// Fill a W32_MSG struct (zeroInit 'W32_MSG': +0 hwnd, +4 message, +8 wParam, +0xc lParam, +0x10 time,
// +0x14 W32_POINT pt) — sub_41ebd5 [ebp-0x11c].
function fillMsg(msg, hwnd, message, wParam, lParam, time, x, y) {
    msg.field_0x0 = hwnd;
    msg.field_0x4 = message;
    msg.field_0x8 = wParam;
    msg.field_0xc = lParam;
    msg.field_0x10 = time >>> 0;
    msg.field_0x14.field_0x0 = x | 0;
    msg.field_0x14.field_0x4 = y | 0;
}

// Non-blocking GetMessageA(msg, 0, 0, 0) (§3.3 steps 1..6, §3.5). Returns 1 (message filled), 0 (WM_QUIT
// filled) or -1 (nothing available: the original would block here; the caller yields to the browser).
export function hostGetMessage(msg) {
    const q = H.msgQueue;
    const now = hostTickMs();
    // Step 1: input is already in q.input (DOM handlers enqueue directly on the main thread, §3.5).
    updateTimers(now);                                        // step 2
    if (q.posted.length > 0) {                                // step 3: posted
        const r = q.posted.shift();
        lastRetrieved = r;
        fillMsg(msg, r.hwnd, r.message, r.wParam, r.lParam, r.time, r.x, r.y);
        return 1;
    }
    if (q.quitPending) {                                      // step 4: WM_QUIT (UNVERIFIED placement, §3.3)
        q.quitPending = false;                                // the quit flag is consumed by the retrieval
        lastRetrieved = null;
        fillMsg(msg, 0, WM_QUIT, q.exitCode, 0, now, H.cursorPos.x, H.cursorPos.y);
        return 0;
    }
    if (q.input.length > 0) {                                 // step 5: input
        const r = q.input.shift();
        updateKeyState(r);
        if (r.message >= WM_MOUSEMOVE && r.message <= WM_RBUTTONDOWN) {
            // Mouse message: first send WM_SETCURSOR (wParam = hwnd, lParam = HTCLIENT | msg << 16).
            hostSend(r.hwnd, WM_SETCURSOR, r.hwnd, (HTCLIENT | (r.message << 16)) | 0);
        }
        lastRetrieved = r;
        fillMsg(msg, r.hwnd, r.message, r.wParam, r.lParam, r.time, r.x, r.y);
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
    return -1;                                                // step 7 replaced by the scheduler (§3.5)
}

// True when hostGetMessage would return a message now (§3.5 "while hostPeekMessage has a message or a due
// timer"). Runs the same timer update as step 2.
export function hostPeekMessage() {
    const q = H.msgQueue;
    if (q.posted.length > 0 || q.quitPending || q.input.length > 0) return true;
    updateTimers(hostTickMs());
    for (const t of H.timers.values()) if (t.ready) return true;
    return false;
}

// Milliseconds until the earliest timer falls due (0 if one is ready), or -1 if there is no timer.
export function hostNextTimerDelay() {
    const now = hostTickMs();
    let best = -1;
    for (const t of H.timers.values()) {
        const d = t.ready ? 0 : Math.max(0, (t.nextDue - now) | 0);
        if (best < 0 || d < best) best = d;
    }
    return best;
}
