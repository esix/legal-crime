// Host bootstrap and the inverted WinMain message loop.
// Original: sub_41ebd5 at 0x41ebd5 (WinMain), split at its GetMessageA loop.
//
// The game runs on the browser main thread, so WinMain cannot block in its GetMessageA loop. It is ported here
// statement for statement, split at that loop:
//   winMainBegin(hInstance, hPrevInstance, lpCmdLine, nCmdShow) = everything up to the first GetMessageA call,
//   winMainPump()                = one loop iteration: GetMessageA → TranslateMessage → DispatchMessageA,
//   winMainEnd(msg)              = after the loop (destroy the app, return MSG.wParam).
//
// Bootstrap order: globals, asset preload (before the static ctors), CRT clock base, game
// static constructors in table order, WinMain, CRT exit (crtExit throws HostExit; only the top level here
// catches it).
// <imports>
import { CMDLINE_OPTION, destroyGlobalApp, GAME_TITLE, parseCommandLineOption } from '../port/app.ts';
import { initMapObjectTagTable } from '../port/cityMap.ts';
import * as classes from '../port/classes.ts';
import { CApp, constructCDAudioGlobal, WinMsg } from '../port/classes.ts';
import { clock, crtExit } from '../port/crt.ts';
import { initStringTableAndCountdown } from '../port/random.ts';
import { initGameSessionPool, initPlayerNodePool } from '../port/relayServer.ts';
import { TEXT_GROUP } from '../port/textGroups.ts';
import { G, initGlobals } from '../runtime/globals.ts';
import { HostExit } from '../runtime/hostexit.ts';
import { csbyte } from '../runtime/mem.ts';
import { WM_TIMER } from '../runtime/winsdk.ts';
import { preloadSounds } from './audio.ts';
import { preloadAssets } from './files.ts';
import { installInput } from './input.ts';
import { hostGetMessage, hostNextTimerDelay, hostPeekMessage } from './msgqueue.ts';
import { preloadPictures } from './pictures.ts';
import { H } from './state.ts';
import { DispatchMessageA, MessageBoxA, TranslateMessage } from './user32.ts';
import type { HostModule } from './state.ts';
// </imports>

// WinMain stack frame kept across pump calls (WinMain's locals).
const F: { msg: WinMsg | null, clientHost: string | 0 } = {
    msg: null,          // MSG
    clientHost: 0,      // the -client host name, or 0
};

export const PUMP_IDLE = -1;   // GetMessageA would block (yield to the browser)
export const PUMP_DONE = -2;   // WM_QUIT retrieved; winMainEnd ran; result in winMainResult
let winMainResult = 0;

/**
 * WinMain up to its message loop.
 *
 * Returns { done: true, ret } when WinMain returns before the loop (option errors, allocation failure, window/display
 * init failure), else { done: false }. hPrevInstance is always 0 (Win32) and not read.
 *
 * Split from: WinMain (sub_41ebd5).
 */
export function winMainBegin(hInstance: HostModule | 0, hPrevInstance: number, lpCmdLine: Uint8Array, nCmdShow: number): { done: true, ret: number } | { done: false } {
    F.msg = new WinMsg();
    F.clientHost = 0;
    G.hInstance = hInstance;
    // without "-host": maybe "-client" and its argument
    if (parseCommandLineOption(lpCmdLine, "-host", null).status !== CMDLINE_OPTION.FOUND) {
        const client = parseCommandLineOption(lpCmdLine, "-client", 20);
        switch (client.status) {
            case CMDLINE_OPTION.FOUND: {
                const firstChar = csbyte(client.value, 0);
                if (firstChar < 0x30 || firstChar > 0x39) {           // the argument must start with a digit
                    // "-client option needs address!"
                    MessageBoxA(0, G.stringTable.getString(TEXT_GROUP.APP, 0x44) as string, GAME_TITLE, 0);
                    return { done: true, ret: 1 };
                }
                F.clientHost = client.value;
                G.networkFromCommandLine = 1;
                break;
            }
            case CMDLINE_OPTION.MISSING:
                break;
            case CMDLINE_OPTION.NO_VALUE:
            case CMDLINE_OPTION.NO_VALUE_AFTER_SPACES:
            case CMDLINE_OPTION.UNTERMINATED_QUOTE:
                // "-client option needs address!"
                MessageBoxA(0, G.stringTable.getString(TEXT_GROUP.APP, 0x45) as string, GAME_TITLE, 0);
                return { done: true, ret: 1 };
            default:                                    // result > 4 (unsigned)
                break;
        }
    } else {                                            // "-host" given
        G.networkFromCommandLine = 1;
    }
    // "-name" and its argument
    const name = parseCommandLineOption(lpCmdLine, "-name", 19);
    switch (name.status) {
        case CMDLINE_OPTION.FOUND:
            G.commandLinePlayerName = name.value;
            G.playerNameFromCommandLine = 1;
            break;
        case CMDLINE_OPTION.MISSING:
            break;
        case CMDLINE_OPTION.NO_VALUE:
        case CMDLINE_OPTION.NO_VALUE_AFTER_SPACES:
        case CMDLINE_OPTION.UNTERMINATED_QUOTE:
            // "-name option needs name!"
            MessageBoxA(0, G.stringTable.getString(TEXT_GROUP.APP, 0x46) as string, GAME_TITLE, 0);
            return { done: true, ret: 1 };
        default:                                        // result > 4 (unsigned)
            break;
    }
    const app = new CApp().initApp();
    G.app = app;                                // the global app object
    if (app.initWindowAndDisplay(hInstance, nCmdShow, G.networkFromCommandLine, F.clientHost) === 0) {
        // "Initialization FAILED! Check lc.err file for detail!"
        MessageBoxA(0, G.stringTable.getString(TEXT_GROUP.APP, 0x47) as string, GAME_TITLE, 0);
        return { done: true, ret: 0 };
    }
    return { done: false };                             // the message loop follows (winMainPump)
}

/**
 * One iteration of WinMain's message loop.
 *
 * Returns PUMP_IDLE (no message: the original blocks in GetMessageA), PUMP_DONE (GetMessageA returned 0; winMainEnd
 * ran) or the dispatched message number.
 *
 * Split from: WinMain (sub_41ebd5).
 */
export function winMainPump(): number {
    const msg = F.msg as WinMsg;                        // set by winMainBegin
    // GetMessageA, non-blocking host form
    const status = hostGetMessage(msg);
    if (status < 0) return PUMP_IDLE;
    if (status === 0) {                                 // WM_QUIT
        winMainResult = winMainEnd(msg);
        return PUMP_DONE;
    }
    const message = msg.message;
    TranslateMessage(msg);
    DispatchMessageA(msg);
    return message;
}

/**
 * WinMain after the loop.
 *
 * Split from: WinMain (sub_41ebd5).
 */
export function winMainEnd(msg: WinMsg): number {
    destroyGlobalApp();
    return msg.wParam as number;                     // MSG.wParam: the WM_QUIT exit code
}

// ---- CRT pieces of the startup that have no JS port ----

// Original: sub_46a398 at 0x46a398
/**
 * Stores clock() into the clock base G.crtClockBase (0 from initGlobals at this point), i.e. the tick at startup,
 * so that clock() counts from the CRT start.
 *
 * Divergence: hostTickMs() starts at page load and the asset preload runs before this point, so the clock base is
 * the tick after the preload rather than 0.
 */
function initClockBase(): void {
    G.crtClockBase = clock();
}

// ---- scheduler ----
let stopped = false;            // the pump ended (WM_QUIT or an error); nothing runs any more
let scheduled = false;          // a runPump macrotask is queued on the channel
let running = false;            // runPump is on the stack (a wake from inside it needs no new task)
let timerHandle = 0;            // setTimeout id waiting for the earliest timer, 0 = none
const channel = new MessageChannel();                  // zero-delay macrotask (setTimeout(0) is clamped to 4 ms when nested)
channel.port1.onmessage = () => {
    scheduled = false;
    runPump();
};

function requestPump(): void {
    if (stopped || scheduled || running) return;
    if (timerHandle) { clearTimeout(timerHandle); timerHandle = 0; }
    scheduled = true;
    channel.port2.postMessage(0);
}

/**
 * Waits for the earliest timer when nothing is due (yields to the browser until the next input event or the
 * earliest timer due time).
 *
 * Input/posts call H.wake → requestPump.
 */
function armTimer(): void {
    if (stopped) return;
    const d = hostNextTimerDelay();
    if (d < 0) return;
    if (timerHandle) clearTimeout(timerHandle);
    timerHandle = setTimeout(() => { timerHandle = 0; requestPump(); }, d);
}

/**
 * Runs winMainPump while a message or a due timer is available.
 *
 * Yields to the browser after every WM_TIMER dispatch (the frame the WM_TIMER handler flipped is presented when the
 * task returns), so that a handler slower than the timer period cannot starve painting and input.
 */
function runPump(): void {
    if (stopped) return;
    running = true;
    let more = false;
    try {
        while (hostPeekMessage()) {
            const dispatched = winMainPump();
            if (dispatched === PUMP_DONE) {
                running = false;
                crtExit(winMainResult);              // CRT exit (throws HostExit)
                return;
            }
            if (dispatched === WM_TIMER) { more = true; break; }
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

/**
 * Top level: only HostExit is caught; the canvas keeps its last frame.
 *
 * Any other error stops the pump and propagates.
 */
function topLevelCatch(e: unknown): void {
    stopped = true;
    H.wake = null;
    if (timerHandle) { clearTimeout(timerHandle); timerHandle = 0; }
    if (e instanceof HostExit) return;
    throw e;
}

/** Host bootstrap. */
export async function boot(canvas: HTMLCanvasElement): Promise<void> {
    H.canvas = canvas;
    // Step 1: globals.
    initGlobals(classes);
    // Step 2: virtual file store — every listed asset is preloaded before the static ctors.
    await preloadAssets();
    await Promise.all([preloadPictures(), preloadSounds()]);
    // hInstance = host module object (non-zero; the module LoadCursorA / LoadIconA load from).
    H.hInstance = { kind: 'module', name: 'Capone.EXE' };
    installInput(canvas);
    H.wake = requestPump;
    try {
        // Step 3: CRT clock base. The other CRT initializers (critical section, file handle table, std handles,
        // float I/O hooks) have nothing to set up in the port: crt.ts has no file handles and calls its float hooks
        // directly, so only the clock base runs here.
        initClockBase();
        // Step 4: game static constructors in table order. The FPU init (control word 0x13BF) precedes them in
        // the table; the x87 emulation (src/runtime/x87.ts) always runs at PC=64, so it has no host counterpart.
        initPlayerNodePool();
        initGameSessionPool();
        initMapObjectTagTable();
        constructCDAudioGlobal();
        initStringTableAndCountdown();
        // Step 5: WinMain(GetModuleHandleA(0), 0, lpCmdLine, 10) with an empty command line.
        const lpCmdLine = new Uint8Array(1);
        const begin = winMainBegin(H.hInstance, 0, lpCmdLine, 10);
        if (begin.done) {
            crtExit(begin.ret);                      // Step 6: CRT exit
            return;
        }
    } catch (e) {
        topLevelCatch(e);
        return;
    }
    requestPump();
}
