// mm.js — WinMM / MSVFW32 host layer: mmio* wave reading (host-layer.md §6.4, §10), MCI CD audio
// (§6.2, §10 mciSendCommandA) and the MCIWnd video window (§6.3, §10 MCIWndCreateA / SendMessageA).
//
// Decisions applied (§3.6, user 2026-10-13):
//  * Q-AUD-2: CD audio behaves as missing — MCI_OPEN of "cdaudio" fails exactly as with no CD drive (reference
//    js-port/assets/lc.err: 15 x "Couldn't initialize CD Audio.").
//  * Q-VID-1/2: Welcome.avi / Final.avi cannot be opened — MCIWndCreateA still creates the window (§10 host
//    column: "create the window anyway, mode MCI_MODE_NOT_READY, no STOP notification"); the game then waits
//    on the loading screen until a key is pressed (0x41bbfd).
//
// mmio representation (free_4399f3.js / free_433b20.js headers): HMMIO = host object (below); MMCKINFO = struct
// object 'MMCKINFO' (field_0x0 ckid, field_0x4 cksize, field_0x8 fccType, field_0xc dwDataOffset, field_0x10
// dwFlags); MMIOINFO = struct object 'CMmioInfo' whose field_0x1c pchNext / field_0x20 pchEndRead /
// field_0x24 pchEndWrite are byte views of ONE shared buffer (bytePtrEq in free_4399f3.js compares
// .buffer and .byteOffset).
//
// Files: the virtual file store of §9 (key = path relative to the game directory, value = Uint8Array), looked up
// with files.js hostFileKey. H.files (files module) is used when set; otherwise the CRT table CRT_FILES (crt.js),
// which §9 says is the same table.
//
// Exports (Win32 imports): mmioOpenA, mmioGetInfo, mmioAdvance, mmioSetInfo, mmioSeek, mmioDescend, mmioRead,
// mmioAscend, mmioClose, mciSendCommandA, MCIWndCreateA.
// Exports (USER32 imports whose only call sites take the MCIWnd window, sub_468215): GetWindowRect, MoveWindow.
// Helpers: isMciWnd, mciWndGetWindowRect, mciWndMoveWindow, mciWndSendMessage (the window's hostWndProc, reached
// through user32.js SendMessageA), mciWndDestroyWindow (its hostDestroy, reached through user32.js DestroyWindow).
import { H } from './state.js';
import { hostRegisterChildWindow, PostMessageA } from './user32.js';
import { CRT_FILES } from '../port/crt.js';
import { hostFileKey } from './files.js';
import { cbyte, rd32 } from '../runtime/mem.js';

// ---------------------------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------------------------

// char* operand → JS string, one char per byte (the CRT file-store key convention, crt.js crtJsName).
// Forms passed by the port: an image VA (number), a cp1251 byte view (Int8Array/Uint8Array), or a struct object
// whose offset 0 is its char[] member (§12b: "a pointer to offset 0 of a struct is the object itself") —
// sub_439fa0 receives the CSoundSlot itself as the file name (CSoundSlot.js header, field_0x0 = i8[0x100]).
function charPtrName(p) {
    let b = p;
    if (typeof p === 'object' && p !== null && !ArrayBuffer.isView(p) && ArrayBuffer.isView(p.field_0x0)) {
        b = p.field_0x0;
    }
    if (typeof b !== 'number' && !ArrayBuffer.isView(b)) {
        throw new Error('mm: char* operand is not an image VA, byte view or char[] struct');
    }
    let s = '';
    for (let i = 0; ; i++) {
        const c = cbyte(b, i);
        if (c === 0) break;
        s += String.fromCharCode(c);
    }
    return s;
}

// §9 key lookup through files.js hostFileKey (the single §9 name rule: case-insensitive, '/' == '\', leading ".\"
// stripped, absolute paths miss) on the store H.files (= CRT_FILES, state.js "files"). Returns the Uint8Array or null.
function vfsLookup(name) {
    const key = hostFileKey(name);
    if (key === '') return null;
    const data = (H.files || CRT_FILES)[key];
    return (data instanceof Uint8Array) ? data : null;
}

function rdU32(data, off) {
    return rd32(data, off) >>> 0;
}

// ---------------------------------------------------------------------------------------------
// mmio (WINMM) — live chain sub_439fa0 → sub_439830 / sub_4399b0 / sub_4399f3 (§6.4)
// ---------------------------------------------------------------------------------------------

const MMIO_READ = 0x0;                        // mmsystem.h
const MMIO_ALLOCBUF = 0x10000;                // mmsystem.h; sub_439830 @0x439840 opens with 0x10000
const MMIO_FINDCHUNK = 0x10;                  // mmsystem.h; sub_439830 @0x4398c1, sub_4399b0 @0x4399db
const MMIO_FINDRIFF = 0x20;                   // mmsystem.h (no game site; SDK semantics)
const MMIO_FINDLIST = 0x40;                   // mmsystem.h (no game site; SDK semantics)
const MMIO_DEFAULTBUFFER = 8192;              // mmsystem.h; §10 mmioOpenA host column
const MMIOERR_CHUNKNOTFOUND = 265;            // mmsystem.h MMIOERR_BASE (256) + 9; §10 mmioDescend
const FOURCC_RIFF = 0x46464952;               // 'RIFF' (sub_439830 @0x43989e)
const FOURCC_LIST = 0x5453494c;               // 'LIST' (mmsystem.h)
const FOURCC_DOS = 0x20534f44;                // 'DOS ' (mmsystem.h; default I/O procedure)

// HMMIO host object. The buffer mirrors file bytes [bufOffset, bufOffset + endRead); the logical file position
// is bufOffset + next (MMIOINFO lBufOffset + (pchNext - pchBuffer)).
function makeHmmio(key, data, flags) {
    return {
        kind: 'HMMIO',
        key,                                  // file-store key (§9)
        data,                                 // file bytes (Uint8Array, read-only here)
        flags,                                // open flags (MMIOINFO.dwFlags)
        buf: new Uint8Array(MMIO_DEFAULTBUFFER),   // MMIO_ALLOCBUF buffer (pchBuffer / cchBuffer)
        bufOffset: 0,                         // lBufOffset
        next: 0,                              // pchNext - pchBuffer
        endRead: 0,                           // pchEndRead - pchBuffer
        closed: false,
    };
}

function mmPos(h) {
    return h.bufOffset + h.next;
}

// Move the logical position; the I/O buffer is invalidated (§10 mmioSeek: "invalidate the I/O buffer").
function mmSetPos(h, p) {
    h.bufOffset = p;
    h.next = 0;
    h.endRead = 0;
}

// Byte offset of a pchNext-style view inside h.buf (the views mmioGetInfo/mmioAdvance hand out).
function viewOffset(h, v) {
    if (!ArrayBuffer.isView(v) || v.buffer !== h.buf.buffer) {
        throw new Error('UNVERIFIED mmio: MMIOINFO pointer is not a view of this file\'s I/O buffer');
    }
    return v.byteOffset - h.buf.byteOffset;
}

// Copy the buffer state into the 'CMmioInfo' object (SDK MMIOINFO offsets).
function fillInfo(h, info) {
    info.field_0x0 = h.flags;                             // +0x00 dwFlags
    info.field_0x4 = FOURCC_DOS;                          // +0x04 fccIOProc
    // UNVERIFIED: +0x08 pIOProc (a WINMM code address), +0x0c wErrorRet, +0x10 htask, +0x30 adwInfo[3],
    // +0x3c/+0x40 dwReserved1/2 have no JS meaning and are never read by the game; left as they are.
    info.field_0x14 = h.buf.length;                       // +0x14 cchBuffer
    info.field_0x18 = h.buf.subarray(0);                  // +0x18 pchBuffer
    info.field_0x1c = h.buf.subarray(h.next);             // +0x1c pchNext
    info.field_0x20 = h.buf.subarray(h.endRead);          // +0x20 pchEndRead
    info.field_0x24 = h.buf.subarray(h.buf.length);       // +0x24 pchEndWrite = pchBuffer + cchBuffer
    info.field_0x28 = h.bufOffset;                        // +0x28 lBufOffset
    info.field_0x2c = h.bufOffset + h.endRead;            // +0x2c lDiskOffset
    info.field_0x44 = h;                                  // +0x44 hmmio
}

// mmioOpenA — IAT 0x401d80. Live: sub_439830 @0x439849 mmioOpenA(name, 0, 0x10000) (free_433b20.js:513); result
// tested for 0 (→ 0xe100). §10: open from the virtual file store read-only; miss → 0; HMMIO with an 8 KB buffer.
export function mmioOpenA(szFilename, lpmmioinfo, dwOpenFlags) {
    // UNVERIFIED: the other forms (0x11002 create/write in sub_439af0, memory files / MMIO_READWRITE through an
    // MMIOINFO in CMmio sub_447090/sub_4470b0) are reached only from dead code (§1, §10) and are not modelled.
    if (lpmmioinfo !== 0 || (dwOpenFlags >>> 0) !== (MMIO_ALLOCBUF | MMIO_READ)) {
        throw new Error('mmioOpenA: open form (info ' + (lpmmioinfo !== 0) + ', flags 0x' +
            (dwOpenFlags >>> 0).toString(16) + ') has no live call site');
    }
    if (szFilename === 0) return 0;
    const name = charPtrName(szFilename);
    const data = vfsLookup(name);
    if (!data) return 0;                                  // file not found → NULL (sub_439830 → 0xe100)
    return makeHmmio(name, data, dwOpenFlags >>> 0);
}

// mmioClose — IAT 0x401da8. Live: sub_439830 @0x439874, sub_439ab0 @0x439ad7, sub_439fa0 @0x43a006, flags 0;
// result ignored. §10: release the HMMIO object; return 0.
export function mmioClose(hmmio, wFlags) {
    hmmio.closed = true;
    return 0;
}

// mmioRead — IAT 0x401d9c. Live: sub_439830 @0x4398e2 (0x10 → PCMWAVEFORMAT Uint8Array), @0x439948 (2 → cbSize),
// @0x43998d (cbSize → GlobalAlloc block .subarray(0x12)). §10: copy min(n, fileLen - pos) bytes into the
// buffer at offset 0, advance pos, return the count (0 at EOF).
export function mmioRead(hmmio, pch, cch) {
    const h = hmmio;
    const pos = mmPos(h);
    const n = (cch | 0) <= 0 ? 0 : Math.min(cch | 0, Math.max(0, h.data.length - pos));
    const dst = (pch instanceof Uint8Array) ? pch : new Uint8Array(pch.buffer, pch.byteOffset, pch.byteLength);
    dst.set(h.data.subarray(pos, pos + n), 0);
    const np = pos + n;
    if (np <= h.bufOffset + h.endRead) h.next = np - h.bufOffset;   // still inside the buffered range
    else mmSetPos(h, np);
    return n;
}

// mmioSeek — IAT 0x401d90. Live: sub_4399b0 @0x4399c5 mmioSeek(h, ckRiff.dwDataOffset + 4, SEEK_SET)
// (free_433b20.js:616), compared with -1. §10: SEEK_SET 0 / SEEK_CUR 1 / SEEK_END 2; return the new position.
export function mmioSeek(hmmio, lOffset, iOrigin) {
    const h = hmmio;
    let np;
    if (iOrigin === 0) np = lOffset | 0;
    else if (iOrigin === 1) np = (mmPos(h) + (lOffset | 0)) | 0;
    else if (iOrigin === 2) np = (h.data.length + (lOffset | 0)) | 0;
    else return -1;
    // UNVERIFIED: only a negative position is treated as an error; WinMM does not fail a seek past EOF
    // (later reads then return 0).
    if (np < 0) return -1;
    mmSetPos(h, np);
    return np;
}

// mmioDescend — IAT 0x401d94. Live: sub_439830 @0x439892 (ck = s3, no parent, flags 0 → the RIFF chunk),
// @0x4398c9 ('fmt ' under the RIFF chunk, MMIO_FINDCHUNK), sub_4399b0 @0x4399e6 ('data', MMIO_FINDCHUNK).
// §10: read the 8-byte header at the current position (+4 fccType for RIFF/LIST); with a FIND flag skip
// word-aligned chunks until the id (and form type) match, staying inside the parent; fill ckid / cksize /
// fccType / dwDataOffset / dwFlags = 0; position = data start (after fccType for RIFF/LIST). Not found →
// MMIOERR_CHUNKNOTFOUND.
export function mmioDescend(hmmio, lpck, lpckParent, wFlags) {
    const h = hmmio;
    const data = h.data;
    const start = mmPos(h);
    // Search limit: end of the parent's data (dwDataOffset + cksize) or end of file.
    const limit = lpckParent !== 0 ? Math.min(data.length, (lpckParent.field_0xc >>> 0) + (lpckParent.field_0x4 >>> 0))
        : data.length;
    let srchId = 0, srchType = 0;
    if (wFlags & MMIO_FINDCHUNK) srchId = lpck.field_0x0 >>> 0;
    else if (wFlags & MMIO_FINDRIFF) { srchId = FOURCC_RIFF; srchType = lpck.field_0x8 >>> 0; }
    else if (wFlags & MMIO_FINDLIST) { srchId = FOURCC_LIST; srchType = lpck.field_0x8 >>> 0; }
    const searching = (wFlags & (MMIO_FINDCHUNK | MMIO_FINDRIFF | MMIO_FINDLIST)) !== 0;
    let p = start;
    for (;;) {
        if (p + 8 > limit) {
            // UNVERIFIED: the position after a failed descend (restored to the start here) and the contents of
            // lpck (left untouched here) are not documented; the game abandons the file on failure.
            mmSetPos(h, start);
            return MMIOERR_CHUNKNOTFOUND;
        }
        const id = rdU32(data, p);
        const size = rdU32(data, p + 4);
        const isRiffList = id === FOURCC_RIFF || id === FOURCC_LIST;
        const type = (isRiffList && p + 12 <= data.length) ? rdU32(data, p + 8) : 0;
        if (!searching || (id === srchId && (srchType === 0 || type === srchType))) {
            lpck.field_0x0 = id;                          // ckid
            lpck.field_0x4 = size;                        // cksize
            // UNVERIFIED: fccType of a non-RIFF/LIST chunk is "not used" (SDK); 0 is stored (never read by the game).
            lpck.field_0x8 = type;                        // fccType
            lpck.field_0xc = (p + 8) >>> 0;               // dwDataOffset (for RIFF/LIST: offset of fccType)
            lpck.field_0x10 = 0;                          // dwFlags
            mmSetPos(h, isRiffList ? p + 12 : p + 8);
            return 0;
        }
        p = p + 8 + ((size + 1) & ~1);                    // next chunk, word-aligned
    }
}

// mmioAscend — IAT 0x401da4. Live: sub_439830 @0x439967 mmioAscend(h, &ckIn 'fmt ', 0). §10: seek to
// ck.dwDataOffset + cksize rounded up to even; return 0.
export function mmioAscend(hmmio, lpck, wFlags) {
    // UNVERIFIED: the MMIO_DIRTY (written chunk) size fix-up applies only to write paths, which are dead (§1).
    mmSetPos(hmmio, (lpck.field_0xc >>> 0) + (((lpck.field_0x4 >>> 0) + 1) & ~1));
    return 0;
}

// mmioGetInfo — IAT 0x401d84. Live: sub_4399f3 @0x439a09 mmioGetInfo(h, var_50 'CMmioInfo', 0); nonzero → 1.
// §10: fill dwFlags / pchNext / pchEndRead / pchEndWrite as views of one buffer (bytePtrEq); return 0.
export function mmioGetInfo(hmmio, lpmmioinfo, wFlags) {
    fillInfo(hmmio, lpmmioinfo);
    return 0;
}

// mmioAdvance — IAT 0x401d88. Live: sub_4399f3 @0x439a7a mmioAdvance(h, info, MMIO_READ) when pchNext == pchEndRead;
// still equal afterwards → 0xe103 (EOF). §10: commit pchNext, refill the buffer from the file (up to 8192 bytes),
// pchNext = buffer start, pchEndRead = start + bytes read; return 0.
export function mmioAdvance(hmmio, lpmmioinfo, wFlags) {
    // UNVERIFIED: MMIO_WRITE (1) is used only by the dead sub_439c46 (§10) and is not modelled.
    if (wFlags !== MMIO_READ) throw new Error('mmioAdvance: flags ' + wFlags + ' have no live call site');
    const h = hmmio;
    const np = h.bufOffset + viewOffset(h, lpmmioinfo.field_0x1c);
    const n = Math.min(h.buf.length, Math.max(0, h.data.length - np));
    h.buf.set(h.data.subarray(np, np + n), 0);
    h.bufOffset = np;
    h.next = 0;
    h.endRead = n;
    fillInfo(h, lpmmioinfo);
    return 0;
}

// mmioSetInfo — IAT 0x401d8c. Live: sub_4399f3 @0x439a4c after copying; result tested == 0.
// §10: record info.pchNext as the buffer cursor; return 0.
export function mmioSetInfo(hmmio, lpmmioinfo, wFlags) {
    hmmio.next = viewOffset(hmmio, lpmmioinfo.field_0x1c);
    return 0;
}

// ---------------------------------------------------------------------------------------------
// MCI CD audio (CCDAudio, static instance 0x4a0e54; CCDAudio.js) — no CD device (Q-AUD-2, §6.2)
// ---------------------------------------------------------------------------------------------

const MCI_OPEN = 0x803;                       // CCDAudio.js:59 (sub_460890 @0x4608b0)
const MCI_OPEN_TYPE = 0x2000;                 // mmsystem.h; flags at sub_460890 @0x4608a0
const MCI_OPEN_TYPE_ID = 0x1000;              // mmsystem.h
// UNVERIFIED (§10 "which code"): the exact MCIERR returned by Windows for "cdaudio" without a CD drive is not
// recorded; any nonzero value is equivalent for the game (every result is only tested for 0).
// MCIERR_INVALID_DEVICE_NAME = MCIERR_BASE (256) + 7 is used.
const MCIERR_INVALID_DEVICE_NAME = 263;
// mmsystem.h MCIERR_INVALID_DEVICE_ID = MCIERR_BASE + 1: any command to a device id that is not open
// (§10: "MCI_CLOSE/STOP on an unopened id return nonzero"); no device is ever opened by this host.
const MCIERR_INVALID_DEVICE_ID = 257;

// mciSendCommandA — IAT 0x401d54. Sites (CCDAudio.js): MCI_OPEN 0x803 / MCI_SET 0x80d / MCI_STATUS 0x814 /
// MCI_PLAY 0x806 / MCI_STOP 0x808 / MCI_CLOSE 0x804; parameter blocks are raw Uint8Array (CCDAudio.js header).
// §10 default: MCI_OPEN of "cdaudio" returns a nonzero MCIERR and writes nothing; every other command fails
// because no device id is ever valid.
/** @returns {number} */
export function mciSendCommandA(IDDevice, uMsg, fdwCommand, dwParam) {
    if (uMsg === MCI_OPEN) {
        if ((fdwCommand & MCI_OPEN_TYPE) && !(fdwCommand & MCI_OPEN_TYPE_ID)) {
            // MCI_OPEN_PARMS +0x8 lpstrDeviceType (sub_460890 @0x460899: 0x48e774 "cdaudio")
            const type = charPtrName(rd32(dwParam, 0x8));
            if (type.toLowerCase() === 'cdaudio') return MCIERR_INVALID_DEVICE_NAME;
        }
        // UNVERIFIED: no other MCI device is opened by the game (§10 call-site list).
        throw new Error('mciSendCommandA: MCI_OPEN form not used by the game (flags 0x' + (fdwCommand >>> 0).toString(16) + ')');
    }
    return MCIERR_INVALID_DEVICE_ID;
}

// ---------------------------------------------------------------------------------------------
// MCIWnd video window (C4681e0 sub_468215; §6.3) — the .avi cannot be opened (Q-VID-1)
// ---------------------------------------------------------------------------------------------

const MCI_MODE_NOT_READY = 0x20c;             // mmsystem.h MCI_STRING_OFFSET (512) + 12; §10 MCIWndCreateA host column
const MCI_MODE_STOP = 0x20d;                  // mmsystem.h MCI_STRING_OFFSET (512) + 13; handler 0x41bae6 cmp [ebp+0x14], 0x20d
const MCIWNDM_NOTIFYMODE = 0x4c8;             // vfw.h WM_USER + 200; handler dispatch 0x41bae6
const MCI_PLAY = 0x806;                       // MCIWndPlay = SendMessage(hwnd, MCI_PLAY, 0, 0); C4681e0.js:97 (@0x46835a)

// MCIWndCreateA — IAT 0x401e10 (MSVFW32); sole site sub_468215 @0x4682c5 MCIWndCreateA(parent HWND, hInstance,
// 0x10a, szFile Int8Array) (C4681e0.js:67). The result is passed to GetWindowRect (0 → "Out of memory ..." and
// sub_4192e0), MoveWindow, SendMessageA(0x806) and later DestroyWindow (sub_4681f8).
// §10 host column for a file that cannot be opened: create the child window anyway, mode MCI_MODE_NOT_READY; the
// MCI_PLAY that follows posts MCIWNDM_NOTIFYMODE STOP (zero-length video, see mciWndSendMessage). Not drawn: nothing is rendered for it (UNVERIFIED: the real window shows
// its border/background and, because MCIWNDF_NOERRORDLG is not in 0x10a, an MCI error box).
export function MCIWndCreateA(hwndParent, hInstance, dwStyle, szFile) {
    const w = {
        kind: 'MCIWnd',
        parent: hwndParent,
        hInstance,
        style: dwStyle >>> 0,                 // 0x10a = NOPLAYBAR 2 | NOMENU 8 | NOTIFYMODE 0x100 (§10)
        file: charPtrName(szFile),
        mode: MCI_MODE_NOT_READY,
        // Window rectangle in parent client (= screen, popup at (0,0), §2.2) coordinates.
        // UNVERIFIED (§10, Q-MCI-1): "native video size (+1 px WS_BORDER each side) at (0,0) of the parent"; with no
        // media the native size is taken as 0x0, so the window is 2x2. Affects only sub_468215's centring arithmetic.
        x: 0, y: 0, w: 2, h: 2,
        destroyed: false,
        // Child-window contract of user32.js (state.js "hwnd"): SendMessageA / DispatchMessageA route here,
        // DestroyWindow calls hostDestroy (also when the main window is destroyed, §10 DestroyWindow).
        hostWndProc: mciWndSendMessage,
        hostDestroy: mciWndDestroyWindow,
    };
    // §10 MCIWndCreateA "Create a child-window host object (HWND)": registered as a child of the parent window
    // (hostId / parent / destroyed set by user32.js; kind 'MCIWnd' is kept).
    return hostRegisterChildWindow(hwndParent, w);
}

// Helper (not an original function): is `hwnd` an MCIWnd host object made by MCIWndCreateA?
export function isMciWnd(hwnd) {
    return typeof hwnd === 'object' && hwnd !== null && hwnd.kind === 'MCIWnd';
}

// Helper for USER32 GetWindowRect (sub_468215 @0x4682d7, rect = zeroInit 'W32_RECT'): screen rectangle; returns TRUE.
export function mciWndGetWindowRect(hwnd, lpRect) {
    lpRect.field_0x0 = hwnd.x | 0;                // left
    lpRect.field_0x4 = hwnd.y | 0;                // top
    lpRect.field_0x8 = (hwnd.x + hwnd.w) | 0;     // right
    lpRect.field_0xc = (hwnd.y + hwnd.h) | 0;     // bottom
    return 1;
}

// Helper for USER32 MoveWindow (sub_468215 @0x46833c: MoveWindow(mci, X, Y, nWidth, nHeight, FALSE)); returns TRUE.
export function mciWndMoveWindow(hwnd, X, Y, nWidth, nHeight, bRepaint) {
    hwnd.x = X | 0;
    hwnd.y = Y | 0;
    hwnd.w = nWidth | 0;
    hwnd.h = nHeight | 0;
    return 1;
}

// Helper for USER32 SendMessageA to an MCIWnd. Only call site: sub_468215 @0x46835a SendMessageA(mci, 0x806, 0, 0)
// (MCIWndPlay; result ignored). §10: "return 0 (MCI success) or an MCI error when the media is not open" — the
// media is never open here (Q-VID-1), so the video is treated as zero-length and finished (STOP posted at once).
export function mciWndSendMessage(hwnd, Msg, wParam, lParam) {
    if (Msg === MCI_PLAY) {
        // Host decision (user request 2026-10-14, host-layer.md §3.6 Q-VID-1 update): the absent .avi is treated as a
        // video of zero length that has finished playing, so the game takes the path it takes after Welcome.avi /
        // Final.avi end: MCIWnd (style 0x10a has MCIWNDF_NOTIFYMODE 0x100) posts MCIWNDM_NOTIFYMODE 0x4c8 to its
        // parent with wParam = the MCIWnd HWND and lParam = the new mode MCI_MODE_STOP 0x20d (handler 0x41bae6,
        // which tests only lParam == 0x20d). On a real system with the file missing no STOP notification arrives
        // and the game waits for a key/click (0x41bbfd); that literal behaviour is replaced here on purpose.
        hwnd.mode = MCI_MODE_STOP;
        PostMessageA(hwnd.parent, MCIWNDM_NOTIFYMODE, hwnd, MCI_MODE_STOP);
        // UNVERIFIED: the MCIERR value MCIWnd returns with no open device is not recorded; any nonzero is equivalent.
        return MCIERR_INVALID_DEVICE_ID;
    }
    throw new Error('mciWndSendMessage: message 0x' + (Msg >>> 0).toString(16) + ' has no game call site');
}

// Helper for USER32 DestroyWindow (sub_4681f8 @0x468204, from the 0x4c8 / key-skip paths of sub_41adb0); TRUE.
export function mciWndDestroyWindow(hwnd) {
    hwnd.destroyed = true;
    return 1;
}

// GetWindowRect — IAT 0x401f7c (USER32); sole site sub_468215 @0x4682d7 GetWindowRect(mciHwnd, W32_RECT)
// (C4681e0.js:74); 0 -> sub_468215 returns 0. §10: "Return the MCIWnd rect in screen coordinates; 1. Invalid HWND
// (0) -> return 0."
export function GetWindowRect(hWnd, lpRect) {
    if (hWnd === 0 || hWnd.destroyed) return 0;           // §10: invalid HWND -> 0
    if (isMciWnd(hWnd)) return mciWndGetWindowRect(hWnd, lpRect);
    // UNVERIFIED: no game call site passes another window (host-layer.json GetWindowRect call sites).
    throw new Error('GetWindowRect: only the MCIWnd window is queried by the game (sub_468215)');
}

// MoveWindow — IAT 0x401f80 (USER32); sole site sub_468215 @0x46833c MoveWindow(mci, 0x190 - w/2, 0x12c - h/2, w,
// h, FALSE) (C4681e0.js:93). §10: "Set the overlay rect; return 1 (0 for an invalid HWND)."
export function MoveWindow(hWnd, X, Y, nWidth, nHeight, bRepaint) {
    if (hWnd === 0 || hWnd.destroyed) return 0;           // §10: invalid HWND -> 0
    if (isMciWnd(hWnd)) return mciWndMoveWindow(hWnd, X, Y, nWidth, nHeight, bRepaint);
    // UNVERIFIED: no game call site moves another window (host-layer.json MoveWindow call sites).
    throw new Error('MoveWindow: only the MCIWnd window is moved by the game (sub_468215)');
}
