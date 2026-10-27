// Shared host state.
//
// A single mutable object shared by every host module (src/host/*.ts). Each module
// owns only the keys documented for it below and must not write another module's keys.
// Values start as 0/null/empty; the owning module fills them during bootstrap or at the
// first call of the owning import. NULL handles are 0.
//
// Owner: core (user32.ts / kernel32.ts / msgqueue.ts / input.ts / cursor.ts / winmain.ts)
//   hInstance   host module object { kind: 'module', name } passed as WinMain hInstance; non-zero,
//               also the resource module for LoadCursorA/LoadIconA (set by winmain.ts boot()).
//   hwnd        the main game window created by CreateWindowExA, 0 before. Shape:
//               { hostId, kind: 'main', className, title, style, x, y, cx, cy, visible, destroyed, children: [] }.
//               HWND values given to the game are these objects; NULL = 0.
//               Child windows (the MCIWnd video window, mm.ts MCIWndCreateA, kind 'MCIWnd') are created with user32.ts
//               hostRegisterChildWindow(parent, child) and must provide
//               { hostWndProc(hwnd, msg, wParam, lParam), hostDestroy(hwnd) }; the core then routes
//               SendMessageA / DispatchMessageA / DestroyWindow for them, and fills hostId/kind/parent/destroyed.
//               Notifications to the game (MCIWNDM_NOTIFYMODE 0x4c8, MM_MCINOTIFY 0x3b9) are posted with
//               user32.ts PostMessageA(H.hwnd, ...).
//   wndProc     lpfnWndProc from RegisterClassA (mainWindowProc); hostSend calls it.
//   wndClass    { name, style, wndProc, hInstance, hIcon, hCursor, hbrBackground } registered class.
//   msgQueue    { posted: [], input: [], quitPending: false, exitCode: 0 }. Records:
//               { hwnd, message, wParam, lParam, time, x, y, key, ctrl, alt } (msgqueue.ts header).
//   timers      Map key -> { hwnd, id, period, proc, nextDue, ready }.
//   keyState    Uint8Array(256) message-time key state: bit 0x80 down, bit 0x01 toggle (GetKeyState).
//   cursorPos   { x, y } real-time cursor in 800x600 surface coordinates (GetCursorPos).
//   cursor      current cursor handle (SetCursor): a cursor object from LoadCursorA, or 0 = hidden.
//   wake        function() installed by winmain.ts; producers (input, PostMessageA, PostQuitMessage, SetTimer)
//               call it through msgqueue.wakeHost() so the inverted WinMain pump runs.
//   lastError   value returned by GetLastError (kernel32.ts); nothing sets it.
//
// Owner: display.ts
//   canvas      HTMLCanvasElement passed to boot(canvas) (set by winmain.ts, read by display.ts/input).
//   ctx2d       canvas 2D context (display.ts).
//   primary     primary (front) surface (display.ts).
//
// Owner: audio (audio.ts) and MCI / MCIWnd (mm.ts)
//   audioCtx    WebAudio AudioContext (audio.ts; created on the first user gesture).
//
// Owner: files (file store / registry: files.ts, registry.ts)
//   files       the game directory's file store (plain object: key = path relative to the game directory
//               with '\' separators and on-disk case, value = Uint8Array; lookups are case-insensitive with
//               '/' == '\'). Owned by files.ts, filled by preloadAssets().
//   registry    host registry: static table, empty, set by registry.ts.
import type { Surface } from './display.ts';

// The host module object given to the game as hInstance (winmain.ts boot()).
export interface HostModule {
  kind: 'module';
  name: string;
}

// A window procedure: the game's mainWindowProc, or a child window's host procedure.
export type WndProc = (hwnd: any, message: number, wParam: any, lParam: any) => any;

interface HostWindowBase {
  hostId: number;
  parent: Hwnd;
  hInstance: any;
  destroyed: boolean;
}
// The main game window (user32.ts CreateWindowExA).
export interface MainWindow extends HostWindowBase {
  kind: 'main';
  className: string;
  title: string;
  exStyle: number;
  style: number;
  x: number;
  y: number;
  cx: number;
  cy: number;
  visible: boolean;
  children: ChildWindow[];
}
// A child host window (the MCIWnd video window, mm.ts MCIWndCreateA); see the "hwnd" contract above.
export interface ChildWindow extends HostWindowBase {
  kind: string;
  hostWndProc(hwnd: any, message: number, wParam: any, lParam: any): number;
  hostDestroy(hwnd: any): number;
}
export type HostWindow = MainWindow | ChildWindow;
// HWND: a host window object, or 0 (NULL).
export type Hwnd = HostWindow | 0;

export interface WndClassInfo {
  name: string;
  style: number;
  wndProc: WndProc;
  hInstance: any;
  hIcon: any;
  hCursor: any;
  hbrBackground: any;
}

// A queued message record (msgqueue.ts header).
export interface QueuedMessage {
  hwnd: any;
  message: number;
  wParam: any;
  lParam: any;
  time: number;
  x: number;
  y: number;
  key: string;
  ctrl: boolean;
  alt: boolean;
}

export interface HostTimer {
  hwnd: Hwnd;
  id: number;
  period: number;
  proc: any;
  nextDue: number;
  ready: boolean;
}

// Cursor and icon handles (cursor.ts LoadCursorA / LoadIconA).
export interface CursorHandle {
  kind: 'cursor';
  name: string;
  url: string;
  hotX: number;
  hotY: number;
}
export interface IconHandle {
  kind: 'icon';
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
  // files
  files: null,
  registry: null,
};
