// Host bootstrap and the inverted WinMain message loop.
//
// The game runs on the browser main thread, so the ported WinMain (winMain in src/port/app.js) is not called;
// this file mirrors it statement for statement, split at the GetMessageA loop:
//   winMainBegin(s0, s1, s2, s3) = everything up to the first GetMessageA call,
//   winMainPump()                = one loop iteration: GetMessageA → TranslateMessage → DispatchMessageA,
//   winMainEnd(msg)              = after the loop (destroy the app, return MSG.wParam).
//
// Bootstrap order: image + globals + registry, asset preload (before the static ctors), CRT clock base, game
// static constructors in table order, WinMain, CRT exit (crtExit throws HostExit; only the top level here
// catches it).
// <imports>
import { constructCDAudioGlobal, destroyGlobalApp, parseCommandLineOption } from '../port/app.js';
import { initMapObjectTagTable } from '../port/cityMap.js';
import { clock, crtExit, crtOperatorNew } from '../port/crt.js';
import { initStringTableAndCountdown } from '../port/random.js';
import { initRegistry } from '../port/registry.js';
import { initGameSessionPool, initPlayerNodePool } from '../port/relayServer.js';
import { G, initGlobals } from '../runtime/globals.js';
import { HostExit } from '../runtime/hostexit.ts';
import { initImage } from '../runtime/image.js';
import { zeroInit } from '../runtime/layouts.js';
import { csbyte } from '../runtime/mem.js';
import { preloadSounds } from './audio.js';
import { preloadAssets } from './files.js';
import { installInput } from './input.js';
import { WM_TIMER, hostGetMessage, hostNextTimerDelay, hostPeekMessage } from './msgqueue.js';
import { preloadPictures } from './pictures.ts';
import { H } from './state.js';
import { DispatchMessageA, MessageBoxA, TranslateMessage } from './user32.js';
// </imports>

// Data sections of Capone.EXE (Capone.data, 194560 bytes, image.js) next to the other assets;
// page-relative like the files module's preload URLs ('assets/<path>', files.js preloadAssets).
const IMAGE_URL = 'assets/Capone.data';

// WinMain stack frame kept across pump calls (WinMain's locals).
const F = {
    var_11c: null,      // MSG
    var_fc: null,       // char buffer (0xfc bytes)
    var_100: 0,         // pointer to var_fc or 0
};

export const PUMP_IDLE = -1;   // GetMessageA would block (yield to the browser)
export const PUMP_DONE = -2;   // WM_QUIT retrieved; winMainEnd ran; result in winMainResult
let winMainResult = 0;

// WinMain up to its message loop. Returns { done: true, ret } when WinMain returns before the loop
// (option errors, allocation failure, window/display init failure), else { done: false }.
export function winMainBegin(s0, s1, s2, s3) {
    let ebx;
    F.var_11c = zeroInit({}, 'W32_MSG');
    F.var_fc = new Uint8Array(0xfc);
    let eax = 0;
    F.var_100 = eax;
    G.data_4e49d0 = s0;                                 // hInstance
    // "-host"
    if (parseCommandLineOption(s2, "-host", eax, eax) !== 0) {
        // "-client" and its argument
        ebx = parseCommandLineOption(s2, "-client", F.var_fc, 0x14);
        switch (ebx) {
            case 0: {
                const al = csbyte(F.var_fc, 0);
                if (al < 0x30 || al > 0x39) {           // the argument must start with a digit
                    MessageBoxA(0, G.data_4a0cc0.getString(9, 0x44), "«Чикаго, 1932: Дон Капоне»", 0);
                    return { done: true, ret: 1 };
                }
                F.var_100 = F.var_fc;
                G.data_4779b0 = 1;
                break;
            }
            case 1:
                break;
            case 2:
            case 3:
            case 4:
                MessageBoxA(0, G.data_4a0cc0.getString(9, 0x45), "«Чикаго, 1932: Дон Капоне»", 0);
                return { done: true, ret: 1 };
            default:                                    // result > 4 (unsigned)
                break;
        }
    } else {
        G.data_4779b0 = 1;
    }
    // "-name" and its argument
    ebx = parseCommandLineOption(s2, "-name", G.data_4e4dcc, 0x13);
    switch (ebx) {
        case 0:
            G.data_4779b4 = 1;
            break;
        case 1:
            break;
        case 2:
        case 3:
        case 4:
            MessageBoxA(0, G.data_4a0cc0.getString(9, 0x46), "«Чикаго, 1932: Дон Капоне»", 0);
            return { done: true, ret: 1 };
        default:                                        // result > 4 (unsigned)
            break;
    }
    ebx = crtOperatorNew(0x10844);
    if (ebx !== 0) {
        zeroInit(ebx, 'CApp');                          // new memory is zero-filled
        ebx = ebx.initApp();
    }
    G.data_477994 = ebx;                                // the global app object
    if (ebx === 0) {
        return { done: true, ret: 0 };
    }
    if (ebx.initWindowAndDisplay(s0, s3, G.data_4779b0, F.var_100) === 0) {
        MessageBoxA(0, G.data_4a0cc0.getString(9, 0x47), "«Чикаго, 1932: Дон Капоне»", 0);
        return { done: true, ret: 0 };
    }
    return { done: false };                             // the message loop follows (winMainPump)
}

// One iteration of WinMain's message loop. Returns PUMP_IDLE (no message: the original blocks in
// GetMessageA), PUMP_DONE (GetMessageA returned 0; winMainEnd ran) or the dispatched message number.
export function winMainPump() {
    // GetMessageA, non-blocking host form
    const r = hostGetMessage(F.var_11c);
    if (r < 0) return PUMP_IDLE;
    if (r === 0) {                                      // WM_QUIT
        winMainResult = winMainEnd(F.var_11c);
        return PUMP_DONE;
    }
    const m = F.var_11c.field_0x4;
    TranslateMessage(F.var_11c);
    DispatchMessageA(F.var_11c);
    return m;
}

// WinMain after the loop.
export function winMainEnd(msg) {
    destroyGlobalApp();
    return msg.field_0x8;                               // MSG.wParam
}

// ---- CRT pieces of the startup that have no JS port ----

// Original: sub_46a398 at 0x46a398
// Stores clock() into the clock base G.data_4e469c (0 from initGlobals at this point), i.e. the tick at startup,
// so that clock() counts from the CRT start.
// UNVERIFIED: hostTickMs() starts at page load and the asset preload runs before this point, so the clock base is
// the tick after the preload rather than 0.
function sub_46a398() {
    G.data_4e469c = clock();
}

// ---- scheduler ----
let stopped = false;
let scheduled = false;
let running = false;
let timerHandle = 0;
const channel = new MessageChannel();                  // zero-delay macrotask (setTimeout(0) is clamped to 4 ms when nested)
channel.port1.onmessage = () => {
    scheduled = false;
    runPump();
};

function requestPump() {
    if (stopped || scheduled || running) return;
    if (timerHandle) { clearTimeout(timerHandle); timerHandle = 0; }
    scheduled = true;
    channel.port2.postMessage(0);
}

// Wait for the earliest timer when nothing is due (yields to the browser until the next input event or the
// earliest timer due time). Input/posts call H.wake → requestPump.
function armTimer() {
    if (stopped) return;
    const d = hostNextTimerDelay();
    if (d < 0) return;
    if (timerHandle) clearTimeout(timerHandle);
    timerHandle = setTimeout(() => { timerHandle = 0; requestPump(); }, d);
}

// Runs winMainPump while a message or a due timer is available. Yields to the browser after every WM_TIMER
// dispatch (the frame the WM_TIMER handler flipped is presented when the task returns), so that a
// handler slower than the timer period cannot starve painting and input.
function runPump() {
    if (stopped) return;
    running = true;
    let more = false;
    try {
        while (hostPeekMessage()) {
            const m = winMainPump();
            if (m === PUMP_DONE) {
                running = false;
                crtExit(winMainResult);              // CRT exit (throws HostExit)
                return;
            }
            if (m === WM_TIMER) { more = true; break; }
        }
    } catch (e) {
        running = false;
        topLevelCatch(e);
        return;
    }
    running = false;
    if (more && hostPeekMessage()) requestPump();
    else armTimer();
}

// Top level: only HostExit is caught; the canvas keeps its last frame. Any other error stops the
// pump and propagates.
function topLevelCatch(e) {
    stopped = true;
    H.wake = null;
    if (timerHandle) { clearTimeout(timerHandle); timerHandle = 0; }
    if (e instanceof HostExit) return;
    throw e;
}

// Host bootstrap.
export async function boot(canvas) {
    H.canvas = canvas;
    // Step 1: image, globals, vtables + VA registry (registry.js initRegistry).
    const resp = await fetch(IMAGE_URL);
    if (!resp.ok) throw new Error('boot: ' + IMAGE_URL + ' -> HTTP ' + resp.status);   // load error (shown by port_main.js)
    initImage(await resp.arrayBuffer());
    initGlobals();
    initRegistry();
    // Step 2: virtual file store — every listed asset is preloaded before the static ctors.
    await preloadAssets();
    await Promise.all([preloadPictures(), preloadSounds()]);
    // hInstance = host module object (non-zero; resource module for LoadCursorA / LoadIconA).
    H.hInstance = { kind: 'module', name: 'Capone.EXE' };
    installInput(canvas);
    H.wake = requestPump;
    try {
        // Step 3: CRT clock base. The other CRT initializers (critical section, setnfile(60), std handles, float
        // I/O hooks) have their state held statically by crt.js (CRT_FD_HANDLE, direct float-hook calls), so only
        // the clock base runs here.
        sub_46a398();
        // Step 4: game static constructors in table order. The FPU init (control word 0x13BF) precedes them in
        // the table; the x87 emulation (src/runtime/x87.js) always runs at PC=64, so it has no host counterpart.
        initPlayerNodePool();
        initGameSessionPool();
        initMapObjectTagTable();
        constructCDAudioGlobal();
        initStringTableAndCountdown();
        // Step 5: WinMain(GetModuleHandleA(0), 0, lpCmdLine, 10) with an empty command line.
        const lpCmdLine = new Uint8Array(1);
        const b = winMainBegin(H.hInstance, 0, lpCmdLine, 10);
        if (b.done) {
            crtExit(b.ret);                          // Step 6: CRT exit
            return;
        }
    } catch (e) {
        topLevelCatch(e);
        return;
    }
    requestPump();
}
