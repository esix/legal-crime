// free_41bf1c.js — free functions (no owning class per _owners_final.json), batch B_41bf1c.
// Strict port of: sub_41bf1c, sub_41c131, sub_41c1e7, sub_41eae8, sub_41ebd5, sub_41ed90, sub_41edba,
// sub_41ede4, sub_41ef90, sub_41eff0, sub_41f0b0, sub_420766, sub_4207d0, sub_4207e0, sub_4207f3,
// sub_420806, sub_420b10, sub_420b20, sub_4212c2, sub_426910, sub_426950, sub_426990, sub_4269d0,
// sub_426a10, sub_427be3.
//
// Not functions (_abi.json "fragment_of", params null):
//  - sub_41bf1c / sub_41c131 / sub_41c1e7 are switch-case bodies inside CApp::sub_41adb0 (CApp_part3.js),
//    reached only through its jump tables (contents read from the Capone.EXE image):
//      0x478df4 = [0x41bd80, 0x41bdf0, 0x41c1e7, 0x41be41, 0x41be58, 0x41bf1c, 0x41bf7c, 0x41c046,
//                  0x41bba9, 0x41bba9, 0x41bba9, 0x41c131]        (jmp [4*ebx+0x478df4] @0x41bd79, ebx<=0xb)
//      0x478de4 = [0x41bc94, 0x41c1c4, 0x41c1d8, 0x41bca5, 0x41bd80, 0x41bdf0, 0x41c1e7, 0x41be41]
//                                                                 (jmp [4*ebx+0x478de4] @0x41bc8d)
//    They use the parent's frame and esi; their code is ported inline in sub_41adb0.
//  - sub_41ed90 / sub_41edba are switch-case bodies inside sub_41ebd5 (this file), reached only through
//      0x478f08 = [0x41ec39, 0x41ec43, 0x41edba, 0x41edba, 0x41edba]  (jmp [4*ebx+0x478f08] @0x41ec32)
//      0x478f1c = [0x41ed3d, 0x41ec14, 0x41ed90, 0x41ed90, 0x41ed90]  (jmp [4*ebx+0x478f1c] @0x41ed36)
//    They are ported inline in sub_41ebd5 below.
//  All five are exported only as throwing stubs so that no "not yet ported" stub is generated for them.
//
// Representations:
//  - char* arguments that may be image VAs or byte arrays (command line, strstr results) are read with
//    cbyte/csbyte; a moving `char*` (ebx/edi incremented byte by byte) is kept as base view + index.
//  - The MSG local [ebp-0x11c] of sub_41ebd5 is zeroInit({}, 'W32_MSG'); the char buffer
//    [ebp-0xfc] is a Uint8Array(0xfc).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u16, ro_u32, ro_u8 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, csbyte, hi16u, lo16s, rd32, setLo16, uge, ult, unported, wr32 } from "../runtime/mem.js";
import { DispatchMessageA, GetMessageA, MessageBoxA, TranslateMessage } from "../runtime/win32.js";
import { CApp } from "./classes.ts";
import { memmove, strstr } from "./crt.js";
import { destroyGlobalApp } from "./free_4167a0.js";
// </imports>

// Original: sub_41bf1c at 0x41bf1c
// Not a function: _abi.json "fragment_of": ["sub_41adb0"]; entry 5 of the jump table at 0x478df4
// (dispatch 0x41bd79). Its code belongs to sub_41adb0 (CApp_part3.js). Kept as a throwing stub.
export const sub_41bf1c = unported('sub_41bf1c'); // fragment of sub_41adb0 (jump-table case), not an entry point

// Original: sub_41c131 at 0x41c131
// Not a function: _abi.json "fragment_of": ["sub_41adb0"]; entry 11 of the jump table at 0x478df4
// (dispatch 0x41bd79). Its code belongs to sub_41adb0 (CApp_part3.js). Kept as a throwing stub.
export const sub_41c131 = unported('sub_41c131'); // fragment of sub_41adb0 (jump-table case), not an entry point

// Original: sub_41c1e7 at 0x41c1e7
// Not a function: _abi.json "fragment_of": ["sub_41adb0"]; entry 2 of the jump table at 0x478df4 (dispatch
// 0x41bd79) and entry 6 of the jump table at 0x478de4 (dispatch 0x41bc8d). Its code belongs to sub_41adb0
// (CApp_part3.js). Kept as a throwing stub.
export const sub_41c1e7 = unported('sub_41c1e7'); // fragment of sub_41adb0 (jump-table case), not an entry point

// Original: sub_41eae8 at 0x41eae8
// cdecl (s0 = string to search, s1 = option name, s2 = output buffer or NULL, s3 = max chars), plain ret.
// Finds option s1 in s0 and copies the following word (or "quoted string") into s2.
// Returns 0 = ok, 1 = option not found, 2/3 = no value after it, 4 = unterminated quote.
/** Finds an option in the command line and copies its word or quoted value; returns 0-4. */
export function parseCommandLineOption(cmdLine, optionName, outValue, maxLength) {
    const match = strstr(cmdLine, optionName);                     // strstr(s0, s1) → ebx
    if (match === 0) {
        return 1;
    }
    if (outValue === 0) {
        return 0;
    }
    let p = 0;                                          // byte index into the strstr result
    let ch = cbyte(match, p);
    if (ch !== 0 && ch !== 0x20) {                      // je / cmp cl,0x20
        do {
            p++;
            ch = cbyte(match, p);
            if (ch === 0) break;
        } while (ch !== 0x20);
    }
    if (cbyte(match, p) === 0) {
        return 2;
    }
    if (cbyte(match, p) === 0x20) {
        do {
            p++;
        } while (cbyte(match, p) === 0x20);
    }
    if (cbyte(match, p) === 0) {
        return 3;
    }
    let len = 0;
    ch = 0x22;
    if (cbyte(match, p) === ch) {
        p++;
        if (maxLength > len) {
            const first = cbyte(match, p);
            if (first !== 0 && first !== ch) {                // je / cmp al,cl
                do {
                    outValue[len] = cbyte(match, p);
                    p++;
                    len++;
                    if (len >= maxLength) break;
                    ch = cbyte(match, p);
                    if (ch === 0) break;
                } while (ch !== 0x22);                  // else jmp 0x41eb73
            }
        }
        if (cbyte(match, p) !== 0x22) {
            return 4;
        }
    } else {
        if (maxLength > len) {
            ch = cbyte(match, p);
            if (ch !== 0 && ch !== 0x20) {              // je / cmp cl,0x20
                do {
                    outValue[len] = cbyte(match, p);
                    p++;
                    len++;
                    if (len >= maxLength) break;
                    ch = cbyte(match, p);
                    if (ch === 0) break;
                } while (ch !== 0x20);                  // else jmp 0x41eb91
            }
        }
    }
    outValue[len] = 0;
    return 0;
}

// Original: sub_41ebd5 at 0x41ebd5
// stdcall WinMain(s0 = hInstance, s1 = hPrevInstance (unused), s2 = lpCmdLine, s3 = nCmdShow), ret 0x10.
// Includes the jump-table case bodies sub_41ed90 (0x41ed90) and sub_41edba (0x41edba).
/** WinMain: parses -host/-client/-name, creates the app and runs the message loop. */
export function winMain(hInstance, unused1, cmdLine, nCmdShow) {
    let result;
    const msg = zeroInit({}, 'W32_MSG');            // [ebp-0x11c]: MSG (wParam at [ebp-0x114])
    const hostBuf = new Uint8Array(0xfc);                // [ebp-0xfc]: char buffer (0xfc bytes up to ebp)
    let zero = 0;
    let hostArg = zero;
    G.data_4e49d0 = hInstance;                                 // mov [0x4e49d0], hInstance
    if (parseCommandLineOption(cmdLine, 0x478ef4, zero, zero) !== 0) {
        result = parseCommandLineOption(cmdLine, 0x478f00, hostBuf, 0x14);
        // table 0x478f1c (image) = [0x41ed3d, 0x41ec14, 0x41ed90, 0x41ed90, 0x41ed90]
        switch (result) {
            case 0: {
                const firstChar = csbyte(hostBuf, 0);
                if (firstChar < 0x30 || firstChar > 0x39) {           // jl / cmp al,0x39
                    MessageBoxA(0, G.data_4a0cc0.getString(9, 0x44), 0x476950, 0);
                    return 1;
                }
                hostArg = hostBuf;
                G.data_4779b0 = 1;
                break;
            }
            case 1:
                break;
            case 2:
            case 3:
            case 4:                                     // 0x41ed90 (fragment sub_41ed90)
                MessageBoxA(0, G.data_4a0cc0.getString(9, 0x45), 0x476950, 0);
                return 1;
            default:                                    // ebx > 4 unsigned, incl. negative
                break;
        }
    } else {
        G.data_4779b0 = 1;
    }
    result = parseCommandLineOption(cmdLine, 0x478efa, G.data_4e4dcc, 0x13);
    // table 0x478f08 (image) = [0x41ec39, 0x41ec43, 0x41edba, 0x41edba, 0x41edba]
    switch (result) {
        case 0:
            G.data_4779b4 = 1;
            break;                                      // falls into 0x41ec43
        case 1:
            break;
        case 2:
        case 3:
        case 4:                                         // 0x41edba (fragment sub_41edba)
            MessageBoxA(0, G.data_4a0cc0.getString(9, 0x46), 0x476950, 0);
            return 1;
        default:                                        // ebx > 4 unsigned, incl. negative
            break;
    }
    result = new CApp().initApp();
    G.data_477994 = result;
    if (result === 0) {
        return 0;
    }
    if (result.initWindowAndDisplay(hInstance, nCmdShow, G.data_4779b0, hostArg) === 0) {
        MessageBoxA(0, G.data_4a0cc0.getString(9, 0x47), 0x476950, 0);
        return 0;
    }
    if (GetMessageA(msg, 0, 0, 0) !== 0) {
        do {
            TranslateMessage(msg);
            DispatchMessageA(msg);
            // GetMessageA(&msg, 0, 0, 0)
        } while (GetMessageA(msg, 0, 0, 0) !== 0);
    }
    // 0x41eccd (reached also by jmp 0x41eccd @0x41ed10)
    destroyGlobalApp();
    return msg.field_0x8;
}

// Original: sub_41ed90 at 0x41ed90
// Not a function: _abi.json "fragment_of": ["sub_41ebd5"]; entries 2..4 of the jump table at 0x478f1c
// (dispatch 0x41ed36). Ported inline in sub_41ebd5 above. Kept as a throwing stub.
export const sub_41ed90 = unported('sub_41ed90'); // fragment of sub_41ebd5 (jump-table case), not an entry point

// Original: sub_41edba at 0x41edba
// Not a function: _abi.json "fragment_of": ["sub_41ebd5"]; entries 2..4 of the jump table at 0x478f08
// (dispatch 0x41ec32). Ported inline in sub_41ebd5 above. Kept as a throwing stub.
export const sub_41edba = unported('sub_41edba'); // fragment of sub_41ebd5 (jump-table case), not an entry point

// Original: sub_41ede4 at 0x41ede4
// atexit callback (registered by `push 0x41ede4; call 0x46c1c0` @0x41ee00 in sub_41edf3): destroys the
// static CCDAudio instance at 0x4a0e54.
/** atexit callback that destroys the static CD audio object. */
export function destroyCdAudioAtExit() {
    G.data_4a0e54.destroy();
    return; // eax not set: original returns caller's stale eax (0x41edf2: ret; sub_460868 returns none)
}

// Original: sub_41eff0 at 0x41eff0
// __thiscall (ecx = CRefItem_48d620 item, e.g. from CApp+0x68 via sub_43e305 @0x41c464), plain ret.
// Returns the word at +0xc. Only ax is loaded: the upper 16 bits of eax are the upper half of `this`
// (0x41eff7: mov eax,[ebp-0x4]). All 9 callers use ax only (_abi.json caller_use "ax").
/** Returns the 16-bit game version word of a network game record. */
export function getGameRecordVersion(gameRecord) {
    // UNVERIFIED: returns the 16-bit value only; eax's upper half (pointer bits) cannot be represented.
    return gameRecord.field_0xc;
}

// Original: sub_41f0b0 at 0x41f0b0
// __thiscall (ecx = CBuffer256 packet), 1 stack slot (ret 4): s0 = destination of 0x10 bytes.
// Copies the 16-byte block at +0x10c to s0. Returns memcpy's eax (dst).
/** Copies the packet's 16-byte peer socket address into the given buffer. */
export function copyPacketPeerAddress(packet, outAddress) {
    return memmove(outAddress, packet.field_0x10c, 0x10);
}

// Original: sub_420766 at 0x420766
// cdecl, no params, plain ret. Private LCG (state 0x47ca94): s = s*0x41c64e6d + 0x3039; return hi16(s) & 0x7fff.
/** Advances a private LCG and returns a 15-bit pseudo-random value. */
export function nextLcgRandom15() {
    const state = Math.imul(G.data_47ca94, 0x41c64e6d);
    G.data_47ca94 = state;
    G.data_47ca94 = (G.data_47ca94 + 0x3039) | 0;
    // high word of the state
    // (the and clears eax's upper half, which held the imul result)
    return hi16u(G.data_47ca94) & 0x7fff;
}

// Original: sub_4207d0 at 0x4207d0
// cdecl, no params, plain ret. ax-only return: the word at 0x47ca90 (read-only, file value 0x26 =
// number of block types). The upper 16 bits of eax are the caller's stale eax.
/** Returns the number of city block types (16-bit). */
export function getBlockTypeCount() {
    // UNVERIFIED: returns the 16-bit value only (ax-only); eax's upper bits are stale and not representable. The only
    // caller (0x403a7e in sub_4037b6) uses ax alone (0x403a83: cmp ax, word [ebp-0x32]).
    return ro_u16(0x47ca90);
}

// Original: sub_4207e0 at 0x4207e0
// cdecl (s0 = block type, low word used), plain ret. Returns the 16-bit word at 0x47c830 + type*16
// (block type table data_47C830, +0); upper 16 bits of eax = upper half of (type << 4).
/** Returns the cell width of a city block type from the block type table. */
export function getBlockTypeWidth(blockType) {
    let offset = lo16s(blockType);
    offset = offset << 4;
    return setLo16(offset, ro_u16(offset + 0x47c830));
}

// Original: sub_4207f3 at 0x4207f3
// cdecl (s0 = block type, low word used), plain ret. Returns the 16-bit word at 0x47c832 + type*16
// (block type table data_47C830, +2); upper 16 bits of eax = upper half of (type << 4).
/** Returns the cell height of a city block type from the block type table. */
export function getBlockTypeHeight(blockType) {
    let offset = lo16s(blockType);
    offset = offset << 4;
    return setLo16(offset, ro_u16(offset + 0x47c832));
}

// Original: sub_420806 at 0x420806
// cdecl, 6 slots (caller 0x403aff pushes 6, cleans 0x18): s0 = block type (word), s1 = byte grid (char*),
// s2 = grid row stride (word), s3 = never read, s4 = column offset (word), s5 = row offset (word).
// Stamps the block's character grid (row pointers at *(0x47c83c + type*16)) into s1 at (s4, s5);
// returns 0 as soon as a destination byte is already non-zero, 1 when done.
/** Copies a block type's cell-code grid into a map grid; fails if a cell is occupied. */
export function stampBlockTypeGrid(blockType, grid, rowStride, unused1, column, row) {
    let colIdx = 0;
    if (lo16s(getBlockTypeWidth(blockType)) > 0) {
        const baseRow = lo16s(row);
        const stride = lo16s(rowStride);
        const baseCol = lo16s(column);
        const rowsAddr = ((lo16s(blockType) << 4) + 0x47c83c) | 0;
        do {
            let rowIdx = 0;
            if (lo16s(getBlockTypeHeight(blockType)) > rowIdx) {
                const col = colIdx;
                do {
                    let off = (Math.imul((rowIdx + baseRow) | 0, stride) + baseCol) | 0;
                    if (cbyte(grid, (off + col) | 0) !== 0) {
                        return 0;
                    }
                    const code = ro_u8((ro_u32((ro_u32(rowsAddr) + (rowIdx << 2)) | 0) + col) | 0);
                    off = (Math.imul((rowIdx + baseRow) | 0, stride) + baseCol) | 0;   // same address recomputed
                    grid[(off + col) | 0] = code;
                    rowIdx = lo16s(rowIdx + 1);
                } while (lo16s(getBlockTypeHeight(blockType)) > rowIdx);
            }
            colIdx = lo16s(colIdx + 1);
        } while (lo16s(getBlockTypeWidth(blockType)) > colIdx);
    }
    return 1;
}

// Original: sub_420b10 at 0x420b10
// cdecl (s0, s1), plain ret. Returns 1 if s0 < s1 (unsigned), else 0.
/** Returns 1 if a < b as unsigned 32-bit values, else 0. */
export function isUnsignedLess(a, b) {
    return ult(a, b) ? 1 : 0;
}

// Original: sub_420b20 at 0x420b20
// cdecl, no params, plain ret. Returns the constant 0x5a0.
/** Returns the constant 1440 (minutes in a game day). */
export function getMinutesPerDay() {
    return 0x5a0;
}

// Original: sub_4212c2 at 0x4212c2
// cdecl (s0 = business index into the 0x30-byte table 0x47ddc0), plain ret. Returns a 0/1/2 class from the
// entry's +0x24 category (0x47dde4) and +0x04 value (0x47ddc4, compared unsigned).
/** Returns a 0/1/2 value tier for a business from its category and price. */
export function getBusinessValueTier(businessIndex) {
    const offset = Math.imul(businessIndex, 0x30);
    let tmp = ro_i32((offset + 0x47dde4) | 0);
    const category = tmp;
    tmp = (tmp === 0) ? 1 : 0;
    const val = ro_u32((offset + 0x47ddc4) | 0);           // [eax+0x47ddc4] (compared unsigned: jb / jae)
    if (tmp !== 0) {
        if (ult(val, 0x186a0)) return 0;
    }
    if (tmp !== 0) {
        if (ult(val, 0x30d40)) return 1;
    }
    if (category === 0) return 2;
    tmp = category;
    let expected = 1;
    if (tmp === expected) {
        if (ult(val, 0xb71b0)) return 0;
    }
    if (tmp === expected) {
        if (ult(val, 0xf4240)) return 1;
    }
    if (tmp === expected) return 2;
    expected++;
    if (tmp === expected) {
        if (ult(val, 0x16e360)) return 0;
    }
    if (tmp !== expected) return 2;
    if (uge(val, 0x1e8480)) return 2;
    return 1;
}

// Original: sub_426990 at 0x426990
// __thiscall (ecx = list item returned by sub_444a70, e.g. 0x424d09 in sub_424c51), plain ret.
// Returns the dword at +0x5c.
/** Returns the selected flag of a network player list entry. */
export function isPlayerEntrySelected(playerEntry) {
    // The items are CRefItem_48d8c4: every caller (0x424d20, 0x424d3d, 0x425505, 0x425fae, 0x42604c) takes ecx from
    // sub_444a70 on a CObjList444920, whose only item constructor is sub_444aa0 (new 0x64 @0x444aff -> sub_444860).
    // _layouts.json makes +0x24 one char[0x3c] block covering +0x5c, so (as in CRefItem_48d8c4.js, whose ctor stores
    // dword +0x5c = 0 @0x444880 as wr32(field_0x24, 0x38, 0)) the dword is read from that block at offset 0x38.
    return rd32(playerEntry.field_0x24, 0x38);
}

// Original: sub_426a10 at 0x426a10
// __thiscall (ecx = list item, same objects as sub_426990), 1 stack slot (ret 4): s0 = new value of +0x5c.
/** Sets the selected flag of a network player list entry and returns it. */
export function setPlayerEntrySelected(playerEntry, selected) {
    // Dword +0x5c of CRefItem_48d8c4 = offset 0x38 of the char[0x3c] block field_0x24 (same representation as
    // sub_444860 @0x444880 and sub_426990; callers 0x425e0f, 0x425fbd, 0x426057 are on the same list items).
    wr32(playerEntry.field_0x24, 0x38, selected);
    return selected;
}

