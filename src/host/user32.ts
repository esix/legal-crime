// Browser emulation of the USER32 functions the game imports: window, message, timer, input-state and cursor.
// Each export has the exact import name used by src/runtime/win32.ts.
//
// How the Win32 pieces map onto the page:
//   HWND          a plain JS object (state.ts MainWindow / ChildWindow); NULL is 0. There is one main window, the
//                 800x600 popup that is the page canvas, plus the MCIWnd video window as its child.
//   window proc   the game's mainWindowProc, called synchronously by SendMessage-style delivery (msgqueue.ts hostSend).
//   message queue msgqueue.ts: posted and input FIFOs; the blocking GetMessageA loop is inverted in winmain.ts.
//   timers        msgqueue.ts: due times on the host tick; WM_TIMER is synthesised when nothing else is queued.
//   cursor        canvas.style.cursor (cursor.ts).
//
// Not implemented here: GetWindowRect / MoveWindow / MCIWndCreateA (mm.ts). SendMessageA / DestroyWindow /
// DispatchMessageA forward to a child window's host procedure (contract in state.ts) for the MCIWnd video window
// (mm.ts registers it as a child).
import { H } from "./state.ts";
import { int16 } from "../runtime/mem.ts";
import {
    enqueuePosted, hostSend, lastRetrievedMessage, timerKill, timerSet, timersKillWindow, wakeHost
} from "./msgqueue.ts";
import {
    SCREEN_H, SCREEN_W, SM_CXSCREEN, SM_CYSCREEN, WM_ACTIVATEAPP, WM_CHAR, WM_CLOSE, WM_CREATE, WM_DESTROY, WM_KEYDOWN,
    WM_PAINT, WM_TIMER
} from "../runtime/winsdk.ts";
import { cursorCss, loadCursor, loadIcon } from "./cursor.ts";
import { cp1251Byte, cstrToJs } from "./text.ts";
import type { CText } from "../runtime/mem.ts";
import type { GdiBrush, GdiFont, GdiPen } from "./dc.ts";
import type {
    ChildWindow, CursorHandle, HostModule, Hwnd, IconHandle, LParam, MainWindow, TimerProc, WParam, WndProc
} from "./state.ts";
import type { Point, WinMsg, WndClass } from "../port/structs.ts";

let nextWindowId = 1;   // host window identity (timer keys); not visible to the game

/**
 * Child host windows (the MCIWnd video window) are created by the video module, which calls this helper so
 * that DestroyWindow of the main window also destroys them.
 *
 * Required child shape: { destroyed: false, hostWndProc(hwnd, msg, wParam, lParam), hostDestroy(hwnd) }.
 * A child that already carries a `kind` (mm.ts MCIWndCreateA: kind 'MCIWnd', tested by mm.ts isMciWnd) keeps it.
 */
export function hostRegisterChildWindow(parent: MainWindow | 0, child: Partial<ChildWindow>): ChildWindow {
    child.hostId = nextWindowId++;
    if (!child.kind) child.kind = "child";
    child.parent = parent;
    child.destroyed = false;
    if (parent !== 0 && parent.children) parent.children.push(child as ChildWindow);
    return child as ChildWindow;
}

// ---------------------------------------------------------------------------------------------------------
/**
 * RegisterClassA — called once at startup with a WNDCLASSA: +0 style 3, +4 lpfnWndProc (mainWindowProc),
 * +0x10 hInstance, +0x14 hIcon, +0x18 hCursor, +0x1c hbrBackground, +0x20 lpszMenuName 0,
 * +0x24 lpszClassName "Legal Crime".
 *
 * The game ignores the result.
 */
export function RegisterClassA(wc: WndClass): number {
    H.wndClass = {
        name: cstrToJs(wc.lpszClassName as CText),
        style: wc.style,
        wndProc: wc.lpfnWndProc as WndProc,                   // mainWindowProc: CApp sets every field before this call
        hInstance: wc.hInstance,
        hIcon: wc.hIcon,
        hCursor: wc.hCursor,
        hbrBackground: wc.hbrBackground as GdiBrush | GdiPen | GdiFont,
    };
    H.wndProc = wc.lpfnWndProc;                              // called by hostSend
    // Assumption: the ATOM value; registered class atoms lie in 0xC000..0xFFFF (Win32 RegisterClass). Never read.
    return 0xc000;
}

/**
 * CreateWindowExA — the game calls
 * CreateWindowExA(0, "Legal Crime", title, WS_POPUP 0x80000000, 0, 0, cx, cy, 0, 0, hInst, 0).
 *
 * Creates the window object, synchronously sends WM_CREATE (the game forwards it to DefWindowProcA → 0) and
 * returns the HWND (a non-zero object). The title does not change document.title.
 */
export function CreateWindowExA(dwExStyle: number, lpClassName: CText, lpWindowName: CText, dwStyle: number, x: number, y: number,
    nWidth: number, nHeight: number, hWndParent: Hwnd, hMenu: number, hInstance: HostModule | 0, lpParam: number): MainWindow | 0 {
    if (!H.wndClass || cstrToJs(lpClassName).toUpperCase() !== H.wndClass.name.toUpperCase()) {
        return 0;                                          // class not registered (Win32 ERROR_CANNOT_FIND_WND_CLASS)
    }
    const hwnd: MainWindow = {
        hostId: nextWindowId++, kind: "main", className: H.wndClass.name, title: cstrToJs(lpWindowName),
        exStyle: dwExStyle, style: dwStyle, x, y, cx: nWidth, cy: nHeight, parent: hWndParent, hInstance,
        visible: false, destroyed: false, children: [],
    };
    H.hwnd = hwnd;
    // Divergence: lParam of WM_CREATE is an LPCREATESTRUCT; the port has no CREATESTRUCT and the handler
    // forwards WM_CREATE to DefWindowProcA without reading it, so 0 is passed.
    const r = hostSend(hwnd, WM_CREATE, 0, 0);
    if ((r | 0) === -1) {                                  // Win32: -1 from WM_CREATE aborts creation
        DestroyWindow(hwnd);
        return 0;
    }
    return hwnd;
}

/**
 * ShowWindow — the game calls ShowWindow(hwnd, 10) once.
 *
 * Marks the window visible and synchronously sends WM_ACTIVATEAPP wParam 1 (the game stores it in its app-active flag;
 * WM_TIMER skips drawing while it is 0). Returns 0 (window was hidden). The window is never deactivated afterwards.
 */
export function ShowWindow(hWnd: MainWindow | 0, nCmdShow: number): number {
    if (hWnd === 0 || hWnd.destroyed) return 0;
    const wasVisible = hWnd.visible ? 1 : 0;
    hWnd.visible = true;
    if (!wasVisible) {
        // Divergence: lParam of WM_ACTIVATEAPP is the other thread's id; the handler does not read it.
        hostSend(hWnd, WM_ACTIVATEAPP, 1, 0);
    }
    return wasVisible;
}

/**
 * UpdateWindow — synchronously sends WM_PAINT once (forwarded to DefWindowProcA, which validates).
 *
 * Returns 1.
 */
export function UpdateWindow(hWnd: Hwnd): number {
    if (hWnd === 0 || hWnd.destroyed) return 0;
    hostSend(hWnd, WM_PAINT, 0, 0);
    return 1;
}

/**
 * DestroyWindow — called for the main window (after the app is freed) and for the MCIWnd video window.
 *
 * Main window → sends WM_DESTROY synchronously (the game's handler clears its HWND global, stops the CD and calls
 * PostQuitMessage(0)), destroys child windows, marks it destroyed, returns 1.
 * MCIWnd window → its host module marks it destroyed (child.hostDestroy; nothing plays or is shown for it), then it is
 * removed from its parent's children and its timers are killed; returns 1.
 */
export function DestroyWindow(hWnd: Hwnd): number {
    if (hWnd === 0 || hWnd.destroyed) return 0;            // invalid window handle → FALSE
    if (hWnd.kind === "main") {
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

/**
 * DefWindowProcA — the game's window procedure forwards every message except WM_SETCURSOR here and returns the
 * result.
 *
 * WM_CLOSE (0x10) → DestroyWindow(hwnd), returns 0. Alt+F4 is not emulated. Everything else returns 0 with no side
 * effect (WM_PAINT validates).
 */
export function DefWindowProcA(hWnd: Hwnd, Msg: number, wParam: WParam, lParam: LParam): number {
    if (Msg === WM_CLOSE) {
        DestroyWindow(hWnd);
        return 0;
    }
    return 0;
}

/**
 * GetMessageA — called only by WinMain.
 *
 * Replaced by the inverted loop in src/host/winmain.ts (hostGetMessage in msgqueue.ts); a direct call cannot block on
 * the main thread.
 */
export function GetMessageA(lpMsg: WinMsg, hWnd: Hwnd, wMsgFilterMin: number, wMsgFilterMax: number): never {
    throw new Error("GetMessageA: use winmain pump");
}

/**
 * TranslateMessage — called by WinMain for every message.
 *
 * For WM_KEYDOWN carrying a character (KeyboardEvent.key captured with the event) posts WM_CHAR (0x102), wParam =
 * cp1251 byte, same lParam. Enter 0x0D, Esc 0x1B, Backspace 0x08, Tab 0x09; Ctrl+letter → 0x01..0x1A; unmappable →
 * none. No WM_DEADCHAR, no WM_SYSCHAR. Returns 1 if posted else 0.
 */
export function TranslateMessage(lpMsg: WinMsg): number {
    if (lpMsg.message !== WM_KEYDOWN) return 0;
    const rec = lastRetrievedMessage();
    // The record just returned by hostGetMessage is the one WinMain passes here.
    if (!rec || rec.message !== WM_KEYDOWN || rec.wParam !== lpMsg.wParam) return 0;
    const vk = (lpMsg.wParam as number) & 0xff;
    let ch = -1;
    if (rec.ctrl && !rec.alt) {
        // Ctrl+letter → 0x01..0x1A, by virtual key (layout-independent, as Win32 ToAscii with Ctrl down).
        if (vk >= 0x41 && vk <= 0x5a) ch = vk - 0x40;
        // Assumption: other Ctrl combinations (Ctrl+[ etc.) produce no character here.
    } else if (rec.key === "Enter") {
        ch = 0x0d;
    } else if (rec.key === "Escape") {
        ch = 0x1b;
    } else if (rec.key === "Backspace") {
        ch = 0x08;
    } else if (rec.key === "Tab") {
        ch = 0x09;
    } else if (rec.key.length === 1) {
        ch = cp1251Byte(rec.key);
    }
    if (ch < 0) return 0;
    enqueuePosted(lpMsg.hwnd, WM_CHAR, ch, lpMsg.lParam);
    return 1;
}

/**
 * DispatchMessageA — game window → its window procedure (mainWindowProc); MCIWnd window → its host procedure;
 * hwnd 0 → 0.
 *
 * WM_TIMER with lParam != 0 calls the TIMERPROC, a function (never the case: the game always passes NULL).
 */
export function DispatchMessageA(lpMsg: WinMsg): number {
    const hwnd = lpMsg.hwnd;
    if (lpMsg.message === WM_TIMER && lpMsg.lParam !== 0) {
        // A TIMERPROC returns nothing; DispatchMessageA passes its (undefined) result on.
        return (lpMsg.lParam as TimerProc)(hwnd, WM_TIMER, lpMsg.wParam as number, lpMsg.time) as unknown as number;
    }
    if (hwnd === 0) return 0;
    return hostSend(hwnd, lpMsg.message, lpMsg.wParam, lpMsg.lParam);
}

/**
 * PostMessageA — the game posts WM_CLOSE (0x10) to the main window from many places, and 0x3e9 from one.
 *
 * Appends {hwnd, msg, wParam, lParam} to the posted queue (hwnd 0 = thread message), wakes the host, returns 1.
 */
export function PostMessageA(hWnd: Hwnd, Msg: number, wParam: WParam, lParam: LParam): number {
    if (hWnd !== 0 && (typeof hWnd !== "object" || hWnd.destroyed)) return 0;  // invalid window handle (Win32)
    enqueuePosted(hWnd, Msg, wParam, lParam);
    return 1;
}

/**
 * PostQuitMessage — called with 0 by the WM_DESTROY handler.
 *
 * Sets quitPending and exitCode; message retrieval returns WM_QUIT once the posted queue is empty.
 */
export function PostQuitMessage(nExitCode: number): void {
    H.msgQueue.quitPending = true;
    H.msgQueue.exitCode = nExitCode;
    wakeHost();
}

/**
 * SendMessageA — used only by the video player: SendMessageA(mciHwnd, 0x806 MCIWndPlay, 0, 0).
 *
 * Synchronous send: main window → window procedure; child (MCIWnd) → its host procedure owned by the video
 * module. Invalid window → 0.
 */
export function SendMessageA(hWnd: Hwnd, Msg: number, wParam: WParam, lParam: LParam): number {
    return hostSend(hWnd, Msg, wParam, lParam);
}

/**
 * SetTimer — the game sets timer 1 with its frame period (initially 0x7e ms, NULL TIMERPROC) at startup and again
 * after KillTimer when the period changes.
 *
 * Creates/replaces the timer id for hwnd: next due = now + period; WM_TIMER (wParam = id, lParam = 0) is synthesised by
 * the message retrieval. Returns 1.
 */
export function SetTimer(hWnd: Hwnd, nIDEvent: number, uElapse: number, lpTimerFunc: TimerProc | 0): number {
    if (hWnd !== 0 && hWnd.destroyed) return 0;
    timerSet(hWnd, nIDEvent, uElapse, lpTimerFunc);
    wakeHost();
    return 1;
}

/**
 * KillTimer — the game calls KillTimer(hwnd, 1) and ignores the result.
 *
 * Removes the timer and its pending WM_TIMER flag. Returns 1 if a timer was removed, 0 otherwise (Win32; the game only
 * reaches the first case).
 */
export function KillTimer(hWnd: Hwnd, uIDEvent: number): number {
    return timerKill(hWnd, uIDEvent) ? 1 : 0;
}

/**
 * GetCursorPos — used by the game screen.
 *
 * Writes the last known pointer position in 800x600 screen pixels (real-time, not message-time); returns 1.
 */
export function GetCursorPos(lpPoint: Point): number {
    lpPoint.x = H.cursorPos.x;
    lpPoint.y = H.cursorPos.y;
    return 1;
}

/**
 * SetCursor — called by the WM_SETCURSOR handler and the cursor-shape helper.
 *
 * Sets the visible cursor shape (canvas.style.cursor = cursor picture + hotspot; NULL hides it); returns the previous
 * cursor.
 */
export function SetCursor(hCursor: CursorHandle | 0): CursorHandle | 0 {
    const prev = H.cursor;
    H.cursor = hCursor;
    // WM_SETCURSOR precedes every mouse message, so the same shape is set on almost every mouse
    // event; the CSS is only re-assigned when it changes (no visible difference, host-side only).
    if (H.canvas) {
        const css = cursorCss(hCursor);
        if (css !== lastCursorCss) {
            lastCursorCss = css;
            H.canvas.style.cursor = css;
        }
    }
    return prev;
}
let lastCursorCss = "";

/**
 * LoadCursorA — the game loads "ArrowCur", "GotoCur", "AttackCu" and "ProtectCu" from its module at startup, and
 * LoadCursorA(NULL, "ARRORCUR") for the window class.
 *
 * hInst = game module → case-insensitive lookup of the game's cursors; returns a shared cursor object. hInst = NULL
 * with a string that is not a system cursor id → 0. See cursor.ts loadCursor.
 */
export function LoadCursorA(hInstance: HostModule | 0, lpCursorName: string | number): CursorHandle | 0 {
    // Assumption: the game never passes a non-NULL hInstance other than its module; that is treated as a failed load.
    if (hInstance !== 0 && hInstance !== H.hInstance) return 0;
    return loadCursor(hInstance, lpCursorName);
}

/**
 * LoadIconA — the game calls LoadIconA(hInst, "LCICON") for the window class only.
 *
 * Returns an icon object (the page shows the icon as its favicon). See cursor.ts loadIcon.
 */
export function LoadIconA(hInstance: HostModule | 0, lpIconName: string | number): IconHandle | 0 {
    // Assumption: the game never passes a non-NULL hInstance other than its module; that is treated as a failed load.
    if (hInstance !== 0 && hInstance !== H.hInstance) return 0;
    return loadIcon(hInstance, lpIconName);
}

/**
 * GetKeyState — the game queries VK_SHIFT 0x10 / VK_CONTROL 0x11 and tests bit 15 of the SHORT.
 *
 * Message-time state (updated when hostGetMessage retrieves keyboard messages): 0xff80 as SHORT when down, bit 0 =
 * toggle; returned sign-extended (int16).
 */
export function GetKeyState(nVirtKey: number): number {
    const s = H.keyState[nVirtKey & 0xff];
    return int16(((s & 0x80) ? 0xff80 : 0) | (s & 0x01));
}

/**
 * GetSystemMetrics — the game queries SM_CYSCREEN (1) and SM_CXSCREEN (0), used only as the popup window size:
 * 600 / 800.
 */
export function GetSystemMetrics(nIndex: number): number {
    if (nIndex === SM_CXSCREEN) return SCREEN_W;
    if (nIndex === SM_CYSCREEN) return SCREEN_H;
    // Assumption: the game queries no other index.
    return 0;
}

/**
 * MessageBoxA — used on WinMain's error paths: MessageBoxA(0, string-table text 0x44..0x47 of group 9
 * (TEXT_GROUP.APP), caption, MB_OK 0); result ignored.
 *
 * Shown with window.alert (blocking) using the cp1251-decoded text; returns IDOK (1).
 * Divergence: alert() has no caption; the caption string is not shown.
 */
export function MessageBoxA(hWnd: Hwnd, lpText: CText, lpCaption: CText, uType: number): number {
    window.alert(cstrToJs(lpText));
    return 1;                                              // IDOK
}

