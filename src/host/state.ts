// Shared host state.
//
// A single mutable object shared by every host module (src/host/*.ts). Each module
// owns only the keys documented for it below and must not write another module's keys.
// Values start as 0/null/empty; the owning module fills them during bootstrap or at the
// first call of the owning import. NULL handles are 0.
//
// Owner: core (user32.ts / kernel32.ts / msgqueue.ts / input.ts / winmain.ts; cursor.ts owns no key)
//   hInstance   host module object { kind: 'module', name } passed as WinMain hInstance; non-zero,
//               also the resource module for LoadCursorA/LoadIconA (set by winmain.ts boot()).
//   hwnd        the main game window created by CreateWindowExA (a MainWindow below), 0 before.
//               HWND values given to the game are these objects; NULL = 0.
//               Child windows (the MCIWnd video window, mm.ts MCIWndCreateA, kind 'MCIWnd') are created with user32.ts
//               hostRegisterChildWindow(parent, child) and must provide
//               { hostWndProc(hwnd, msg, wParam, lParam), hostDestroy(hwnd) }; the core then routes
//               SendMessageA / DispatchMessageA / DestroyWindow for them, and fills hostId/kind/parent/destroyed.
//               The MCIWnd window's notification to the game, MCIWNDM_NOTIFYMODE 0x4c8, is posted by mm.ts with
//               user32.ts PostMessageA(hwnd.parent, ...); the CD device's, MM_MCINOTIFY 0x3b9, by mm.ts to this
//               window (only with H.media on).
//   wndProc     lpfnWndProc from RegisterClassA (mainWindowProc); hostSend calls it.
//   wndClass    the class registered by RegisterClassA (WndClassInfo below), null before.
//   msgQueue    { posted: [], input: [], quitPending: false, exitCode: 0 }; records are QueuedMessage below.
//   timers      Map timer key (window + id) -> HostTimer below.
//   keyState    Uint8Array(256) message-time key state: bit 0x80 down, bit 0x01 toggle (GetKeyState).
//   cursorPos   { x, y } real-time cursor in 800x600 surface coordinates (GetCursorPos).
//   cursor      current cursor handle (SetCursor): a cursor object from LoadCursorA, or 0 = hidden.
//   wake        function() installed by winmain.ts; producers (input, PostMessageA, PostQuitMessage, SetTimer)
//               call it through msgqueue.wakeHost() so the inverted WinMain pump runs.
//   lastError   value returned by GetLastError (kernel32.ts); nothing sets it.
//
// Owner: display.ts
//   canvas      HTMLCanvasElement passed to boot(canvas) (set by winmain.ts, read by display.ts and by user32.ts
//               SetCursor; input.ts gets the canvas as an argument instead).
//   ctx2d       canvas 2D context (display.ts).
//   primary     primary (front) surface (display.ts).
//
// Owner: audio (audio.ts)
//   audioCtx    WebAudio AudioContext (audio.ts; created on the first user gesture).
//
// Owner: mm.ts (MCI and MCIWnd; set when it loads)
//   media       the host media switch: true when the host has a CD drive holding the game's CD and the two videos
//               open (CD music and Welcome.avi / Final.avi play, host/media.ts); false for "no CD drive, the .avi
//               files missing". On in the browser; the replay harness turns it off (window.hostMedia = false before
//               the game loads) for every scenario without "media": true.
//
// Owner: files (file store / registry: files.ts, registry.ts)
//   files       the game directory's file store (plain object: key = path relative to the game directory
//               with '\' separators and on-disk case, value = Uint8Array; lookups are case-insensitive with
//               '/' == '\'). Owned by files.ts, filled by preloadAssets().
//   registry    host registry: static table, empty, set by registry.ts.
import type { Surface } from "./display.ts";
import type { GdiBrush } from "./gdi.ts";

// The host module object given to the game as hInstance (winmain.ts boot()).
export interface HostModule {
    kind: "module";
    name: string;
}

// A window procedure: the game's mainWindowProc, or a child window's host procedure.
export type WndProc = (hwnd: HostWindow, message: number, wParam: WParam, lParam: LParam) => number;

// A TIMERPROC (SetTimer's lpTimerFunc). The game always passes NULL (0).
export type TimerProc = (hwnd: Hwnd, message: number, idEvent: number, time: number) => void;

// Message parameters. Most are numbers; a few messages carry a handle, a function or an object instead:
//   wParam = an HWND for WM_SETCURSOR (the window under the cursor) and MCIWNDM_NOTIFYMODE (the MCIWnd window),
//   lParam = the TIMERPROC for WM_TIMER (always 0 in this game), or a game object for the game's own message
//            0x3e9 (CApp.forwardWorldNotify).
export type WParam = number | HostWindow;
export type LParam = number | TimerProc | object;

// The main game window (user32.ts CreateWindowExA).
export interface MainWindow {
    hostId: number;
    kind: "main";
    className: string;
    title: string;
    exStyle: number;
    style: number;
    x: number;
    y: number;
    cx: number;
    cy: number;
    parent: Hwnd;                 // hWndParent of CreateWindowExA (0: the game creates a top-level popup)
    hInstance: HostModule | 0;
    visible: boolean;
    destroyed: boolean;
    children: ChildWindow[];
}
// A child host window (the MCIWnd video window, mm.ts MCIWndCreateA); see the "hwnd" contract above.
export interface ChildWindow {
    hostId: number;
    kind: "child" | "MCIWnd";     // 'child' unless the creator set its own kind
    parent: MainWindow | 0;
    hInstance: HostModule | 0;
    destroyed: boolean;
    hostWndProc(hwnd: ChildWindow, message: number, wParam: WParam, lParam: LParam): number;
    hostDestroy(hwnd: ChildWindow): number;
}
export type HostWindow = MainWindow | ChildWindow;
// HWND: a host window object, or 0 (NULL).
export type Hwnd = HostWindow | 0;

// The class registered by RegisterClassA (user32.ts).
export interface WndClassInfo {
    name: string;
    style: number;
    wndProc: WndProc;
    hInstance: HostModule | 0;
    hIcon: IconHandle | 0;
    hCursor: CursorHandle | 0;
    hbrBackground: GdiBrush;
}

// A queued message record (msgqueue.ts header).
export interface QueuedMessage {
    hwnd: Hwnd;
    message: number;
    wParam: WParam;
    lParam: LParam;
    time: number;                 // GetTickCount at enqueue (MSG.time)
    x: number;                    // cursor position at enqueue (MSG.pt)
    y: number;
    key: string;                  // KeyboardEvent.key of a keyboard message, '' otherwise (TranslateMessage)
    ctrl: boolean;
    alt: boolean;
}

// A SetTimer timer (msgqueue.ts timerSet).
export interface HostTimer {
    hwnd: Hwnd;
    id: number;
    period: number;               // ms
    proc: TimerProc | 0;
    nextDue: number;              // tick at which it next falls due
    ready: boolean;               // a WM_TIMER is pending
}

// Cursor and icon handles (cursor.ts LoadCursorA / LoadIconA).
export interface CursorHandle {
    kind: "cursor";
    name: string;
    url: string;
    hotX: number;
    hotY: number;
}
export interface IconHandle {
    kind: "icon";
    name: string;
}

// A host registry key (registry.ts): its values by name.
export interface RegistryKey {
    values?: Record<string, { type: number, data: Uint8Array }>;
}

export interface HostState {
    // core
    hInstance: HostModule | 0;
    hwnd: MainWindow | 0;
    wndProc: WndProc | 0;
    wndClass: WndClassInfo | null;
    msgQueue: { posted: QueuedMessage[], input: QueuedMessage[], quitPending: boolean, exitCode: number };
    timers: Map<string, HostTimer>;
    keyState: Uint8Array;
    cursorPos: { x: number, y: number };
    cursor: CursorHandle | 0;
    wake: (() => void) | null;
    lastError: number;
    // display
    canvas: HTMLCanvasElement | null;
    ctx2d: CanvasRenderingContext2D | null;
    primary: Surface | null;
    // audio
    audioCtx: AudioContext | null;
    // mm
    media: boolean;
    // files
    files: Record<string, Uint8Array> | null;
    registry: Record<string, RegistryKey> | null;
}

export const H: HostState = {
    // core
    hInstance: 0,
    hwnd: 0,
    wndProc: 0,
    wndClass: null,
    msgQueue: { posted: [], input: [], quitPending: false, exitCode: 0 },
    timers: new Map(),
    keyState: new Uint8Array(256),
    cursorPos: { x: 0, y: 0 },
    cursor: 0,
    wake: null,
    lastError: 0,
    // display
    canvas: null,
    ctx2d: null,
    primary: null,
    // audio
    audioCtx: null,
    // mm
    media: false,
    // files
    files: null,
    registry: null,
};
