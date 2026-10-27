// WinMM / MSVFW32 host layer: MCI CD audio and the MCIWnd video window.
//
// Host behaviour:
//  * CD audio behaves as missing: MCI_OPEN of "cdaudio" fails exactly as with no CD drive (the original then logs
//    "Couldn't initialize CD Audio.").
//  * Welcome.avi / Final.avi cannot be opened. MCIWndCreateA still creates the window, and MCI_PLAY treats the
//    video as zero-length and already finished (see mciWndSendMessage).
//
// Exports (Win32 imports): mciSendCommandA, MCIWndCreateA.
// Exports (USER32 imports whose only call sites take the MCIWnd window, sub_468215): GetWindowRect, MoveWindow.
// Helpers: isMciWnd, mciWndGetWindowRect, mciWndMoveWindow, mciWndSendMessage (the window's hostWndProc, reached
// through user32.ts SendMessageA), mciWndDestroyWindow (its hostDestroy, reached through user32.ts DestroyWindow).
import { H } from './state.ts';
import { PostMessageA, hostRegisterChildWindow } from './user32.ts';
import { cbyte } from '../runtime/mem.ts';
import type { ChildWindow, HostModule, Hwnd, LParam, MainWindow, WParam } from './state.ts';
import type { CText } from './draw.ts';
import type { Rect } from '../port/structs.ts';

// The MCIWnd host window object (MCIWndCreateA).
export interface MciWindow extends ChildWindow {
    kind: 'MCIWnd';
    style: number;
    file: string;
    mode: number;
    x: number;
    y: number;
    w: number;
    h: number;
}

// ---------------------------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------------------------

// char* operand → JS string, one char per byte.
// Forms passed by the port: a JS string, a cp1251 byte view (Int8Array/Uint8Array), or a struct
// object whose offset 0 is its char[] member (a pointer to offset 0 of a struct is the object itself) —
// a struct passed as its first char[] field.
function charPtrName(p: CText | { field_0x0: ArrayBufferView }): string {
    if (typeof p === 'string') return p;
    let b: unknown = p;
    if (typeof p === 'object' && p !== null && !ArrayBuffer.isView(p) && ArrayBuffer.isView(p.field_0x0)) {
        b = p.field_0x0;
    }
    if (!ArrayBuffer.isView(b)) {
        throw new Error('mm: char* operand is not a string, byte view or char[] struct');
    }
    let s = '';
    for (let i = 0; ; i++) {
        const c = cbyte(b, i);
        if (c === 0) break;
        s += String.fromCharCode(c);
    }
    return s;
}

// ---------------------------------------------------------------------------------------------
// MCI CD audio (CCDAudio) — no CD device
// ---------------------------------------------------------------------------------------------

const MCI_OPEN = 0x803;                       // used by CCDAudio
const MCI_OPEN_TYPE = 0x2000;                 // mmsystem.h; CCDAudio opens with this flag
const MCI_OPEN_TYPE_ID = 0x1000;              // mmsystem.h
// UNVERIFIED: the exact MCIERR returned by Windows for "cdaudio" without a CD drive is not
// recorded; any nonzero value is equivalent for the game (every result is only tested for 0).
// MCIERR_INVALID_DEVICE_NAME = MCIERR_BASE (256) + 7 is used.
const MCIERR_INVALID_DEVICE_NAME = 263;
// mmsystem.h MCIERR_INVALID_DEVICE_ID = MCIERR_BASE + 1: any command to a device id that is not open
// (MCI_CLOSE/STOP on an unopened id return nonzero); no device is ever opened by this host.
const MCIERR_INVALID_DEVICE_ID = 257;

// MCI_OPEN_PARMS as CCDAudio passes it.
interface MciOpenParms {
    deviceId: number;
    deviceType: string;
}

// mciSendCommandA — CCDAudio sends MCI_OPEN 0x803 / MCI_SET 0x80d / MCI_STATUS 0x814 / MCI_PLAY 0x806 /
// MCI_STOP 0x808 / MCI_CLOSE 0x804; parameter blocks are raw Uint8Array, except MCI_OPEN's
// { deviceId, deviceType }.
// MCI_OPEN of "cdaudio" returns a nonzero MCIERR and writes nothing; every other command fails
// because no device id is ever valid.
export function mciSendCommandA(IDDevice: number, uMsg: number, fdwCommand: number, dwParam: MciOpenParms | Uint8Array | 0): number {
    if (uMsg === MCI_OPEN) {
        if ((fdwCommand & MCI_OPEN_TYPE) && !(fdwCommand & MCI_OPEN_TYPE_ID)) {
            const type = (dwParam as MciOpenParms).deviceType;
            if (type.toLowerCase() === 'cdaudio') return MCIERR_INVALID_DEVICE_NAME;
        }
        // UNVERIFIED: no other MCI device is opened by the game.
        throw new Error('mciSendCommandA: MCI_OPEN form not used by the game (flags 0x' + (fdwCommand >>> 0).toString(16) + ')');
    }
    return MCIERR_INVALID_DEVICE_ID;
}

// ---------------------------------------------------------------------------------------------
// MCIWnd video window (CVideoPlayer sub_468215) — the .avi cannot be opened
// ---------------------------------------------------------------------------------------------

const MCI_MODE_NOT_READY = 0x20c;             // mmsystem.h MCI_STRING_OFFSET (512) + 12
const MCI_MODE_STOP = 0x20d;                  // mmsystem.h MCI_STRING_OFFSET (512) + 13; the game's handler tests for it
const MCIWNDM_NOTIFYMODE = 0x4c8;             // vfw.h WM_USER + 200
const MCI_PLAY = 0x806;                       // MCIWndPlay = SendMessage(hwnd, MCI_PLAY, 0, 0)

// MCIWndCreateA (MSVFW32) — sole call site sub_468215: MCIWndCreateA(parent HWND, hInstance, 0x10a, szFile).
// The result is passed to GetWindowRect (0 → "Out of memory ..."), MoveWindow, SendMessageA(0x806) and later
// DestroyWindow. For a file that cannot be opened the child window is created anyway, mode MCI_MODE_NOT_READY;
// the MCI_PLAY that follows posts MCIWNDM_NOTIFYMODE STOP (zero-length video, see mciWndSendMessage). Nothing is
// rendered for it (UNVERIFIED: the real window shows its border/background and, because MCIWNDF_NOERRORDLG is
// not in 0x10a, an MCI error box).
export function MCIWndCreateA(hwndParent: MainWindow | 0, hInstance: HostModule | 0, dwStyle: number, szFile: CText): MciWindow {
    const w = {
        kind: 'MCIWnd' as const,
        parent: hwndParent,
        hInstance,
        style: dwStyle >>> 0,                 // 0x10a = NOPLAYBAR 2 | NOMENU 8 | NOTIFYMODE 0x100
        file: charPtrName(szFile),
        mode: MCI_MODE_NOT_READY,
        // Window rectangle in parent client (= screen, popup at (0,0)) coordinates.
        // UNVERIFIED: native video size (+1 px WS_BORDER each side) at (0,0) of the parent; with no media the
        // native size is taken as 0x0, so the window is 2x2. Affects only the video player's centring arithmetic.
        x: 0, y: 0, w: 2, h: 2,
        destroyed: false,
        // Child-window contract of user32.ts (state.ts "hwnd"): SendMessageA / DispatchMessageA route here,
        // DestroyWindow calls hostDestroy (also when the main window is destroyed).
        hostWndProc: mciWndSendMessage,
        hostDestroy: mciWndDestroyWindow,
    };
    // Registered as a child of the parent window
    // (hostId / parent / destroyed set by user32.ts; kind 'MCIWnd' is kept).
    return hostRegisterChildWindow(hwndParent, w) as MciWindow;
}

// Helper (not an original function): is `hwnd` an MCIWnd host object made by MCIWndCreateA?
export function isMciWnd(hwnd: Hwnd): hwnd is MciWindow {
    return typeof hwnd === 'object' && hwnd !== null && hwnd.kind === 'MCIWnd';
}

// Helper for USER32 GetWindowRect: screen rectangle; returns TRUE.
export function mciWndGetWindowRect(hwnd: MciWindow, lpRect: Rect): number {
    lpRect.left = hwnd.x | 0;
    lpRect.top = hwnd.y | 0;
    lpRect.right = (hwnd.x + hwnd.w) | 0;
    lpRect.bottom = (hwnd.y + hwnd.h) | 0;
    return 1;
}

// Helper for USER32 MoveWindow (called as MoveWindow(mci, X, Y, nWidth, nHeight, FALSE)); returns TRUE.
export function mciWndMoveWindow(hwnd: MciWindow, X: number, Y: number, nWidth: number, nHeight: number, bRepaint: number): number {
    hwnd.x = X | 0;
    hwnd.y = Y | 0;
    hwnd.w = nWidth | 0;
    hwnd.h = nHeight | 0;
    return 1;
}

// Helper for USER32 SendMessageA to an MCIWnd. Only call site: SendMessageA(mci, 0x806, 0, 0) (MCIWndPlay; result
// ignored). Returns an MCI error because the media is never open here; the video is treated as zero-length and
// finished (STOP posted at once).
export function mciWndSendMessage(hwnd: MciWindow, Msg: number, wParam: WParam, lParam: LParam): number {
    if (Msg === MCI_PLAY) {
        // Deliberate deviation: the absent .avi is treated as a video of zero length that has finished playing,
        // so the game takes the path it takes after Welcome.avi / Final.avi end: MCIWnd (style 0x10a has
        // MCIWNDF_NOTIFYMODE 0x100) posts MCIWNDM_NOTIFYMODE 0x4c8 to its parent with wParam = the MCIWnd HWND and
        // lParam = the new mode MCI_MODE_STOP 0x20d (the game's handler tests only lParam == 0x20d). On a real
        // system with the file missing no STOP notification arrives and the game waits for a key/click.
        hwnd.mode = MCI_MODE_STOP;
        PostMessageA(hwnd.parent, MCIWNDM_NOTIFYMODE, hwnd, MCI_MODE_STOP);
        // UNVERIFIED: the MCIERR value MCIWnd returns with no open device is not recorded; any nonzero is equivalent.
        return MCIERR_INVALID_DEVICE_ID;
    }
    throw new Error('mciWndSendMessage: message 0x' + (Msg >>> 0).toString(16) + ' has no game call site');
}

// Helper for USER32 DestroyWindow (after the video ends or is skipped by a key); returns TRUE.
export function mciWndDestroyWindow(hwnd: MciWindow): number {
    hwnd.destroyed = true;
    return 1;
}

// GetWindowRect (USER32) — sole call site sub_468215 passes the MCIWnd window; on 0 it returns 0.
// Returns the MCIWnd rect in screen coordinates and 1; an invalid HWND (0) returns 0.
export function GetWindowRect(hWnd: Hwnd, lpRect: Rect): number {
    if (hWnd === 0 || hWnd.destroyed) return 0;           // invalid HWND -> 0
    if (isMciWnd(hWnd)) return mciWndGetWindowRect(hWnd, lpRect);
    // UNVERIFIED: no game call site passes another window.
    throw new Error('GetWindowRect: only the MCIWnd window is queried by the game (sub_468215)');
}

// MoveWindow (USER32) — sole call site sub_468215: MoveWindow(mci, 0x190 - w/2, 0x12c - h/2, w, h, FALSE).
// Sets the overlay rect; returns 1 (0 for an invalid HWND).
export function MoveWindow(hWnd: Hwnd, X: number, Y: number, nWidth: number, nHeight: number, bRepaint: number): number {
    if (hWnd === 0 || hWnd.destroyed) return 0;           // invalid HWND -> 0
    if (isMciWnd(hWnd)) return mciWndMoveWindow(hWnd, X, Y, nWidth, nHeight, bRepaint);
    // UNVERIFIED: no game call site moves another window.
    throw new Error('MoveWindow: only the MCIWnd window is moved by the game (sub_468215)');
}
