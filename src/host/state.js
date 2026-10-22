// Shared host state (docs/specs/host-layer.md §3.3, §3.5, §4, §6, §8, §9).
//
// A single mutable object shared by every host module (src/host/*.js). Each module
// owns only the keys documented for it below and must not write another module's keys.
// Values start as 0/null/empty; the owning module fills them during bootstrap or at the
// first call of the owning import. NULL handles are 0 (_conventions.md §4).
//
// Owner: core (user32.js / kernel32.js / msgqueue.js / input.js / cursor.js / winmain.js)
//   hInstance   host module object { kind: 'module', name } passed as WinMain hInstance (§2.1 step 5); non-zero,
//               also the resource module for LoadCursorA/LoadIconA (set by winmain.js boot()).
//   hwnd        the main game window created by CreateWindowExA (§2.2), 0 before. Shape:
//               { hostId, kind: 'main', className, title, style, x, y, cx, cy, visible, destroyed, children: [] }.
//               HWND values given to the game are these objects (G.data_477998 holds it); NULL = 0.
//               Child windows (the MCIWnd video window, mm.js MCIWndCreateA, kind 'MCIWnd') are created with user32.js
//               hostRegisterChildWindow(parent, child) and must provide
//               { hostWndProc(hwnd, msg, wParam, lParam), hostDestroy(hwnd) }; the core then routes
//               SendMessageA / DispatchMessageA / DestroyWindow for them, and fills hostId/kind/parent/destroyed.
//               Notifications to the game (MCIWNDM_NOTIFYMODE 0x4c8, MM_MCINOTIFY 0x3b9) are posted with
//               user32.js PostMessageA(H.hwnd, ...).
//   wndProcVA   lpfnWndProc VA from RegisterClassA (0x4192b0, §2.2); dispatch = callAddr(wndProcVA, ...).
//   wndClass    { name, style, wndProcVA, hInstance, hIcon, hCursor, hbrBackground } registered class (§2.2).
//   msgQueue    { posted: [], input: [], quitPending: false, exitCode: 0 } (§3.3). Records:
//               { hwnd, message, wParam, lParam, time, x, y, key, ctrl, alt } (msgqueue.js header).
//   timers      Map key -> { hwnd, id, period, proc, nextDue, ready } (§3.3 step 2).
//   keyState    Uint8Array(256) message-time key state: bit 0x80 down, bit 0x01 toggle (§7; GetKeyState).
//   cursorPos   { x, y } real-time cursor in 800x600 surface coordinates (§3.3 step 1, §7; GetCursorPos).
//   cursor      current cursor handle (SetCursor): a cursor object from LoadCursorA, or 0 = hidden.
//   wake        function() installed by winmain.js; producers (input, PostMessageA, PostQuitMessage, SetTimer)
//               call it through msgqueue.wakeHost() so the inverted WinMain pump runs (§3.5).
//   lastError   value returned by GetLastError; files module sets it via kernel32.js setLastError(v)
//               (CreateFileA → 2, FindNextFileA → 18, §10).
//
// Owner: ddraw (DirectDraw / GDI)
//   canvas      HTMLCanvasElement passed to boot(canvas) (set by winmain.js, read by ddraw/input).
//   ctx2d       canvas 2D context (ddraw module).
//   primary     primary (front) surface host object (ddraw module, §4.1/§4.6).
//
// Owner: audio (DirectSound / MCI / mmio / MCIWnd: dsound.js, mm.js)
//   audioCtx    WebAudio AudioContext (dsound.js; §6, Q-AUD-4 starts on first gesture).
//
// Owner: files (file store / registry / resources: files.js, registry.js, resources.js)
//   files       virtual file store (§9) = crt.js CRT_FILES (plain object: key = path relative to the game directory
//               with '\' separators and on-disk case, value = Uint8Array; lookups are case-insensitive with
//               '/' == '\'). Set and filled by files.js preloadAssets(); mm.js reads H.files || CRT_FILES.
//   registry    host registry (§8): static table, empty by decision (§3.6), set by registry.js.
//   rsrc        { findResource, loadCursor, loadIcon } from resources.js (the single .rsrc decoder; user32.js
//               LoadCursorA / LoadIconA call rsrcLoadCursor / rsrcLoadIcon, cursor.js only builds the CSS cursor).
export const H = {
  // core
  hInstance: 0,
  hwnd: 0,
  wndProcVA: 0,
  wndClass: null,
  msgQueue: { posted: [], input: [], quitPending: false, exitCode: 0 },
  timers: new Map(),
  keyState: new Uint8Array(256),
  cursorPos: { x: 0, y: 0 },
  cursor: 0,
  wake: null,
  lastError: 0,
  // ddraw
  canvas: null,
  ctx2d: null,
  primary: null,
  // audio
  audioCtx: null,
  // files
  files: null,
  registry: null,
  rsrc: null,
};
