// WinMM / MSVFW32 host layer: mmio* wave reading, MCI CD audio and the MCIWnd video window.
//
// Host behaviour:
//  * CD audio behaves as missing: MCI_OPEN of "cdaudio" fails exactly as with no CD drive (the original then logs
//    "Couldn't initialize CD Audio.").
//  * Welcome.avi / Final.avi cannot be opened. MCIWndCreateA still creates the window, and MCI_PLAY treats the
//    video as zero-length and already finished (see mciWndSendMessage).
//
// mmio representation: HMMIO = host object (below); MMCKINFO = struct object 'MMCKINFO' (field_0x0 ckid,
// field_0x4 cksize, field_0x8 fccType, field_0xc dwDataOffset, field_0x10 dwFlags); MMIOINFO = struct object
// 'CMmioInfo' whose field_0x1c pchNext / field_0x20 pchEndRead / field_0x24 pchEndWrite are byte views of ONE
// shared buffer (wave.js bytePtrEq compares .buffer and .byteOffset).
//
// Files: the virtual file store (key = path relative to the game directory, value = Uint8Array), looked up
// with files.js hostFileKey. H.files (files module) is used when set; otherwise the CRT table CRT_FILES (crt.js),
// which is the same table.
//
// Exports (Win32 imports): mmioOpenA, mmioGetInfo, mmioAdvance, mmioSetInfo, mmioSeek, mmioDescend, mmioRead,
// mmioAscend, mmioClose, mciSendCommandA, MCIWndCreateA.
// Exports (USER32 imports whose only call sites take the MCIWnd window, sub_468215): GetWindowRect, MoveWindow.
// Helpers: isMciWnd, mciWndGetWindowRect, mciWndMoveWindow, mciWndSendMessage (the window's hostWndProc, reached
// through user32.js SendMessageA), mciWndDestroyWindow (its hostDestroy, reached through user32.js DestroyWindow).
import { H } from './state.js';
import { PostMessageA, hostRegisterChildWindow } from './user32.js';
import { CRT_FILES } from '../port/crt.js';
import { hostFileKey } from './files.js';
import { cbyte, rd32 } from '../runtime/mem.js';

// ---------------------------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------------------------

// char* operand → JS string, one char per byte (the CRT file-store key convention, crt.js crtJsName).
// Forms passed by the port: an image address (number), a cp1251 byte view (Int8Array/Uint8Array), or a struct
// object whose offset 0 is its char[] member (a pointer to offset 0 of a struct is the object itself) —
// CSoundSlot passes itself as the file name (its first field is the wave path).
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

// File-store lookup through files.js hostFileKey (case-insensitive, '/' == '\', leading ".\" stripped, absolute
// paths miss) on the store H.files (= CRT_FILES, state.js "files"). Returns the Uint8Array or null.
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
// mmio (WINMM) — used by the wave loader (CSoundSlot, wave.js)
// ---------------------------------------------------------------------------------------------

const MMIO_READ = 0x0;                        // mmsystem.h
const MMIO_ALLOCBUF = 0x10000;                // mmsystem.h; the wave loader opens with 0x10000
const MMIO_FINDCHUNK = 0x10;                  // mmsystem.h; used by the wave loader
const MMIO_FINDRIFF = 0x20;                   // mmsystem.h (no game site; SDK semantics)
const MMIO_FINDLIST = 0x40;                   // mmsystem.h (no game site; SDK semantics)
const MMIO_DEFAULTBUFFER = 8192;              // mmsystem.h
const MMIOERR_CHUNKNOTFOUND = 265;            // mmsystem.h MMIOERR_BASE (256) + 9
const FOURCC_RIFF = 0x46464952;               // 'RIFF'
const FOURCC_LIST = 0x5453494c;               // 'LIST' (mmsystem.h)
const FOURCC_DOS = 0x20534f44;                // 'DOS ' (mmsystem.h; default I/O procedure)

// HMMIO host object. The buffer mirrors file bytes [bufOffset, bufOffset + endRead); the logical file position
// is bufOffset + next (MMIOINFO lBufOffset + (pchNext - pchBuffer)).
function makeHmmio(key, data, flags) {
    return {
        kind: 'HMMIO',
        key,                                  // file-store key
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

// Move the logical position; the I/O buffer is invalidated.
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

// mmioOpenA — the wave loader calls mmioOpenA(name, 0, 0x10000) and tests the result for 0 (→ 0xe100).
// Opens from the virtual file store read-only; miss → 0; HMMIO with an 8 KB buffer.
export function mmioOpenA(szFilename, lpmmioinfo, dwOpenFlags) {
    // UNVERIFIED: the other forms (0x11002 create/write in sub_439af0, memory files / MMIO_READWRITE through an
    // MMIOINFO in CMmio sub_447090/sub_4470b0) are reached only from dead code and are not modelled.
    if (lpmmioinfo !== 0 || (dwOpenFlags >>> 0) !== (MMIO_ALLOCBUF | MMIO_READ)) {
        throw new Error('mmioOpenA: open form (info ' + (lpmmioinfo !== 0) + ', flags 0x' +
            (dwOpenFlags >>> 0).toString(16) + ') has no live call site');
    }
    if (szFilename === 0) return 0;
    const name = charPtrName(szFilename);
    const data = vfsLookup(name);
    if (!data) return 0;                                  // file not found → NULL (the caller returns 0xe100)
    return makeHmmio(name, data, dwOpenFlags >>> 0);
}

// mmioClose — always called with flags 0; the result is ignored. Releases the HMMIO object; returns 0.
export function mmioClose(hmmio, wFlags) {
    hmmio.closed = true;
    return 0;
}

// mmioRead — the wave loader reads 0x10 bytes (PCMWAVEFORMAT), 2 bytes (cbSize) and cbSize bytes (into a
// GlobalAlloc block). Copies min(n, fileLen - pos) bytes into the buffer at offset 0, advances pos and returns
// the count (0 at EOF).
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

// mmioSeek — the wave loader calls mmioSeek(h, ckRiff.dwDataOffset + 4, SEEK_SET) and compares with -1.
// SEEK_SET 0 / SEEK_CUR 1 / SEEK_END 2; returns the new position.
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

// mmioDescend — the wave loader descends into the RIFF chunk (no parent, flags 0), then 'fmt ' and 'data'
// under it (MMIO_FINDCHUNK). Reads the 8-byte header at the current position (+4 fccType for RIFF/LIST); with a FIND flag skip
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

// mmioAscend — the wave loader ascends out of 'fmt ' with flags 0. Seeks to ck.dwDataOffset + cksize rounded
// up to even; returns 0.
export function mmioAscend(hmmio, lpck, wFlags) {
    // UNVERIFIED: the MMIO_DIRTY (written chunk) size fix-up applies only to write paths, which are dead.
    mmSetPos(hmmio, (lpck.field_0xc >>> 0) + (((lpck.field_0x4 >>> 0) + 1) & ~1));
    return 0;
}

// mmioGetInfo — the wave reader treats a nonzero result as failure. Fills dwFlags / pchNext / pchEndRead /
// pchEndWrite as views of one buffer (compared with bytePtrEq); returns 0.
export function mmioGetInfo(hmmio, lpmmioinfo, wFlags) {
    fillInfo(hmmio, lpmmioinfo);
    return 0;
}

// mmioAdvance — the wave reader calls mmioAdvance(h, info, MMIO_READ) when pchNext == pchEndRead; still equal
// afterwards → 0xe103 (EOF). Commits pchNext, refill the buffer from the file (up to 8192 bytes),
// pchNext = buffer start, pchEndRead = start + bytes read; returns 0.
export function mmioAdvance(hmmio, lpmmioinfo, wFlags) {
    // UNVERIFIED: MMIO_WRITE (1) is used only by the dead sub_439c46 and is not modelled.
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

// mmioSetInfo — called by the wave reader after copying; the result is tested == 0.
// Records info.pchNext as the buffer cursor; returns 0.
export function mmioSetInfo(hmmio, lpmmioinfo, wFlags) {
    hmmio.next = viewOffset(hmmio, lpmmioinfo.field_0x1c);
    return 0;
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

// mciSendCommandA — CCDAudio sends MCI_OPEN 0x803 / MCI_SET 0x80d / MCI_STATUS 0x814 / MCI_PLAY 0x806 /
// MCI_STOP 0x808 / MCI_CLOSE 0x804; parameter blocks are raw Uint8Array.
// MCI_OPEN of "cdaudio" returns a nonzero MCIERR and writes nothing; every other command fails
// because no device id is ever valid.
/** @returns {number} */
export function mciSendCommandA(IDDevice, uMsg, fdwCommand, dwParam) {
    if (uMsg === MCI_OPEN) {
        if ((fdwCommand & MCI_OPEN_TYPE) && !(fdwCommand & MCI_OPEN_TYPE_ID)) {
            // MCI_OPEN_PARMS +0x8 lpstrDeviceType ("cdaudio")
            const type = charPtrName(rd32(dwParam, 0x8));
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
export function MCIWndCreateA(hwndParent, hInstance, dwStyle, szFile) {
    const w = {
        kind: 'MCIWnd',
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
        // Child-window contract of user32.js (state.js "hwnd"): SendMessageA / DispatchMessageA route here,
        // DestroyWindow calls hostDestroy (also when the main window is destroyed).
        hostWndProc: mciWndSendMessage,
        hostDestroy: mciWndDestroyWindow,
    };
    // Registered as a child of the parent window
    // (hostId / parent / destroyed set by user32.js; kind 'MCIWnd' is kept).
    return hostRegisterChildWindow(hwndParent, w);
}

// Helper (not an original function): is `hwnd` an MCIWnd host object made by MCIWndCreateA?
export function isMciWnd(hwnd) {
    return typeof hwnd === 'object' && hwnd !== null && hwnd.kind === 'MCIWnd';
}

// Helper for USER32 GetWindowRect: screen rectangle; returns TRUE.
export function mciWndGetWindowRect(hwnd, lpRect) {
    lpRect.field_0x0 = hwnd.x | 0;                // left
    lpRect.field_0x4 = hwnd.y | 0;                // top
    lpRect.field_0x8 = (hwnd.x + hwnd.w) | 0;     // right
    lpRect.field_0xc = (hwnd.y + hwnd.h) | 0;     // bottom
    return 1;
}

// Helper for USER32 MoveWindow (called as MoveWindow(mci, X, Y, nWidth, nHeight, FALSE)); returns TRUE.
export function mciWndMoveWindow(hwnd, X, Y, nWidth, nHeight, bRepaint) {
    hwnd.x = X | 0;
    hwnd.y = Y | 0;
    hwnd.w = nWidth | 0;
    hwnd.h = nHeight | 0;
    return 1;
}

// Helper for USER32 SendMessageA to an MCIWnd. Only call site: SendMessageA(mci, 0x806, 0, 0) (MCIWndPlay; result
// ignored). Returns an MCI error because the media is never open here; the video is treated as zero-length and
// finished (STOP posted at once).
export function mciWndSendMessage(hwnd, Msg, wParam, lParam) {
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
export function mciWndDestroyWindow(hwnd) {
    hwnd.destroyed = true;
    return 1;
}

// GetWindowRect (USER32) — sole call site sub_468215 passes the MCIWnd window; on 0 it returns 0.
// Returns the MCIWnd rect in screen coordinates and 1; an invalid HWND (0) returns 0.
export function GetWindowRect(hWnd, lpRect) {
    if (hWnd === 0 || hWnd.destroyed) return 0;           // invalid HWND -> 0
    if (isMciWnd(hWnd)) return mciWndGetWindowRect(hWnd, lpRect);
    // UNVERIFIED: no game call site passes another window.
    throw new Error('GetWindowRect: only the MCIWnd window is queried by the game (sub_468215)');
}

// MoveWindow (USER32) — sole call site sub_468215: MoveWindow(mci, 0x190 - w/2, 0x12c - h/2, w, h, FALSE).
// Sets the overlay rect; returns 1 (0 for an invalid HWND).
export function MoveWindow(hWnd, X, Y, nWidth, nHeight, bRepaint) {
    if (hWnd === 0 || hWnd.destroyed) return 0;           // invalid HWND -> 0
    if (isMciWnd(hWnd)) return mciWndMoveWindow(hWnd, X, Y, nWidth, nHeight, bRepaint);
    // UNVERIFIED: no game call site moves another window.
    throw new Error('MoveWindow: only the MCIWnd window is moved by the game (sub_468215)');
}
