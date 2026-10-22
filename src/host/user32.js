// user32.js — USER32 window / message / timer / input-state / cursor imports of Capone.EXE for the main-thread
// host (docs/specs/host-layer.md §2.2–§2.4, §3.3, §3.5, §7, §10; host-layer.json "imports").
// Each export has the exact import name used by src/runtime/win32.js.
//
// Not implemented here (owned by other host modules): FillRect / FrameRect (GDI drawing, §5: gdi.js), GetWindowRect /
// MoveWindow / MCIWndCreateA (video window, §6.3: mm.js). SendMessageA / DestroyWindow / DispatchMessageA forward to a
// child window's host procedure (contract in state.js) for the MCIWnd window (mm.js registers it as a child).
import { H } from './state.js';
import { callAddr } from '../runtime/fnreg.js';
import { i16 } from '../runtime/mem.js';
import {
    hostSend, enqueuePosted, wakeHost, timerSet, timerKill, timersKillWindow, lastRetrievedMessage,
    WM_CREATE, WM_DESTROY, WM_PAINT, WM_CLOSE, WM_ACTIVATEAPP, WM_KEYDOWN, WM_CHAR, WM_TIMER,
} from './msgqueue.js';
import { cursorCss } from './cursor.js';
import { rsrcLoadCursor, rsrcLoadIcon } from './resources.js';
import { cstrToJs, cp1251Byte } from './text.js';

let nextWindowId = 1;   // host window identity (timer keys); not visible to the game

// Child host windows (MCIWnd video window, §6.3) are created by the video module, which calls this helper so
// that DestroyWindow of the main window also destroys them (§10 DestroyWindow "destroy child windows").
// Required child shape: { destroyed: false, hostWndProc(hwnd, msg, wParam, lParam), hostDestroy(hwnd) }.
// A child that already carries a `kind` (mm.js MCIWndCreateA: kind 'MCIWnd', tested by mm.js isMciWnd) keeps it.
export function hostRegisterChildWindow(parent, child) {
    child.hostId = nextWindowId++;
    if (!child.kind) child.kind = 'child';
    child.parent = parent;
    child.destroyed = false;
    if (parent !== 0 && parent.children) parent.children.push(child);
    return child;
}

// ---------------------------------------------------------------------------------------------------------
// RegisterClassA — IAT 0x401f98; sub_419f10 @0x41a051 with the WNDCLASSA at [ebp-0xa4] (CApp_part2.js:191:
// zeroInit({}, 'W32_WNDCLASSA'), keys field_0x0..field_0x24 per _layouts_extra.json: +0 style 3,
// +4 lpfnWndProc 0x4192b0, +0x10 hInstance, +0x14 hIcon, +0x18 hCursor, +0x1c hbrBackground,
// +0x20 lpszMenuName 0, +0x24 lpszClassName VA 0x478a7a "Legal Crime"). §2.2.
// Result ignored by the game (0x41a051 is followed by GetSystemMetrics without a test).
export function RegisterClassA(wc) {
    H.wndClass = {
        name: cstrToJs(wc.field_0x24),
        style: wc.field_0x0,
        wndProcVA: wc.field_0x4,
        hInstance: wc.field_0x10,
        hIcon: wc.field_0x14,
        hCursor: wc.field_0x18,
        hbrBackground: wc.field_0x1c,
    };
    H.wndProcVA = wc.field_0x4;                            // dispatch = callAddr(0x4192b0, ...) (§2.2)
    // UNVERIFIED: ATOM value; registered class atoms lie in 0xC000..0xFFFF (Win32 RegisterClass). Never read.
    return 0xc000;
}

// CreateWindowExA — IAT 0x401fa0; sub_419f10 @0x41a087 (CApp_part2.js:197):
// CreateWindowExA(0, 0x478a7a "Legal Crime", 0x476950 title, WS_POPUP 0x80000000, 0, 0, cx, cy, 0, 0, hInst, 0).
// §10: create the window object; synchronously send WM_CREATE (handler 0x41add5 → DefWindowProcA → 0); return
// the HWND (non-zero object). Q-UI-2: the title does not change document.title.
export function CreateWindowExA(dwExStyle, lpClassName, lpWindowName, dwStyle, x, y, nWidth, nHeight,
                                hWndParent, hMenu, hInstance, lpParam) {
    if (!H.wndClass || cstrToJs(lpClassName).toUpperCase() !== H.wndClass.name.toUpperCase()) {
        return 0;                                          // class not registered (Win32 ERROR_CANNOT_FIND_WND_CLASS)
    }
    const hwnd = {
        hostId: nextWindowId++, kind: 'main', className: H.wndClass.name, title: cstrToJs(lpWindowName),
        exStyle: dwExStyle, style: dwStyle, x, y, cx: nWidth, cy: nHeight, parent: hWndParent, hInstance,
        visible: false, destroyed: false, children: [],
    };
    H.hwnd = hwnd;
    // UNVERIFIED: lParam of WM_CREATE is LPCREATESTRUCT; no W32_CREATESTRUCT layout exists and the handler
    // forwards WM_CREATE to DefWindowProcA without reading it (0x41add5 → 0x41bba9), so 0 is passed.
    const r = hostSend(hwnd, WM_CREATE, 0, 0);
    if ((r | 0) === -1) {                                  // Win32: -1 from WM_CREATE aborts creation
        DestroyWindow(hwnd);
        return 0;
    }
    return hwnd;
}

// ShowWindow — IAT 0x401fa4; sub_419f10 @0x41a0a1 ShowWindow(hwnd, nCmdShow = 10). §2.2/§10: mark visible,
// synchronously send WM_ACTIVATEAPP wParam 1 (handler 0x41ae6e stores it in CApp+0xc; WM_TIMER skips drawing
// while +0xc == 0 @0x41af69). Returns 0 (window was hidden). Q-UI-6: never deactivated afterwards.
export function ShowWindow(hWnd, nCmdShow) {
    if (hWnd === 0 || hWnd.destroyed) return 0;
    const wasVisible = hWnd.visible ? 1 : 0;
    hWnd.visible = true;
    if (!wasVisible) {
        // UNVERIFIED: lParam of WM_ACTIVATEAPP is the other thread's id; not read by the handler (0x41ae6e).
        hostSend(hWnd, WM_ACTIVATEAPP, 1, 0);
    }
    return wasVisible;
}

// UpdateWindow — IAT 0x401fa8; sub_419f10 @0x41a0a8. §10: synchronously send WM_PAINT once (forwarded to
// DefWindowProcA, which validates). Returns 1.
export function UpdateWindow(hWnd) {
    if (hWnd === 0 || hWnd.destroyed) return 0;
    hostSend(hWnd, WM_PAINT, 0, 0);
    return 1;
}

// DestroyWindow — IAT 0x401f88; sub_4192e0 @0x4192eb (main window, after sub_419251 freed the app) and sub_4681f8
// (C4681e0.js:29, the MCIWnd window). §10: main window → send WM_DESTROY synchronously (handler 0x41bac1:
// G.data_477998 = 0, CD stop, sub_41d255(2), PostQuitMessage(0)), destroy child windows, mark destroyed, return 1.
// MCIWnd window → its host module stops and removes the video overlay (child.hostDestroy), return 1.
export function DestroyWindow(hWnd) {
    if (hWnd === 0 || hWnd.destroyed) return 0;            // invalid window handle → FALSE
    if (hWnd.kind === 'main') {
        hostSend(hWnd, WM_DESTROY, 0, 0);
        // Win32 order: WM_DESTROY to the parent first, then the children are destroyed.
        for (const c of hWnd.children.slice()) DestroyWindow(c);
        timersKillWindow(hWnd);                            // timers of a destroyed window are removed (Win32)
        hWnd.visible = false;
        hWnd.destroyed = true;
        return 1;
    }
    // child host window
    if (hWnd.hostDestroy) hWnd.hostDestroy(hWnd);
    hWnd.destroyed = true;
    if (hWnd.parent && hWnd.parent.children) {
        const i = hWnd.parent.children.indexOf(hWnd);
        if (i >= 0) hWnd.parent.children.splice(i, 1);
    }
    timersKillWindow(hWnd);
    return 1;
}

// DefWindowProcA — IAT 0x401fb4; sub_41adb0 forwards every message except WM_SETCURSOR (0x41bba9..0x41bbb3,
// CApp_part3.js:1057) and returns its result. §10: WM_CLOSE (0x10) → DestroyWindow(hwnd), return 0. Alt+F4
// (Q-IN-4) not emulated. Everything else returns 0 with no side effect (WM_PAINT validates).
export function DefWindowProcA(hWnd, Msg, wParam, lParam) {
    if (Msg === WM_CLOSE) {
        DestroyWindow(hWnd);
        return 0;
    }
    return 0;
}

// GetMessageA — IAT 0x401fc8; WinMain sub_41ebd5 @0x41ecc3 / 0x41ed06 only. Replaced per §3.5 by the inverted
// loop in src/host/winmain.js (hostGetMessage in msgqueue.js); a direct call cannot block on the main thread.
export function GetMessageA(lpMsg, hWnd, wMsgFilterMin, wMsgFilterMax) {
    throw new Error('GetMessageA: use winmain pump (host-layer.md §3.5)');
}

// TranslateMessage — IAT 0x401fc0; WinMain @0x41ece6 for every message. §7/§10: for WM_KEYDOWN carrying a
// character (KeyboardEvent.key captured with the event) post WM_CHAR (0x102), wParam = cp1251 byte, same lParam.
// Enter 0x0D, Esc 0x1B, Backspace 0x08, Tab 0x09; Ctrl+letter → 0x01..0x1A; unmappable → none. No WM_DEADCHAR
// (Q-IN-3); no WM_SYSCHAR (§10 covers WM_KEYDOWN only). Returns 1 if posted else 0.
export function TranslateMessage(lpMsg) {
    if (lpMsg.field_0x4 !== WM_KEYDOWN) return 0;
    const r = lastRetrievedMessage();
    // The record just returned by hostGetMessage is the one WinMain passes here (0x41ecc3 → 0x41ece6).
    if (!r || r.message !== WM_KEYDOWN || r.wParam !== lpMsg.field_0x8) return 0;
    const vk = lpMsg.field_0x8 & 0xff;
    let ch = -1;
    if (r.ctrl && !r.alt) {
        // Ctrl+letter → 0x01..0x1A, by virtual key (layout-independent, as Win32 ToAscii with Ctrl down).
        if (vk >= 0x41 && vk <= 0x5a) ch = vk - 0x40;
        // UNVERIFIED: other Ctrl combinations (Ctrl+[ etc.) produce no character here (§7 lists only letters).
    } else if (r.key === 'Enter') {
        ch = 0x0d;
    } else if (r.key === 'Escape') {
        ch = 0x1b;
    } else if (r.key === 'Backspace') {
        ch = 0x08;
    } else if (r.key === 'Tab') {
        ch = 0x09;
    } else if (r.key.length === 1) {
        ch = cp1251Byte(r.key);
    }
    if (ch < 0) return 0;
    enqueuePosted(lpMsg.field_0x0, WM_CHAR, ch, lpMsg.field_0xc);
    return 1;
}

// DispatchMessageA — IAT 0x401fc4; WinMain @0x41ecf3. §10: game window → callAddr(0x4192b0, hwnd, message,
// wParam, lParam); MCIWnd window → its host procedure; hwnd 0 → 0. WM_TIMER with lParam != 0 calls the TIMERPROC
// (never the case: both SetTimer sites pass NULL).
export function DispatchMessageA(lpMsg) {
    const hwnd = lpMsg.field_0x0;
    if (lpMsg.field_0x4 === WM_TIMER && lpMsg.field_0xc !== 0) {
        return callAddr(lpMsg.field_0xc, hwnd, WM_TIMER, lpMsg.field_0x8, lpMsg.field_0x10);
    }
    if (hwnd === 0) return 0;
    return hostSend(hwnd, lpMsg.field_0x4, lpMsg.field_0x8, lpMsg.field_0xc);
}

// PostMessageA — IAT 0x401fb8; 28 sites post WM_CLOSE (0x10) to the main window, sub_419310 posts 0x3e9.
// §10: append {hwnd, msg, wParam, lParam} to the posted queue (hwnd 0 = thread message); wake; return 1.
export function PostMessageA(hWnd, Msg, wParam, lParam) {
    if (hWnd !== 0 && (typeof hWnd !== 'object' || hWnd.destroyed)) return 0;  // invalid window handle (Win32)
    enqueuePosted(hWnd, Msg, wParam, lParam);
    return 1;
}

// PostQuitMessage — IAT 0x401fb0; WM_DESTROY handler @0x41badb PostQuitMessage(0). §10: quitPending = true,
// exitCode = arg (§3.3 step 4 returns WM_QUIT once the posted queue is empty).
export function PostQuitMessage(nExitCode) {
    H.msgQueue.quitPending = true;
    H.msgQueue.exitCode = nExitCode;
    wakeHost();
}

// SendMessageA — IAT 0x401f84; only sub_468215 (C4681e0.js:97) SendMessageA(mciHwnd, 0x806 MCIWndPlay, 0, 0).
// Synchronous send: main window → window procedure; child (MCIWnd) → its host procedure owned by the video
// module (§10 "Start playback of the overlay video; return 0 or an MCI error"). Invalid window → 0.
export function SendMessageA(hWnd, Msg, wParam, lParam) {
    return hostSend(hWnd, Msg, wParam, lParam);
}

// SetTimer — IAT 0x401fac; sub_419f10 @0x41a316 SetTimer(hwnd, 1, CApp+0xe89c, NULL) (initial 0x7e) and
// sub_4198a0 (CApp_part1.js:456) after KillTimer. §10: create/replace timer id for hwnd: period ms, next due =
// now + period; WM_TIMER (wParam = id, lParam = 0) is synthesised by the message retrieval (§3.3). Returns 1.
export function SetTimer(hWnd, nIDEvent, uElapse, lpTimerFunc) {
    if (hWnd !== 0 && hWnd.destroyed) return 0;
    timerSet(hWnd, nIDEvent, uElapse, lpTimerFunc);
    wakeHost();
    return 1;
}

// KillTimer — IAT 0x401f8c; sub_4198a0 @0x4199cc KillTimer(G.data_477998, 1) (result ignored). §10: remove the
// timer and its pending WM_TIMER flag. Returns 1 if a timer was removed, 0 otherwise (Win32; the spec's
// "return 1" is the only case the game reaches).
export function KillTimer(hWnd, uIDEvent) {
    return timerKill(hWnd, uIDEvent) ? 1 : 0;
}

// GetCursorPos — IAT 0x401fd4; sub_40c2c2 @0x40c32c GetCursorPos(W32_POINT) (CGameScreen_part3.js:461).
// §10: write the last known pointer position in 800x600 screen pixels (real-time, not message-time); return 1.
export function GetCursorPos(lpPoint) {
    lpPoint.field_0x0 = H.cursorPos.x;
    lpPoint.field_0x4 = H.cursorPos.y;
    return 1;
}

// SetCursor — IAT 0x401fbc; WM_SETCURSOR handler (0x41ae9a, table 0x478da4) and sub_41e970 (4 sites).
// §10: set the visible cursor shape (canvas.style.cursor = decoded resource + hotspot; NULL hides it); return
// the previous cursor.
export function SetCursor(hCursor) {
    const prev = H.cursor;
    H.cursor = hCursor;
    // WM_SETCURSOR precedes every mouse message (§3.3 step 5), so the same shape is set on almost every mouse
    // event; the CSS (a data URL) is only re-assigned when it changes (no visible difference, host-side only).
    if (H.canvas) {
        const css = cursorCss(hCursor);
        if (css !== lastCursorCss) {
            lastCursorCss = css;
            H.canvas.style.cursor = css;
        }
    }
    return prev;
}
let lastCursorCss = '';

// LoadCursorA — IAT 0x401f94; sub_419f10 @0x419f1d..0x419f5e LoadCursorA(hInst, "ArrowCur" 0x478a53 / "GotoCur"
// 0x478a4b / "AttackCu" 0x478a42 / "ProtectCu" 0x478a38) and @0x41a025 LoadCursorA(NULL, "ARRORCUR" 0x478a86).
// §10: hInst = game module → case-insensitive RT_GROUP_CURSOR lookup in the .rsrc of Capone.EXE, then its
// RT_CURSOR; return a shared cursor object. hInst = NULL with a string that is not a system cursor id → 0.
// The resource lookup / decode is resources.js rsrcLoadCursor (files module), which implements this §10 behaviour.
export function LoadCursorA(hInstance, lpCursorName) {
    // UNVERIFIED: a non-NULL hInstance other than the game module is never passed; treated as a failed load.
    if (hInstance !== 0 && hInstance !== H.hInstance) return 0;
    return rsrcLoadCursor(hInstance, lpCursorName);
}

// LoadIconA — IAT 0x401f90; sub_419f10 @0x41a012 LoadIconA(hInst, "LCICON" 0x478a8f) for the class only. §10: return
// an icon object for RT_GROUP_ICON "LCICON" (no visible use in a fullscreen popup). Lookup: resources.js rsrcLoadIcon.
export function LoadIconA(hInstance, lpIconName) {
    // UNVERIFIED: a non-NULL hInstance other than the game module is never passed; treated as a failed load.
    if (hInstance !== 0 && hInstance !== H.hInstance) return 0;
    return rsrcLoadIcon(hInstance, lpIconName);
}

// GetKeyState — IAT 0x401fd8; VK_SHIFT 0x10 / VK_CONTROL 0x11 at 12 sites, each `cwde; shr eax,16; test ax,ax`
// (bit 15 of the SHORT). §7/§10: message-time state (updated when hostGetMessage retrieves keyboard messages):
// 0xff80 as SHORT when down, bit 0 = toggle; returned sign-extended (int16).
export function GetKeyState(nVirtKey) {
    const s = H.keyState[nVirtKey & 0xff];
    return i16(((s & 0x80) ? 0xff80 : 0) | (s & 0x01));
}

// GetSystemMetrics — IAT 0x401f9c; sub_419f10 @0x41a062 SM_CYSCREEN (1), @0x41a06b SM_CXSCREEN (0), used only as
// the popup window size. §10: 600 / 800 (Q-UI-1).
export function GetSystemMetrics(nIndex) {
    if (nIndex === 0) return 800;                          // SM_CXSCREEN
    if (nIndex === 1) return 600;                          // SM_CYSCREEN
    // UNVERIFIED: no other index is queried by the game.
    return 0;
}

// MessageBoxA — IAT 0x401fcc; WinMain error paths (free_41bf1c.js:161/175/198/217):
// MessageBoxA(0, sub_467000(0x4a0cc0, 9, 0x44..0x47), caption 0x476950, MB_OK 0); result ignored.
// §3.5 / Q-UI-3: window.alert (blocking) with the cp1251-decoded text; returns IDOK (1).
// UNVERIFIED: alert() has no caption; the caption string is not shown.
export function MessageBoxA(hWnd, lpText, lpCaption, uType) {
    window.alert(cstrToJs(lpText));
    return 1;                                              // IDOK
}

// §3.5: the non-blocking replacement of GetMessageA used by winmain.js (implemented in msgqueue.js).
export { hostGetMessage, hostPeekMessage } from './msgqueue.js';
