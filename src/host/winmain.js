// winmain.js — host bootstrap and inverted WinMain message loop (docs/specs/host-layer.md §2.1, §3.5).
//
// §3.5 (user decision 2026-10-13): the game runs on the browser main thread. The ported sub_41ebd5
// (src/port/free_41bf1c.js) stays unchanged but is NOT called; this file mirrors it statement for statement,
// split at the GetMessageA loop:
//   winMainBegin(s0, s1, s2, s3) = 0x41ebd5 .. 0x41ecb6 (up to the first GetMessageA call),
//   winMainPump()                = one loop iteration: GetMessageA (0x41ecc3 / 0x41ed06) → TranslateMessage
//                                  (0x41ece6) → DispatchMessageA (0x41ecf3),
//   winMainEnd(msg)              = 0x41eccd .. 0x41ecdc (sub_419251, return MSG.wParam).
// The two GetMessageA sites are one loop (0x41ecc3 enters it, 0x41ed06 is the loop condition jumping back to
// 0x41ecdf), so a single pump function covers both.
//
// Bootstrap order (§2.1 adapted per §3.5): image + globals + registry, asset preload (files module, before the
// static ctors), CRT clock base, game static constructors in table order, WinMain, CRT exit (sub_46ca50 throws
// HostExit; only the top level here catches it, _conventions.md §12e).
// <imports>
import { crtOperatorNew, clock, crtExit } from '../port/crt.js';
import { initStringTableAndCountdown } from '../port/free_407e51.js';
import { destroyGlobalApp } from '../port/free_4167a0.js';
import { parseCommandLineOption } from '../port/free_41bf1c.js';
import { constructCDAudioGlobal } from '../port/free_41edf3.js';
import { initMapObjectTagTable } from '../port/free_42ff42.js';
import { initGameSessionPool, initPlayerNodePool } from '../port/free_4427a0.js';
import { initRegistry } from '../port/registry.js';
import { G, initGlobals } from '../runtime/globals.js';
import { HostExit } from '../runtime/hostexit.ts';
import { initImage } from '../runtime/image.js';
import { zeroInit } from '../runtime/layouts.js';
import { csbyte } from '../runtime/mem.js';
import { preloadAssets } from './files.js';
import { installInput } from './input.js';
import { WM_TIMER, hostGetMessage, hostNextTimerDelay, hostPeekMessage } from './msgqueue.js';
import { preloadPictures } from './pictures.ts';
import { H } from './state.js';
import { DispatchMessageA, MessageBoxA, TranslateMessage } from './user32.js';
// </imports>

// Data sections of Capone.EXE (Capone.data, 194560 bytes, image.js) next to the other assets (assets/, §9);
// page-relative like the files module's preload URLs ('assets/<path>', files.js preloadAssets).
const IMAGE_URL = 'assets/Capone.data';

// WinMain stack frame kept across pump calls (sub_41ebd5 locals).
const F = {
    var_11c: null,      // [ebp-0x11c]: MSG (wParam at [ebp-0x114])
    var_fc: null,       // [ebp-0xfc]: char buffer (0xfc bytes up to ebp)
    var_100: 0,         // [ebp-0x100]: pointer to var_fc or 0
};

export const PUMP_IDLE = -1;   // GetMessageA would block (§3.5: yield to the browser)
export const PUMP_DONE = -2;   // WM_QUIT retrieved; winMainEnd ran; result in winMainResult
let winMainResult = 0;

// sub_41ebd5 0x41ebd5..0x41ecb6. Returns { done: true, ret } when WinMain returns before its message loop
// (option errors, allocation failure, sub_419f10 failure), else { done: false }.
export function winMainBegin(s0, s1, s2, s3) {
    let ebx;
    F.var_11c = zeroInit({}, 'W32_MSG');                // [ebp-0x11c]: MSG
    F.var_fc = new Uint8Array(0xfc);                    // [ebp-0xfc] (§12b)
    let eax = 0;                                        // 0x41ebdf: xor eax, eax
    F.var_100 = eax;                                    // 0x41ebe1: mov [ebp-0x100], eax
    G.data_4e49d0 = s0;                                 // 0x41ebe7..0x41ebea: mov [0x4e49d0], hInstance
    // 0x41ebf0..0x41ebfa: push 0; push 0; push 0x478ef4 "-host"; push [ebp+0x10]; call 0x41eae8
    if (parseCommandLineOption(s2, 0x478ef4, eax, eax) !== 0) {     // 0x41ec02: test eax,eax; jne 0x41ed12
        // 0x41ed12..0x41ed23: push 0x14; lea eax,[ebp-0xfc]; push eax; push 0x478f00 "-client"; push [ebp+0x10]
        ebx = parseCommandLineOption(s2, 0x478f00, F.var_fc, 0x14);
        // 0x41ed2d: cmp ebx, 4; ja 0x41ec14 (unsigned); 0x41ed36: jmp [4*ebx+0x478f1c]
        // table 0x478f1c (image) = [0x41ed3d, 0x41ec14, 0x41ed90, 0x41ed90, 0x41ed90]
        switch (ebx) {
            case 0: {                                   // 0x41ed3d
                const al = csbyte(F.var_fc, 0);         // 0x41ed3d: mov al, [ebp-0xfc]
                if (al < 0x30 || al > 0x39) {           // 0x41ed43..0x41ed49: cmp al,0x30; jl / cmp al,0x39; jg 0x41ed66
                    // 0x41ed66..0x41ed7e: push 0; push 0x476950; push 0x44; push 9; mov ecx,0x4a0cc0; call 0x467000;
                    // push eax; push 0; call [0x401fcc] MessageBoxA
                    MessageBoxA(0, G.data_4a0cc0.getString(9, 0x44), 0x476950, 0);
                    return { done: true, ret: 1 };      // 0x41ed84: mov eax, 1; ret 0x10
                }
                F.var_100 = F.var_fc;                   // 0x41ed4b..0x41ed51: lea eax,[ebp-0xfc]; mov [ebp-0x100], eax
                G.data_4779b0 = 1;                      // 0x41ed57: mov dword [0x4779b0], 1
                break;                                  // 0x41ed61: jmp 0x41ec14
            }
            case 1:                                     // 0x41ec14
                break;
            case 2:
            case 3:
            case 4:                                     // 0x41ed90
                // 0x41ed90..0x41eda8: push 0; push 0x476950; push 0x45; push 9; mov ecx,0x4a0cc0; call 0x467000;
                // push eax; push 0; call [0x401fcc] MessageBoxA
                MessageBoxA(0, G.data_4a0cc0.getString(9, 0x45), 0x476950, 0);
                return { done: true, ret: 1 };          // 0x41edae: mov eax, 1; ret 0x10
            default:                                    // ja 0x41ec14 (ebx > 4 unsigned)
                break;
        }
    } else {
        G.data_4779b0 = 1;                              // 0x41ec0a: mov dword [0x4779b0], 1
    }
    // 0x41ec14..0x41ec23: push 0x13; push 0x4e4dcc; push 0x478efa "-name"; push [ebp+0x10]; call 0x41eae8
    ebx = parseCommandLineOption(s2, 0x478efa, G.data_4e4dcc, 0x13);
    // 0x41ec2d: cmp ebx, 4; ja 0x41ec43 (unsigned); 0x41ec32: jmp [4*ebx+0x478f08]
    // table 0x478f08 (image) = [0x41ec39, 0x41ec43, 0x41edba, 0x41edba, 0x41edba]
    switch (ebx) {
        case 0:                                         // 0x41ec39
            G.data_4779b4 = 1;                          // 0x41ec39: mov dword [0x4779b4], 1
            break;
        case 1:                                         // 0x41ec43
            break;
        case 2:
        case 3:
        case 4:                                         // 0x41edba
            // 0x41edba..0x41edd2: push 0; push 0x476950; push 0x46; push 9; mov ecx,0x4a0cc0; call 0x467000;
            // push eax; push 0; call [0x401fcc] MessageBoxA
            MessageBoxA(0, G.data_4a0cc0.getString(9, 0x46), 0x476950, 0);
            return { done: true, ret: 1 };              // 0x41edd8: mov eax, 1; ret 0x10
        default:                                        // ja 0x41ec43
            break;
    }
    // 0x41ec43..0x41ec50: push 0x10844; call operator new; add esp,4; mov ebx, eax
    ebx = crtOperatorNew(0x10844);
    if (ebx !== 0) {                                    // 0x41ec52: test ebx,ebx; je 0x41ec5f
        zeroInit(ebx, 'CApp');                          // decision X2: new memory is zero-filled
        ebx = ebx.initApp();                          // 0x41ec56..0x41ec5d: mov ecx, ebx; call 0x419337; mov ebx, eax
    }
    G.data_477994 = ebx;                                // 0x41ec61: mov [0x477994], ebx
    if (ebx === 0) {                                    // 0x41ec5f: test ebx,ebx; 0x41ec67: jne 0x41ec72
        return { done: true, ret: 0 };                  // 0x41ec69: xor eax, eax; ret 0x10
    }
    // 0x41ec72..0x41ec86: push [ebp-0x100]; push [0x4779b0]; push [ebp+0x14]; push [ebp+0x8]; mov ecx,ebx; call 0x419f10
    if (ebx.initWindowAndDisplay(s0, s3, G.data_4779b0, F.var_100) === 0) {   // 0x41ec8b: test eax,eax; jne 0x41ecb6
        // 0x41ec8f..0x41eca7: push 0; push 0x476950; push 0x47; push 9; mov ecx,0x4a0cc0; call 0x467000;
        // push eax; push 0; call [0x401fcc] MessageBoxA
        MessageBoxA(0, G.data_4a0cc0.getString(9, 0x47), 0x476950, 0);
        return { done: true, ret: 0 };                  // 0x41ecad: xor eax, eax; ret 0x10
    }
    return { done: false };                             // 0x41ecb6: the message loop follows (winMainPump)
}

// One iteration of the loop 0x41ecb6..0x41ed10. Returns PUMP_IDLE (no message: the original blocks in
// GetMessageA), PUMP_DONE (GetMessageA returned 0; winMainEnd ran) or the dispatched message number.
export function winMainPump() {
    // 0x41ecb6..0x41ecc3 (first) / 0x41ecf9..0x41ed06 (later): push 0; push 0; push 0; lea eax,[ebp-0x11c];
    // push eax; call [0x401fc8] GetMessageA — non-blocking host form (§3.5)
    const r = hostGetMessage(F.var_11c);
    if (r < 0) return PUMP_IDLE;
    if (r === 0) {                                      // 0x41ecc9 / 0x41ed0c: test eax,eax; jne 0x41ecdf not taken
        winMainResult = winMainEnd(F.var_11c);          // 0x41eccd (0x41ed10: jmp 0x41eccd)
        return PUMP_DONE;
    }
    const m = F.var_11c.field_0x4;
    TranslateMessage(F.var_11c);                        // 0x41ecdf..0x41ece6: lea eax,[ebp-0x11c]; push eax; call [0x401fc0]
    DispatchMessageA(F.var_11c);                        // 0x41ecec..0x41ecf3: lea eax,[ebp-0x11c]; push eax; call [0x401fc4]
    return m;
}

// 0x41eccd..0x41ecdc: after the loop.
export function winMainEnd(msg) {
    destroyGlobalApp();                                       // 0x41eccd: call 0x419251
    return msg.field_0x8;                               // 0x41ecd2: mov eax, [ebp-0x114] (MSG.wParam); ret 0x10
}

// ---- CRT pieces of the startup that have no JS port (crt-library.md §2.3) ----

// Port of sub_46a398 — _cinit initializer (table 0x4a0bac..0x4a0b98): disasm 0x46a398
// `call 0x46a388; mov [0x4e469c], eax; ret` — the clock() base = GetTickCount() - [0x4e469c] with [0x4e469c] = 0
// (initGlobals), i.e. the tick at startup, so that clock() (crt.js sub_46a388) counts from the CRT start.
// UNVERIFIED (spec wording): §2.1 step 3 says "G.data_4e469c = 0 with hostTickMs() starting at 0"; hostTickMs()
// starts at page load and the asset preload runs before this point, so the original instruction is used instead.
function sub_46a398() {
    G.data_4e469c = clock();                       // 0x46a398..0x46a39d
}

// ---- scheduler (§3.5) ----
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

// Wait for the earliest timer when nothing is due (§3.5 "yields to the browser until the next input event or the
// earliest timer due time"). Input/posts call H.wake → requestPump.
function armTimer() {
    if (stopped) return;
    const d = hostNextTimerDelay();
    if (d < 0) return;
    if (timerHandle) clearTimeout(timerHandle);
    timerHandle = setTimeout(() => { timerHandle = 0; requestPump(); }, d);
}

// Runs winMainPump while a message or a due timer is available. Yields to the browser after every WM_TIMER
// dispatch (the frame the WM_TIMER handler flipped is presented when the task returns, §3.5), so that a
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
                crtExit(winMainResult);              // §2.1 step 6: CRT exit (throws HostExit)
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

// Top level: only HostExit is caught (§12e); the canvas keeps its last frame (Q-UI-5). Any other error stops the
// pump and propagates.
function topLevelCatch(e) {
    stopped = true;
    H.wake = null;
    if (timerHandle) { clearTimeout(timerHandle); timerHandle = 0; }
    if (e instanceof HostExit) return;
    throw e;
}

// Host bootstrap (§2.1 steps adapted per §3.5).
export async function boot(canvas) {
    H.canvas = canvas;
    // Step 1: image, globals (_conventions.md §6), vtables + VA registry (registry.js initRegistry).
    const resp = await fetch(IMAGE_URL);
    if (!resp.ok) throw new Error('boot: ' + IMAGE_URL + ' -> HTTP ' + resp.status);   // load error (shown by port_main.js)
    initImage(await resp.arrayBuffer());
    initGlobals();
    initRegistry();
    // Step 2: virtual file store (§9) — every listed asset is preloaded before the static ctors (§3.5, Q-FS-1).
    await preloadAssets();
    await preloadPictures();
    // hInstance = host module object (non-zero; resource module for LoadCursorA / LoadIconA, §2.1 step 5).
    H.hInstance = { kind: 'module', name: 'Capone.EXE' };
    installInput(canvas);
    H.wake = requestPump;
    try {
        // Step 3: CRT clock base (_cinit initializer sub_46a398). The other CRT initializers of table
        // 0x4a0b98..0x4a0bab (reko 0x4a0b98: sub_470bf8 critical section, sub_46eac4 empty, sub_46e670 setnfile(60),
        // sub_46e178 std handles, sub_469e4c float I/O hooks; crt-library.md §2.3 step 8) have their state held
        // statically by crt.js (CRT_FD_HANDLE, direct float-hook calls), so only the clock base runs here.
        sub_46a398();
        // Step 4: game static constructors in table order (crt-library.md §2.3 step 8). sub_470b60 (FPU init,
        // control word 0x13BF) precedes them in the table; the x87 emulation (src/runtime/x87.js) always runs at
        // PC=64 (§12a), so it has no host counterpart.
        initPlayerNodePool();
        initGameSessionPool();
        initMapObjectTagTable();
        constructCDAudioGlobal();
        initStringTableAndCountdown();
        // Step 5: WinMain(GetModuleHandleA(0), 0, lpCmdLine, 10) (0x46c164..0x46c177). Q-UI-4: lpCmdLine = "".
        const lpCmdLine = new Uint8Array(1);
        const b = winMainBegin(H.hInstance, 0, lpCmdLine, 10);
        if (b.done) {
            crtExit(b.ret);                          // Step 6: 0x46c17c..0x46c17d: push eax; call 0x46ca50
            return;
        }
    } catch (e) {
        topLevelCatch(e);
        return;
    }
    requestPump();
}
