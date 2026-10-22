// free_433b20.js — free functions (no owning class per _owners_final.json), batch B_433b20.
// Strict port of: sub_433b20, sub_433bf0, sub_433c70, sub_433d30, sub_433d70, sub_436c70, sub_436c90,
// sub_436cd0, sub_436cf0, sub_436d10, sub_436d90, sub_436dd0, sub_436df0, sub_436ea0, sub_436ec0,
// sub_436f20, sub_436f40, sub_436f60, sub_437280, sub_437390, sub_437760, sub_4378e6, sub_4383b0,
// sub_439830, sub_4399b0.
//
// Representations used in this file (_conventions.md §4, §11 X4, §12):
//  - WSOCK32 imports are called through their ordinal shims (crt-library.json thunks 0x472c5c..0x472c92):
//    #23 socket, #57 gethostname, #52 gethostbyname, #9 htons, #2 bind, #13 listen, #3 closesocket,
//    #16 recv, #19 send, #111 WSAGetLastError.
//  - A local SOCKADDR_IN is zeroInit({}, 'SOCKADDR_IN').
//  - Stack byte buffers are Uint8Array; `char*` parameters are read with cbyte/csbyte and advanced
//    with cadd.
//  - Scalar out-params (`int16_t*`, HMMIO*, WAVEFORMATEX**) are refs from mem.js: .get() / .set(v).
//  - MMCKINFO pointers are struct objects with the 'MMCKINFO' layout; a local one is zeroInit({}, 'MMCKINFO').
//  - COM objects are host objects called as obj.vtable[off](obj, ...).
// ===================================================================================
// WinSock helpers (0x433b20..0x433dac)
// ===================================================================================
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u8 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, csbyte, fieldPtr, int16 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_111, Ordinal_WSOCK32_13, Ordinal_WSOCK32_16, Ordinal_WSOCK32_19, Ordinal_WSOCK32_2, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_9, mmioDescend, mmioSeek } from "../runtime/win32.js";
import { fclose, fopen, fprintf, memmove, strlen } from "./crt.js";
import { setSocketNonBlocking } from "./free_42ff42.js";
// </imports>

// Original: sub_433b20 at 0x433b20
// cdecl (plain ret), s0 = port (pushed 0x9c5 by the only caller 0x445867). Creates a TCP socket, makes it
// non-blocking (sub_433af0), binds it to the local host's first address with port htons(s0), listens.
// Returns the socket, or -1 (0xffffffff) on any failure (the socket is closed first, except when socket() failed).
/** Creates a non-blocking TCP socket bound to the local host address and listening on port. */
export function createListenSocket(port) {
    const hostName = new Uint8Array(0x114 - 0x14);       // [ebp-0x114] host name buffer (0x100 bytes up to [ebp-0x14])
    const addrCopy = new Uint8Array(4);                   // [ebp-0x14] dword local, only written by the memcpy @0x433ba5
    const addr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x10] SOCKADDR_IN
    // socket(AF_INET=2, SOCK_STREAM=1, IPPROTO_TCP=6)
    const sock = Ordinal_WSOCK32_23(2, 1, 6);
    let result = 0xffffffff | 0;
    if ((sock | 0) === result) {
        return result;
    }
    result = setSocketNonBlocking(sock);
    if ((result | 0) !== -1) {
        result = Ordinal_WSOCK32_57(hostName, 0xff);
        if ((result | 0) !== -1) {
            const hostEnt = Ordinal_WSOCK32_52(hostName);
            if (hostEnt) {
                addr.field_0x0 = 2;
                // UNVERIFIED: no W32_HOSTENT layout exists; the gethostbyname host shim's HOSTENT is assumed to be a
                // struct with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
                // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
                // sub_469380 struct<->bytes rule.
                memmove(fieldPtr(addr, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
                // the copy into [ebp-0x14] is never read
                memmove(addrCopy, hostEnt.field_0xc[0], 4);
                addr.field_0x2 = Ordinal_WSOCK32_9(port) & 0xffff;
                // both memmove calls
                // [ebp-0x8..-0x1] sin_zero is never written: stack garbage in the original.
                // UNVERIFIED: sin_zero stays 0 from zeroInit instead of stack garbage.
                result = Ordinal_WSOCK32_2(sock, addr, 0x10);
                if (result === 0) {
                    result = Ordinal_WSOCK32_13(sock, 5);
                    if (result === 0) {
                        return sock;
                    }
                }
            }
        }
    }
    // no add esp (stdcall import)
    Ordinal_WSOCK32_3(sock);
    return 0xffffffff | 0;
}

// Original: sub_433bf0 at 0x433bf0
// cdecl (plain ret): s0 = socket, s1 = destination buffer, s2 = capacity (only its low word is read, movsx).
// Peeks the first byte (message length L); when L+1 bytes are not yet available returns 0; when L+1 exceeds
// the capacity returns -1; otherwise receives L+1 bytes into s1 and returns recv's result.
/** Peeks a length-prefixed message and receives it only once all of its bytes are available. */
export function recvWholeMessage(socket, outBuffer, capacity) {
    const peekBuf = new Uint8Array(0x100);              // [ebp-0x104] peek buffer (0x100 bytes)
    let received = Ordinal_WSOCK32_16(socket, peekBuf, 0x100, 2);
    if ((received | 0) === -1) {
        if (Ordinal_WSOCK32_111() !== 0x2733) {
            return 0xffffffff | 0;
        }
        return 0;
    }
    if (received === 0) {
        return 0;
    }
    const msgLen = peekBuf[0] & 0xffff;
    let size = int16(msgLen);
    if (size >= received) {
        return 0;
    }
    size = int16(msgLen) + 1;
    if (size > int16(capacity)) {
        return 0xffffffff | 0;
    }
    received = Ordinal_WSOCK32_16(socket, outBuffer, size, 0);
    return received;
}

// Original: sub_433c70 at 0x433c70
// cdecl (plain ret), 6 slots. Caller 0x444491..0x4444b3 (sub_444485) pushes (socket, &local[0x104], 0x101,
// this+0x148, &this+0x24a, 0x101). s0 = socket, s1 = output message buffer, s2 = never read,
// s3 = length-prefixed receive buffer (char*; first byte = message length L), s4 = int16 fill count (ref),
// s5 = buffer capacity (only its low word is read, movsx).
// Fills s3 with recv until a whole message (L+1 bytes) is present, then moves it to s1, shifts the rest down
// and returns L+1. Returns 0 when no data / would block, -1 on a socket error.
/** Accumulates recv data in a buffer and extracts one complete length-prefixed message. */
export function recvBufferedMessage(socket, outMessage, unused1, recvBuffer, fillCountRef, capacity) {
    let bytes;
    let fillCount = fillCountRef.get();
    let haveMsg = false;
    if (int16(fillCount) > 0) {
        const msgSize = (cbyte(recvBuffer, 0) + 1) | 0;
        if (msgSize <= int16(fillCount)) {
            haveMsg = true;
        }
    }
    if (!haveMsg) {
        const cap = int16(capacity);
        for (;;) {
            const freeSpace = cap - int16(fillCountRef.get());
            bytes = Ordinal_WSOCK32_16(socket, cadd(recvBuffer, int16(fillCountRef.get())), freeSpace, 0);
            if ((bytes | 0) === -1) {
                if (Ordinal_WSOCK32_111() === 0x2733) {
                    return 0;
                }
                return 0xffffffff | 0;
            }
            if (bytes === 0) {
                return 0;
            }
            fillCountRef.set(int16(fillCountRef.get() + bytes));
            fillCount = fillCountRef.get();
            if (int16(fillCount) <= 0) {
                continue;
            }
            const msgSize = (cbyte(recvBuffer, 0) + 1) | 0;
            if (msgSize > int16(fillCount)) {
                continue;
            }
            break;                                      // falls through to 0x433cd0
        }
    }
    bytes = (cbyte(recvBuffer, 0) + 1) | 0;
    fillCountRef.set(int16(fillCountRef.get() - bytes));
    memmove(outMessage, recvBuffer, int16(bytes));
    fillCount = fillCountRef.get();
    if (int16(fillCount) > 0) {
        memmove(recvBuffer, cadd(recvBuffer, int16(bytes)), int16(fillCount));
    }
    return bytes;
}

// Original: sub_433d30 at 0x433d30
// cdecl (plain ret): s0 = socket, s1 = length-prefixed message (char*; first byte = L). Sends L+1 bytes.
// Returns 0 when the send would block, -1 on another error, otherwise send's result.
/** Sends a length-prefixed message; returns 0 if it would block, -1 on error. */
export function sendLengthPrefixedMessage(socket, message) {
    const sent = Ordinal_WSOCK32_19(socket, message, (cbyte(message, 0) + 1) | 0, 0);
    if ((sent | 0) === -1) {
        let status = 0;
        if (Ordinal_WSOCK32_111() !== 0x2733) {
            status = (status - 1) | 0;
        }
        return status;
    }
    // eax still holds send's result from 0x433d43 (the cmp at 0x433d4b does
    // not change it), so reloading its low word leaves eax equal to the full result.
    return sent;
}

// Original: sub_433d70 at 0x433d70
// cdecl (plain ret): s0 = socket, s1 = buffer, s2 = length. send(s0, s1, s2, 0).
// Returns 0 when the send would block, -1 on another error, otherwise send's result.
/** Sends raw bytes on a socket; returns 0 if it would block, -1 on error. */
export function sendSocketBytes(socket, buffer, length) {
    const sent = Ordinal_WSOCK32_19(socket, buffer, length, 0);
    if ((sent | 0) === (0xffffffff | 0)) {
        let result = 0;
        if (Ordinal_WSOCK32_111() !== 0x2733) {
            result = (result - 1) | 0;
        }
        return result;
    }
    return sent;
}

// ===================================================================================
// Small accessors (0x436c70..0x436f76). __thiscall / fastcall with ecx = object.
// ===================================================================================

// Original: sub_436c90 at 0x436c90
// callers pass &CStartNetScreen+0x2bc @0x434627 and &obj+0x13c @0x45e2d5/0x45e310
// Returns the CList count (sub_414d80, ax) sign-extended.
/** Returns the number of unacknowledged packets in the pending-packet list. */
export function countPendingPackets(pendingList) {
    return int16(pendingList.getCount());
}

// Original: sub_436cf0 at 0x436cf0
// Same body as sub_436c90 (ecx = CList; callers pass &CStartNetScreen+0x2a8 @0x43483c/0x4354f4/0x435559 and
// &obj+0x128 @0x45e35d).
/** Returns the number of entries in the lobby player list. */
export function countLobbyPlayers(playerList) {
    return int16(playerList.getCount());
}

// Original: sub_436d10 at 0x436d10
// Returns the dword at +0xb4 (CRefItem_48e48c field_0xb4 for the list items read by sub_45f0b6 @0x43693e).
/** Returns the selected flag (+0xb4) of a server address-book entry. */
export function isServerEntrySelected(entry) {
    return entry.field_0xb4;
}

// Original: sub_436d90 at 0x436d90
// Returns this+0x59 (start of the embedded char array field_0x59; CRefItem_48e4c4 at 0x43569d, where the same
// ecx is then passed to its +8 getter sub_436db0).
/** Returns the secondary text field (+0x59) of a lobby player entry. */
export function getPlayerInfoText(player) {
    return player.field_0x59;                              // pointer to the char[] = the array itself, §12b
}

// Original: sub_436dd0 at 0x436dd0
// Returns the dword at +0x130 (CRefItem_48e4bc line count; same objects as sub_436df0 at 0x435dec/0x45e691).
/** Returns the number of word-wrapped lines in a chat text item. */
export function getWrappedLineCount(textItem) {
    return textItem.field_0x130;
}

// Original: sub_436df0 at 0x436df0
// __thiscall, ret 4: ecx = CRefItem_48e4bc (wrapped text item), s0 = line index. Returns a char* to the start
// of line s0 inside the text field_0x8 (offset table dword[] at +0x108, line count at +0x130), or the text start
// when s0 >= count.
/** Returns a pointer to the start of the given wrapped line of a chat text item. */
export function getWrappedLineText(textItem, lineIndex) {
    const lineCount = textItem.field_0x130;
    if ((lineCount | 0) > (lineIndex | 0)) {
        // +0x108 is int32[10]: indexed here as [edx+4*eax+0x108] (0x436e06) and in the ctor sub_45f5a0, whose loop
        // 0x45f5dc..0x45f5f4 zeroes the 10 dwords +0x108..+0x12c and which indexes it by the line count +0x130 (< 10,
        // 0x45f629 / 0x45f6bb) at 0x45f666 / 0x45f66b. sub_45f5a0 creates it as Int32Array(10) (CRefItem_48e4bc.js);
        // the scalar i32 in _layouts.json is a gap in the layout file only.
        const off = textItem.field_0x108[lineIndex];
        return textItem.field_0x8.subarray(off);             // this + 8 + off: interior pointer into char[0x100]
    }
    return textItem.field_0x8;
}

// Original: sub_436f20 at 0x436f20
// Returns this+0xbc: the embedded SOCKADDR_IN of CRefItem_48e48c (caller 0x436980 copies 0x10 bytes from it;
// 0x4350bf compares its +4 sin_addr). A pointer to an embedded struct is the nested object.
/** Returns the embedded SOCKADDR_IN of a server address-book entry. */
export function getServerEntrySockAddr(entry) {
    return entry.field_0xbc;
}

// Original: sub_436f40 at 0x436f40
// __thiscall, ret 4: stores s0 to the dword at +0xb4 (CRefItem_48e48c field_0xb4).
/** Sets the selected flag (+0xb4) of a server address-book entry. */
export function setServerEntrySelected(entry, selected) {
    entry.field_0xb4 = selected | 0;
    return selected;
}

// ===================================================================================
// Error log / string helpers (0x437280..0x43744e)
// ===================================================================================

// Original: sub_437280 at 0x437280
// cdecl (plain ret): s0 = text (char*), s1 = number. Appends "Line: %ld. Text: %s\n" to the file "lc.err"
// (fopen mode "a"). Push order 0x43729c..0x4372a7 is (f, fmt, s1, s0), so %ld = s1 and %s = s0.
// Returns 0 if fopen failed, otherwise fclose's result.
/** Appends a 'Line: N. Text: ...' record to the lc.err log file. */
export function appendErrorLog(text, lineNumber) {
    const file = fopen(0x488d28, 0x488d2f);
    let result = file;
    if (file) {
        // "Line: %ld. Text: %s\n"
        fprintf(file, 0x488d31, lineNumber, text);
        result = fclose(file);
    }
    return result;
}

// CRT ctype table byte `[c + 0x49f45d]` (_ctype+1, crt-library.md §3.7) for a sign-extended char c.
// Negative c reads 0x49f3dd..0x49f45c; the bytes 0x49f424..0x49f427 there are the live rand seed
// G.data_49f424 (the only mutable bytes in that range, _globals.md group 27), the rest is read-only image data.
// Same read as the CRT shims' private ctype lookup in crt.js.
function ctypeByte49f45d(c) {
    const va = (0x49f45d + c) | 0;
    if (va >= 0x49f424 && va < 0x49f428) return (G.data_49f424 >>> ((va - 0x49f424) * 8)) & 0xff;
    return ro_u8(va);
}

// Original: sub_437390 at 0x437390
// cdecl (plain ret): s0 = source char*, s1 = destination byte buffer (callers pass a stack buffer).
// Skips leading ctype-space (bit 0x8) characters, copies the following run up to the next space or ';' into s1
// (NUL-terminated) and returns a char* to the first character after the copied token, or 0 when the source is
// exhausted / the token is empty.
/** Copies the next whitespace/';'-delimited token into outToken and returns the rest of src. */
export function readNextToken(src, outToken) {
    let pos = 0;
    const len = strlen(src);
    if (len > pos) {
        if ((ctypeByte49f45d(csbyte(src, 0)) & 8) !== 0) {
            let scan = 0;
            for (;;) {
                scan = (scan + 1) | 0;
                pos = (pos + 1) | 0;
                if (pos >= len) break;
                if ((ctypeByte49f45d(csbyte(src, scan)) & 8) === 0) break;
            }
        }
    }
    if (pos === len) {
        return 0;
    }
    let tokenLen = 0;
    let doCopy = false;
    if (pos < len) {
        const ch = csbyte(src, pos);
        if ((ctypeByte49f45d(ch) & 8) === 0) {
            if ((ch & 0xff) !== 0x3b) {
                doCopy = true;
            }
        }
    }
    if (doCopy) {
        let outPos = 0;
        let srcPos = pos;
        for (;;) {
            outToken[outPos] = cbyte(src, srcPos);
            srcPos = (srcPos + 1) | 0;
            pos = (pos + 1) | 0;
            outPos = (outPos + 1) | 0;
            tokenLen = (tokenLen + 1) | 0;
            if (pos >= len) break;
            const ch = csbyte(src, srcPos);
            if ((ctypeByte49f45d(ch) & 8) !== 0) break;
            if ((ch & 0xff) === 0x3b) break;
        }
    }
    outToken[tokenLen] = 0;
    if (tokenLen === 0) {
        return 0;
    }
    return cadd(src, pos);
}

// ===================================================================================
// Global CApp wrappers (G.data_477994 = the CApp instance)
// ===================================================================================

// Original: sub_437760 at 0x437760
// stdcall (ret 4), s0. Stack sharing: s0 is pushed @0x437763 before sub_408dd0 (0 slots, caller cleanup)
// and is consumed as the stack argument of sub_40a118 (ret 4).
/** Clears a HUD command button on the game screen. */
export function clearGameHudButton(buttonIndex) {
    const screen = G.data_477994.getGameScreen();
    screen.clearHudButton(buttonIndex);
    return; // eax not set: original returns caller's stale eax (_abi.json: returns none)
}

// Original: sub_4378e6 at 0x4378e6
// stdcall (ret 0x10), no direct callers. Stack sharing: the five pushes @0x4378ea..0x4378f5
// (0x11, s3, s2, s1, s0) are left on the stack across sub_41ab62 (0 slots) and become the arguments of the COM call
// IDirectDrawSurface::BltFast (slot 0x1c) on the surface sub_41ab62 returns: BltFast(surf, s0 x, s1 y, s2 srcSurface,
// s3 srcRect, 0x11 = DDBLTFAST_SRCCOLORKEY | DDBLTFAST_WAIT). Returns BltFast's HRESULT.
/** BltFasts a color-keyed source rectangle onto the app back buffer. */
export function bltFastToBackBuffer(x, y, srcSurface, srcRect) {
    const backBuffer = G.data_477994.getBackBuffer();
    return backBuffer.bltFast(x, y, srcSurface, srcRect, 0x11);
}

// Original: sub_4383b0 at 0x4383b0
// stdcall (ret 0x14), 5 slots. Stack sharing: the five pushes @0x4383b3..0x4383bf are left across
// sub_408dd0 (0 slots) and are consumed by sub_414683 (ret 0x14).
/** Configures a HUD command button on the game screen. */
export function setGameHudButton(commandCode, buttonIndex, spriteIndex, text, hotkey) {
    const screen = G.data_477994.getGameScreen();
    screen.setHudButton(commandCode, buttonIndex, spriteIndex, text, hotkey);
    return; // eax not set: original returns caller's stale eax (_abi.json: returns none)
}

// ===================================================================================
// RIFF/WAVE file helpers (DirectX SDK wave.c style)
// ===================================================================================

// Original: sub_4399b0 at 0x4399b0
// cdecl (plain ret): s0 = HMMIO* (ref), s1 = MMCKINFO* (data chunk, out), s2 = MMCKINFO* (RIFF parent chunk).
// WaveStartDataRead: seeks to the parent's data offset + 4 and descends into the 'data' chunk.
// Returns -1 if the seek failed, otherwise mmioDescend's result.
/** Seeks into a RIFF WAVE file and descends into its 'data' chunk. */
export function waveStartDataRead(mmioRef, outDataChunk, riffChunk) {
    let result = mmioSeek(mmioRef.get(), (riffChunk.field_0xc + 4) | 0, 0);
    if ((result | 0) !== -1) {
        outDataChunk.field_0x0 = 0x61746164;
        result = mmioDescend(mmioRef.get(), outDataChunk, riffChunk, 0x10);
    }
    return result;
}
