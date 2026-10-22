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
// Representations (_conventions.md §12):
//  - char* arguments that may be image VAs or byte arrays (command line, strstr results) are read with
//    cbyte/csbyte; a moving `char*` (ebx/edi incremented byte by byte) is kept as base view + index.
//  - The MSG local [ebp-0x11c] of sub_41ebd5 is zeroInit({}, 'W32_MSG') (§12d); the char buffer
//    [ebp-0xfc] is a Uint8Array(0xfc) (§12b).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32, ro_u16, ro_u32, ro_u8 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, csbyte, hi16u, lo16s, rd32, setLo16, uge, ult, unported, wr32 } from "../runtime/mem.js";
import { DispatchMessageA, GetMessageA, MessageBoxA, TranslateMessage } from "../runtime/win32.js";
import { sub_419337 } from "./CApp_part1.js";
import { sub_419f10 } from "./CApp_part2.js";
import { sub_467000 } from "./CStringTable.js";
import { sub_43ab00, sub_43bfb0, sub_460868 } from "./classes.ts";
import { sub_469380, sub_46a378, sub_46c208 } from "./crt.js";
import { sub_419251 } from "./free_4167a0.js";
// </imports>

// Port of sub_41bf1c — PseudoC-result/sub_41bf1c.c; ghidra (absent, inside fcn.0041adb0.c); disasm 0x41bf1c
// Not a function: _abi.json "fragment_of": ["sub_41adb0"]; entry 5 of the jump table at 0x478df4
// (dispatch 0x41bd79). Its code belongs to sub_41adb0 (CApp_part3.js). Kept as a throwing stub.
export const sub_41bf1c = unported('sub_41bf1c'); // fragment of sub_41adb0 (jump-table case), not an entry point


// Port of sub_41c131 — PseudoC-result/sub_41c131.c; ghidra (absent, inside fcn.0041adb0.c); disasm 0x41c131
// Not a function: _abi.json "fragment_of": ["sub_41adb0"]; entry 11 of the jump table at 0x478df4
// (dispatch 0x41bd79). Its code belongs to sub_41adb0 (CApp_part3.js). Kept as a throwing stub.
export const sub_41c131 = unported('sub_41c131'); // fragment of sub_41adb0 (jump-table case), not an entry point


// Port of sub_41c1e7 — PseudoC-result/sub_41c1e7.c; ghidra (absent, inside fcn.0041adb0.c); disasm 0x41c1e7
// Not a function: _abi.json "fragment_of": ["sub_41adb0"]; entry 2 of the jump table at 0x478df4 (dispatch
// 0x41bd79) and entry 6 of the jump table at 0x478de4 (dispatch 0x41bc8d). Its code belongs to sub_41adb0
// (CApp_part3.js). Kept as a throwing stub.
export const sub_41c1e7 = unported('sub_41c1e7'); // fragment of sub_41adb0 (jump-table case), not an entry point


// Port of sub_41eae8 — PseudoC-result/sub_41eae8.c; ghidra fcn.0041eae8.c; disasm 0x41eae8
// cdecl (s0 = string to search, s1 = option name, s2 = output buffer or NULL, s3 = max chars), plain ret.
// Finds option s1 in s0 and copies the following word (or "quoted string") into s2.
// Returns 0 = ok, 1 = option not found, 2/3 = no value after it, 4 = unterminated quote.
export function sub_41eae8(s0, s1, s2, s3) {
    const esi = s3;                                     // 0x41eaee: mov esi, [ebp+0x14]
    const ebx = sub_46c208(s0, s1);                     // 0x41eaf1..0x41eaff: strstr(s0, s1) → ebx
    if (ebx === 0) {                                    // 0x41eb01: test ebx,ebx; jne 0x41eb0f
        return 1;                                       // 0x41eb05: mov eax, 1
    }
    if (s2 === 0) {                                     // 0x41eb0f: cmp dword [ebp+0x10], 0; jne 0x41eb1c
        return 0;                                       // 0x41eb15: xor eax, eax
    }
    let p = 0;                                          // ebx = ebx + p (byte index into the strstr result)
    let cl = cbyte(ebx, p);                             // 0x41eb1c: mov cl, [ebx]
    if (cl !== 0 && cl !== 0x20) {                      // 0x41eb1e..0x41eb25: test cl,cl; je / cmp cl,0x20; je
        do {
            p++;                                        // 0x41eb27: inc ebx
            cl = cbyte(ebx, p);                         // 0x41eb28: mov cl, [ebx]
            if (cl === 0) break;                        // 0x41eb2a: test cl,cl; je 0x41eb33
        } while (cl !== 0x20);                          // 0x41eb2e: cmp cl,0x20; jne 0x41eb27
    }
    if (cbyte(ebx, p) === 0) {                          // 0x41eb33: cmp byte [ebx], 0; jne 0x41eb42
        return 2;                                       // 0x41eb38: mov eax, 2
    }
    if (cbyte(ebx, p) === 0x20) {                       // 0x41eb42: cmp byte [ebx], 0x20; jne 0x41eb4d
        do {
            p++;                                        // 0x41eb47: inc ebx
        } while (cbyte(ebx, p) === 0x20);               // 0x41eb48: cmp byte [ebx], 0x20; je 0x41eb47
    }
    if (cbyte(ebx, p) === 0) {                          // 0x41eb4d: cmp byte [ebx], 0; jne 0x41eb5c
        return 3;                                       // 0x41eb52: mov eax, 3
    }
    let edx = 0;                                        // 0x41eb5c: xor edx, edx
    cl = 0x22;                                          // 0x41eb5e: mov cl, 0x22 ('"')
    if (cbyte(ebx, p) === cl) {                         // 0x41eb60: cmp [ebx], cl; jne 0x41eb82
        p++;                                            // 0x41eb64: inc ebx
        if (esi > edx) {                                // 0x41eb65: cmp esi, edx; jle 0x41eb73 (signed)
            const al = cbyte(ebx, p);                   // 0x41eb69: mov al, [ebx]
            if (al !== 0 && al !== cl) {                // 0x41eb6b..0x41eb71: test al,al; je / cmp al,cl; jne 0x41eb9f
                // 0x41eb9f: mov edi, [ebp+0x10] — edi == s2 + edx throughout the loop
                do {
                    s2[edx] = cbyte(ebx, p);            // 0x41eba2..0x41eba4: mov cl, [ebx]; mov [edi], cl
                    p++;                                // 0x41eba6: inc ebx
                    edx++;                              // 0x41eba7..0x41eba8: inc edi; inc edx
                    if (edx >= esi) break;              // 0x41eba9: cmp edx, esi; jge 0x41eb73 (signed)
                    cl = cbyte(ebx, p);                 // 0x41ebad: mov cl, [ebx]
                    if (cl === 0) break;                // 0x41ebaf: test cl,cl; je 0x41eb73
                } while (cl !== 0x22);                  // 0x41ebb3: cmp cl, 0x22; jne 0x41eba2 (else jmp 0x41eb73)
            }
        }
        // 0x41eb73:
        if (cbyte(ebx, p) !== 0x22) {                   // 0x41eb73: cmp byte [ebx], 0x22; je 0x41eb91
            return 4;                                   // 0x41eb78: mov eax, 4
        }
    } else {
        // 0x41eb82:
        if (esi > edx) {                                // 0x41eb82: cmp esi, edx; jle 0x41eb91 (signed)
            cl = cbyte(ebx, p);                         // 0x41eb86: mov cl, [ebx]
            if (cl !== 0 && cl !== 0x20) {              // 0x41eb88..0x41eb8f: test cl,cl; je / cmp cl,0x20; jne 0x41ebba
                // 0x41ebba: mov edi, [ebp+0x10] — edi == s2 + edx throughout the loop
                do {
                    s2[edx] = cbyte(ebx, p);            // 0x41ebbd..0x41ebbf: mov cl, [ebx]; mov [edi], cl
                    p++;                                // 0x41ebc1: inc ebx
                    edx++;                              // 0x41ebc2..0x41ebc3: inc edi; inc edx
                    if (edx >= esi) break;              // 0x41ebc4: cmp edx, esi; jge 0x41eb91 (signed)
                    cl = cbyte(ebx, p);                 // 0x41ebc8: mov cl, [ebx]
                    if (cl === 0) break;                // 0x41ebca: test cl,cl; je 0x41eb91
                } while (cl !== 0x20);                  // 0x41ebce: cmp cl, 0x20; jne 0x41ebbd (else jmp 0x41eb91)
            }
        }
    }
    // 0x41eb91:
    s2[edx] = 0;                                        // 0x41eb91..0x41eb94: mov eax,[ebp+0x10]; mov byte [eax+edx], 0
    return 0;                                           // 0x41eb98: xor eax, eax
}


// Port of sub_41ebd5 — PseudoC-result/sub_41ebd5.c; ghidra fcn.0041ebd5.c; disasm 0x41ebd5
// stdcall WinMain(s0 = hInstance, s1 = hPrevInstance (unused), s2 = lpCmdLine, s3 = nCmdShow), ret 0x10.
// Includes the jump-table case bodies sub_41ed90 (0x41ed90) and sub_41edba (0x41edba).
export function sub_41ebd5(s0, s1, s2, s3) {
    let ebx;
    const var_11c = zeroInit({}, 'W32_MSG');            // [ebp-0x11c]: MSG (wParam at [ebp-0x114])
    const var_fc = new Uint8Array(0xfc);                // [ebp-0xfc]: char buffer (0xfc bytes up to ebp) (§12b)
    let eax = 0;                                        // 0x41ebdf: xor eax, eax
    let var_100 = eax;                                  // 0x41ebe1: mov [ebp-0x100], eax
    G.data_4e49d0 = s0;                                 // 0x41ebe7..0x41ebea: mov [0x4e49d0], hInstance
    // 0x41ebf0..0x41ebfa: push 0; push 0; push 0x478ef4 "-host"; push [ebp+0x10]; call 0x41eae8
    if (sub_41eae8(s2, 0x478ef4, eax, eax) !== 0) {     // 0x41ec02: test eax,eax; jne 0x41ed12
        // 0x41ed12..0x41ed23: push 0x14; lea eax,[ebp-0xfc]; push eax; push 0x478f00 "-client"; push [ebp+0x10]
        ebx = sub_41eae8(s2, 0x478f00, var_fc, 0x14);
        // 0x41ed2d: cmp ebx, 4; ja 0x41ec14 (unsigned) ; 0x41ed36: jmp [4*ebx+0x478f1c]
        // table 0x478f1c (image) = [0x41ed3d, 0x41ec14, 0x41ed90, 0x41ed90, 0x41ed90]
        switch (ebx) {
            case 0: {                                   // 0x41ed3d
                const al = csbyte(var_fc, 0);           // 0x41ed3d: mov al, [ebp-0xfc]
                if (al < 0x30 || al > 0x39) {           // 0x41ed43..0x41ed49: cmp al,0x30; jl / cmp al,0x39; jg 0x41ed66 (signed)
                    // 0x41ed66..0x41ed7e: push 0; push 0x476950; push 0x44; push 9; mov ecx,0x4a0cc0; call 0x467000;
                    // push eax; push 0; call [0x401fcc] MessageBoxA
                    MessageBoxA(0, sub_467000(G.data_4a0cc0, 9, 0x44), 0x476950, 0);
                    return 1;                           // 0x41ed84: mov eax, 1; ret 0x10
                }
                var_100 = var_fc;                       // 0x41ed4b..0x41ed51: lea eax,[ebp-0xfc]; mov [ebp-0x100], eax
                G.data_4779b0 = 1;                      // 0x41ed57: mov dword [0x4779b0], 1
                break;                                  // 0x41ed61: jmp 0x41ec14
            }
            case 1:                                     // 0x41ec14
                break;
            case 2:
            case 3:
            case 4:                                     // 0x41ed90 (fragment sub_41ed90)
                // 0x41ed90..0x41eda8: push 0; push 0x476950; push 0x45; push 9; mov ecx,0x4a0cc0; call 0x467000;
                // push eax; push 0; call [0x401fcc] MessageBoxA
                MessageBoxA(0, sub_467000(G.data_4a0cc0, 9, 0x45), 0x476950, 0);
                return 1;                               // 0x41edae: mov eax, 1; ret 0x10
            default:                                    // ja 0x41ec14 (ebx > 4 unsigned, incl. negative)
                break;
        }
    } else {
        G.data_4779b0 = 1;                              // 0x41ec0a: mov dword [0x4779b0], 1
    }
    // 0x41ec14..0x41ec23: push 0x13; push 0x4e4dcc; push 0x478efa "-name"; push [ebp+0x10]; call 0x41eae8
    ebx = sub_41eae8(s2, 0x478efa, G.data_4e4dcc, 0x13);
    // 0x41ec2d: cmp ebx, 4; ja 0x41ec43 (unsigned) ; 0x41ec32: jmp [4*ebx+0x478f08]
    // table 0x478f08 (image) = [0x41ec39, 0x41ec43, 0x41edba, 0x41edba, 0x41edba]
    switch (ebx) {
        case 0:                                         // 0x41ec39
            G.data_4779b4 = 1;                          // 0x41ec39: mov dword [0x4779b4], 1
            break;                                      // falls into 0x41ec43
        case 1:                                         // 0x41ec43
            break;
        case 2:
        case 3:
        case 4:                                         // 0x41edba (fragment sub_41edba)
            // 0x41edba..0x41edd2: push 0; push 0x476950; push 0x46; push 9; mov ecx,0x4a0cc0; call 0x467000;
            // push eax; push 0; call [0x401fcc] MessageBoxA
            MessageBoxA(0, sub_467000(G.data_4a0cc0, 9, 0x46), 0x476950, 0);
            return 1;                                   // 0x41edd8: mov eax, 1; ret 0x10
        default:                                        // ja 0x41ec43 (ebx > 4 unsigned, incl. negative)
            break;
    }
    // 0x41ec43..0x41ec50: push 0x10844; call operator new; add esp,4; mov ebx, eax
    ebx = sub_46a378(0x10844);
    if (ebx !== 0) {                                    // 0x41ec52: test ebx,ebx; je 0x41ec5f
        zeroInit(ebx, 'CApp');                          // decision X2: new memory is zero-filled
        ebx = sub_419337(ebx);                          // 0x41ec56..0x41ec5d: mov ecx, ebx; call 0x419337; mov ebx, eax
    }
    G.data_477994 = ebx;                                // 0x41ec61: mov [0x477994], ebx
    if (ebx === 0) {                                    // 0x41ec5f: test ebx,ebx; 0x41ec67: jne 0x41ec72
        return 0;                                       // 0x41ec69: xor eax, eax; ret 0x10
    }
    // 0x41ec72..0x41ec86: push [ebp-0x100]; push [0x4779b0]; push [ebp+0x14]; push [ebp+0x8]; mov ecx,ebx; call 0x419f10
    if (sub_419f10(ebx, s0, s3, G.data_4779b0, var_100) === 0) {   // 0x41ec8b: test eax,eax; jne 0x41ecb6
        // 0x41ec8f..0x41eca7: push 0; push 0x476950; push 0x47; push 9; mov ecx,0x4a0cc0; call 0x467000;
        // push eax; push 0; call [0x401fcc] MessageBoxA
        MessageBoxA(0, sub_467000(G.data_4a0cc0, 9, 0x47), 0x476950, 0);
        return 0;                                       // 0x41ecad: xor eax, eax; ret 0x10
    }
    // 0x41ecb6..0x41ecc3: push 0; push 0; push 0; lea eax,[ebp-0x11c]; push eax; call [0x401fc8] GetMessageA
    if (GetMessageA(var_11c, 0, 0, 0) !== 0) {          // 0x41ecc9: test eax,eax; jne 0x41ecdf
        do {
            TranslateMessage(var_11c);                  // 0x41ecdf..0x41ece6: lea eax,[ebp-0x11c]; push eax; call [0x401fc0]
            DispatchMessageA(var_11c);                  // 0x41ecec..0x41ecf3: lea eax,[ebp-0x11c]; push eax; call [0x401fc4]
            // 0x41ecf9..0x41ed06: GetMessageA(&msg, 0, 0, 0); 0x41ed0c: test eax,eax; jne 0x41ecdf
        } while (GetMessageA(var_11c, 0, 0, 0) !== 0);
    }
    // 0x41eccd (reached also by jmp 0x41eccd @0x41ed10)
    sub_419251();                                       // 0x41eccd: call 0x419251
    return var_11c.field_0x8;                           // 0x41ecd2: mov eax, [ebp-0x114] (MSG.wParam); ret 0x10
}


// Port of sub_41ed90 — PseudoC-result/sub_41ed90.c; ghidra (absent, inside fcn.0041ebd5.c); disasm 0x41ed90
// Not a function: _abi.json "fragment_of": ["sub_41ebd5"]; entries 2..4 of the jump table at 0x478f1c
// (dispatch 0x41ed36). Ported inline in sub_41ebd5 above. Kept as a throwing stub.
export const sub_41ed90 = unported('sub_41ed90'); // fragment of sub_41ebd5 (jump-table case), not an entry point


// Port of sub_41edba — PseudoC-result/sub_41edba.c; ghidra (absent, inside fcn.0041ebd5.c); disasm 0x41edba
// Not a function: _abi.json "fragment_of": ["sub_41ebd5"]; entries 2..4 of the jump table at 0x478f08
// (dispatch 0x41ec32). Ported inline in sub_41ebd5 above. Kept as a throwing stub.
export const sub_41edba = unported('sub_41edba'); // fragment of sub_41ebd5 (jump-table case), not an entry point


// Port of sub_41ede4 — PseudoC-result/sub_41ede4.c; ghidra fcn.0041ede4.c; disasm 0x41ede4
// atexit callback (registered by `push 0x41ede4; call 0x46c1c0` @0x41ee00 in sub_41edf3): destroys the
// static CCDAudio instance at 0x4a0e54.
export function sub_41ede4() {
    sub_460868(G.data_4a0e54);                          // 0x41ede7..0x41edec: mov ecx, 0x4a0e54; call 0x460868
    return; // eax not set: original returns caller's stale eax (0x41edf2: ret; sub_460868 returns none)
}


// Port of sub_41ef90 — PseudoC-result/sub_41ef90.c; ghidra fcn.0041ef90.c; disasm 0x41ef90
// __thiscall (ecx = the focused CTextWidgetBase* from CApp+0xd874, callers 0x41b1b3 / 0x41b247), plain ret.
// Returns the unaligned dword at +0x7 (CTextWidgetBase widget kind tag).
export function sub_41ef90(ecx) {
    const var_4 = ecx;                                  // 0x41ef94: mov [ebp-0x4], ecx
    return var_4.field_0x7;                             // 0x41ef97..0x41ef9a: mov eax,[ebp-0x4]; mov eax,[eax+0x7]
}


// Port of sub_41eff0 — PseudoC-result/sub_41eff0.c; ghidra fcn.0041eff0.c; disasm 0x41eff0
// __thiscall (ecx = CRefItem_48d620 item, e.g. from CApp+0x68 via sub_43e305 @0x41c464), plain ret.
// Returns the word at +0xc. Only ax is loaded: the upper 16 bits of eax are the upper half of `this`
// (0x41eff7: mov eax,[ebp-0x4]). All 9 callers use ax only (_abi.json caller_use "ax").
export function sub_41eff0(ecx) {
    const var_4 = ecx;                                  // 0x41eff4: mov [ebp-0x4], ecx
    // UNVERIFIED: returns the 16-bit value only; eax's upper half (pointer bits) cannot be represented.
    return var_4.field_0xc;                             // 0x41effa: mov ax, word [eax+0xc]
}


// Port of sub_41f0b0 — PseudoC-result/sub_41f0b0.c; ghidra fcn.0041f0b0.c; disasm 0x41f0b0
// __thiscall (ecx = CBuffer256 packet), 1 stack slot (ret 4): s0 = destination of 0x10 bytes.
// Copies the 16-byte block at +0x10c to s0. Returns memcpy's eax (dst).
export function sub_41f0b0(ecx, s0) {
    const var_4 = ecx;                                  // 0x41f0b4: mov [ebp-0x4], ecx
    // 0x41f0b7..0x41f0c5: push 0x10; push &this[0x10c]; push [ebp+0x8]; call 0x469380; add esp, 0xc
    return sub_469380(s0, var_4.field_0x10c, 0x10);
}


// Port of sub_420766 — PseudoC-result/sub_420766.c; ghidra fcn.00420766.c; disasm 0x420766
// cdecl, no params, plain ret. Private LCG (state 0x47ca94): s = s*0x41c64e6d + 0x3039; return hi16(s) & 0x7fff.
export function sub_420766() {
    // 0x420769..0x420773: imul eax, [0x47ca94], 0x41c64e6d; mov [0x47ca94], eax
    const eax = Math.imul(G.data_47ca94, 0x41c64e6d);
    G.data_47ca94 = eax;
    G.data_47ca94 = (G.data_47ca94 + 0x3039) | 0;       // 0x420778: add dword [0x47ca94], 0x3039
    // 0x420782: mov ax, word [0x47ca96] (high word of the state); 0x420788: and eax, 0x7fff
    // (the and clears eax's upper half, which held the imul result)
    return hi16u(G.data_47ca94) & 0x7fff;
}


// Port of sub_4207d0 — PseudoC-result/sub_4207d0.c; ghidra fcn.004207d0.c; disasm 0x4207d0
// cdecl, no params, plain ret. ax-only return: the word at 0x47ca90 (read-only, file value 0x26 =
// number of block types). The upper 16 bits of eax are the caller's stale eax.
export function sub_4207d0() {
    // UNVERIFIED: returns the 16-bit value only (ax-only); eax's upper bits are stale and not representable. The only
    // caller (0x403a7e in sub_4037b6) uses ax alone (0x403a83: cmp ax, word [ebp-0x32]).
    return ro_u16(0x47ca90);                            // 0x4207d3: mov ax, word [0x47ca90]
}


// Port of sub_4207e0 — PseudoC-result/sub_4207e0.c; ghidra fcn.004207e0.c; disasm 0x4207e0
// cdecl (s0 = block type, low word used), plain ret. Returns the 16-bit word at 0x47c830 + type*16
// (block type table data_47C830, +0); upper 16 bits of eax = upper half of (type << 4).
export function sub_4207e0(s0) {
    let eax = lo16s(s0);                                // 0x4207e3: movsx eax, word [ebp+0x8]
    eax = eax << 4;                                     // 0x4207e7: shl eax, 4
    return setLo16(eax, ro_u16(eax + 0x47c830));        // 0x4207ea: mov ax, word [eax+0x47c830]
}


// Port of sub_4207f3 — PseudoC-result/sub_4207f3.c; ghidra fcn.004207f3.c; disasm 0x4207f3
// cdecl (s0 = block type, low word used), plain ret. Returns the 16-bit word at 0x47c832 + type*16
// (block type table data_47C830, +2); upper 16 bits of eax = upper half of (type << 4).
export function sub_4207f3(s0) {
    let eax = lo16s(s0);                                // 0x4207f6: movsx eax, word [ebp+0x8]
    eax = eax << 4;                                     // 0x4207fa: shl eax, 4
    return setLo16(eax, ro_u16(eax + 0x47c832));        // 0x4207fd: mov ax, word [eax+0x47c832]
}


// Port of sub_420806 — PseudoC-result/sub_420806.c; ghidra fcn.00420806.c; disasm 0x420806
// cdecl, 6 slots (caller 0x403aff pushes 6, cleans 0x18): s0 = block type (word), s1 = byte grid (char*),
// s2 = grid row stride (word), s3 = never read, s4 = column offset (word), s5 = row offset (word).
// Stamps the block's character grid (row pointers at *(0x47c83c + type*16)) into s1 at (s4, s5);
// returns 0 as soon as a destination byte is already non-zero, 1 when done.
export function sub_420806(s0, s1, s2, s3, s4, s5) {
    let var_10 = 0;                                     // 0x42080f..0x420811: xor eax,eax; mov word [ebp-0x10], ax
    // 0x420815..0x420825: push [ebp+0x8]; call 0x4207e0; xor ecx,ecx; cmp ax,cx; jle 0x4208c4 (signed 16-bit)
    if (lo16s(sub_4207e0(s0)) > 0) {
        const edi = lo16s(s5);                          // 0x42082b: movsx edi, word [ebp+0x1c]
        const var_c = lo16s(s2);                        // 0x42082f..0x420833: movsx eax, word [ebp+0x10]; mov [ebp-0xc], eax
        const var_8 = lo16s(s4);                        // 0x420836..0x42083a: movsx eax, word [ebp+0x18]; mov [ebp-0x8], eax
        const var_4 = ((lo16s(s0) << 4) + 0x47c83c) | 0;   // 0x42083d..0x420849: movsx eax,[ebp+8]; shl 4; add 0x47c83c
        do {
            let bx = 0;                                 // 0x42084c: xor ebx, ebx
            // 0x42084e..0x42085c: push [ebp+0x8]; call 0x4207f3; cmp ax, bx; jle 0x4208af (signed 16-bit)
            if (lo16s(sub_4207f3(s0)) > bx) {
                const esi = var_10;                     // 0x42085e: movsx esi, word [ebp-0x10]
                do {
                    // 0x420862..0x42086e: ecx = (movsx bx + edi) * [ebp-0xc] + [ebp+0xc] + [ebp-0x8]
                    let off = (Math.imul((bx + edi) | 0, var_c) + var_8) | 0;
                    if (cbyte(s1, (off + esi) | 0) !== 0) {   // 0x420871: cmp byte [ecx+esi], 0; je 0x420880
                        return 0;                       // 0x420877: xor eax, eax
                    }
                    // 0x420880..0x42088b: edx = *(char**)(*(char***)var_4 + 4*bx); dl = edx[esi]
                    const dl = ro_u8((ro_u32((ro_u32(var_4) + (bx << 2)) | 0) + esi) | 0);
                    off = (Math.imul((bx + edi) | 0, var_c) + var_8) | 0;   // 0x42088e..0x420897: same address recomputed
                    s1[(off + esi) | 0] = dl;           // 0x42089a: mov byte [ecx+esi], dl
                    bx = lo16s(bx + 1);                 // 0x42089d: inc bx
                    // 0x42089f..0x4208ad: push [ebp+0x8]; call 0x4207f3; cmp ax, bx; jg 0x420862 (signed 16-bit)
                } while (lo16s(sub_4207f3(s0)) > bx);
            }
            var_10 = lo16s(var_10 + 1);                 // 0x4208af: inc word [ebp-0x10]
            // 0x4208b3..0x4208c2: push [ebp+0x8]; call 0x4207e0; cmp ax, word [ebp-0x10]; jg 0x42084c (signed)
        } while (lo16s(sub_4207e0(s0)) > var_10);
    }
    return 1;                                           // 0x4208c4: mov eax, 1
}


// Port of sub_420b10 — PseudoC-result/sub_420b10.c; ghidra fcn.00420b10.c; disasm 0x420b10
// cdecl (s0, s1), plain ret. Returns 1 if s0 < s1 (unsigned), else 0.
export function sub_420b10(s0, s1) {
    // 0x420b13..0x420b1b: mov eax,[ebp+8]; cmp eax,[ebp+0xc]; sbb eax,eax; neg eax
    return ult(s0, s1) ? 1 : 0;
}


// Port of sub_420b20 — PseudoC-result/sub_420b20.c; ghidra fcn.00420b20.c; disasm 0x420b20
// cdecl, no params, plain ret. Returns the constant 0x5a0.
export function sub_420b20() {
    return 0x5a0;                                       // 0x420b23: mov eax, 0x5a0
}


// Port of sub_4212c2 — PseudoC-result/sub_4212c2.c; ghidra fcn.004212c2.c; disasm 0x4212c2
// cdecl (s0 = business index into the 0x30-byte table 0x47ddc0), plain ret. Returns a 0/1/2 class from the
// entry's +0x24 category (0x47dde4) and +0x04 value (0x47ddc4, compared unsigned).
export function sub_4212c2(s0) {
    const ebx = s0;                                     // 0x4212c7: mov ebx, [ebp+0x8]
    const eax = Math.imul(ebx, 0x30);                   // 0x4212ca..0x4212cc: mov eax, ebx; imul eax, eax, 0x30
    let ecx = ro_i32((eax + 0x47dde4) | 0);             // 0x4212cf: mov ecx, [eax+0x47dde4]
    const var_4 = ecx;                                  // 0x4212d5: mov [ebp-0x4], ecx
    ecx = (ecx === 0) ? 1 : 0;                          // 0x4212d8..0x4212dc: neg ecx; sbb ecx,ecx; inc ecx
    const val = ro_u32((eax + 0x47ddc4) | 0);           // [eax+0x47ddc4] (compared unsigned: jb / jae)
    if (ecx !== 0) {                                    // 0x4212dd: je 0x4212eb
        if (ult(val, 0x186a0)) return 0;                // 0x4212df..0x4212e9: cmp [eax+0x47ddc4], 100000; jb 0x42133e
    }
    if (ecx !== 0) {                                    // 0x4212eb: test ecx,ecx; je 0x4212fb
        if (ult(val, 0x30d40)) return 1;                // 0x4212ef..0x4212f9: cmp [eax+0x47ddc4], 200000; jb 0x421355
    }
    if (var_4 === 0) return 2;                          // 0x4212fb: cmp [ebp-0x4], 0; je 0x42135f
    ecx = var_4;                                        // 0x421301: mov ecx, [ebp-0x4]
    let edx = 1;                                        // 0x421304: mov edx, 1
    if (ecx === edx) {                                  // 0x421309: cmp ecx, edx; jne 0x421319
        if (ult(val, 0xb71b0)) return 0;                // 0x42130d..0x421317: cmp [eax+0x47ddc4], 750000; jb 0x42133e
    }
    if (ecx === edx) {                                  // 0x421319: cmp ecx, edx; jne 0x421329
        if (ult(val, 0xf4240)) return 1;                // 0x42131d..0x421327: cmp [eax+0x47ddc4], 1000000; jb 0x421355
    }
    if (ecx === edx) return 2;                          // 0x421329: cmp ecx, edx; je 0x42135f
    edx++;                                              // 0x42132d: inc edx (2)
    if (ecx === edx) {                                  // 0x42132e: cmp ecx, edx; jne 0x421345
        // 0x421332..0x42133c: cmp [eax+0x47ddc4], 1500000; jae 0x421345
        if (ult(val, 0x16e360)) return 0;               // 0x42133e: xor eax, eax
    }
    // 0x421345:
    if (ecx !== edx) return 2;                          // 0x421345: cmp ecx, edx; jne 0x42135f
    if (uge(val, 0x1e8480)) return 2;                   // 0x421349..0x421353: cmp [eax+0x47ddc4], 2000000; jae 0x42135f
    return 1;                                           // 0x421355: mov eax, 1
}


// Port of sub_426910 — PseudoC-result/sub_426910.c; ghidra fcn.00426910.c; disasm 0x426910
// __thiscall (ecx = map-list item CRefItem_48dda8, iterated via sub_448393 in sub_4249e7), plain ret.
// Returns the dword at +0x208.
export function sub_426910(ecx) {
    const var_4 = ecx;                                  // 0x426914: mov [ebp-0x4], ecx
    return var_4.field_0x208;                           // 0x426917..0x42691a: mov eax,[ebp-0x4]; mov eax,[eax+0x208]
}


// Port of sub_426950 — PseudoC-result/sub_426950.c; ghidra fcn.00426950.c; disasm 0x426950
// __thiscall (ecx = map-list item CRefItem_48dda8, callers 0x424a5b / 0x464989), plain ret.
// Returns &this+0x8 (the embedded char[0x100] name buffer).
export function sub_426950(ecx) {
    const var_4 = ecx;                                  // 0x426954: mov [ebp-0x4], ecx
    return var_4.field_0x8;                             // 0x426957..0x42695a: mov eax,[ebp-0x4]; add eax, 0x8
}


// Port of sub_426990 — PseudoC-result/sub_426990.c; ghidra fcn.00426990.c; disasm 0x426990
// __thiscall (ecx = list item returned by sub_444a70, e.g. 0x424d09 in sub_424c51), plain ret.
// Returns the dword at +0x5c.
export function sub_426990(ecx) {
    const var_4 = ecx;                                  // 0x426994: mov [ebp-0x4], ecx
    // The items are CRefItem_48d8c4: every caller (0x424d20, 0x424d3d, 0x425505, 0x425fae, 0x42604c) takes ecx from
    // sub_444a70 on a CObjList444920, whose only item constructor is sub_444aa0 (new 0x64 @0x444aff -> sub_444860).
    // _layouts.json makes +0x24 one char[0x3c] block covering +0x5c, so (as in CRefItem_48d8c4.js, whose ctor stores
    // dword +0x5c = 0 @0x444880 as wr32(field_0x24, 0x38, 0)) the dword is read from that block at offset 0x38 (§12b).
    return rd32(var_4.field_0x24, 0x38);                // 0x426997..0x42699a: mov eax,[ebp-0x4]; mov eax,[eax+0x5c]
}


// Port of sub_4269d0 — PseudoC-result/sub_4269d0.c; ghidra fcn.004269d0.c; disasm 0x4269d0
// __thiscall (ecx = map-list item CRefItem_48dda8, callers 0x424e54 / 0x425f7e), plain ret.
// Returns the dword at +0x20c (player count of the map).
export function sub_4269d0(ecx) {
    const var_4 = ecx;                                  // 0x4269d4: mov [ebp-0x4], ecx
    return var_4.field_0x20c;                           // 0x4269d7..0x4269da: mov eax,[ebp-0x4]; mov eax,[eax+0x20c]
}


// Port of sub_426a10 — PseudoC-result/sub_426a10.c; ghidra fcn.00426a10.c; disasm 0x426a10
// __thiscall (ecx = list item, same objects as sub_426990), 1 stack slot (ret 4): s0 = new value of +0x5c.
// eax = s0 at return (0x426a17).
export function sub_426a10(ecx, s0) {
    const var_4 = ecx;                                  // 0x426a14: mov [ebp-0x4], ecx
    const eax = s0;                                     // 0x426a17: mov eax, [ebp+0x8]
    // Dword +0x5c of CRefItem_48d8c4 = offset 0x38 of the char[0x3c] block field_0x24 (same representation as
    // sub_444860 @0x444880 and sub_426990; callers 0x425e0f, 0x425fbd, 0x426057 are on the same list items).
    wr32(var_4.field_0x24, 0x38, eax);                  // 0x426a1a..0x426a1d: mov ecx,[ebp-0x4]; mov [ecx+0x5c], eax
    return eax;                                         // 0x426a23: ret 4 (eax = s0)
}


// Port of sub_427be3 — PseudoC-result/sub_427be3.c; ghidra fcn.00427be3.c; disasm 0x427be3
// cdecl (s0 = CWorld*, s1 = argument for the block's slot 0x15c, s2 = packed cell (x | y<<16)), plain ret.
// Returns 1 if the cell is valid and the block at that cell answers non-zero to vtable slot 0x15c(s1).
// Stack sharing: s1 is pushed at 0x427bf8 before sub_43ab00 (ret 4, pops only s2) and stays on the stack;
// eax pushed at 0x427c05 is popped by the CWorld slot +0x4 (sub_43ab22, ret 4, _vtables.json 0x48d2f0);
// s1 is then consumed by slot 0x15c of the returned block (the function ends with pop ebx; pop ebp; ret
// with no esp restore, so the two virtual calls together pop exactly these 2 slots).
export function sub_427be3(s0, s1, s2) {
    const ebx = s0;                                     // 0x427be7: mov ebx, [ebp+0x8]
    // 0x427bea..0x427bef: push [ebp+0x10]; mov ecx, ebx; call 0x43bfb0
    if (sub_43bfb0(ebx, s2) !== 0) {                    // 0x427bf4: test eax,eax; je 0x427c23
        // 0x427bf8: push [ebp+0xc] (s1, left for slot 0x15c); 0x427bfb..0x427c00: push [ebp+0x10]; call 0x43ab00
        const eax1 = sub_43ab00(ebx, s2);
        // 0x427c05..0x427c0a: push eax; mov ecx, ebx; mov eax,[ebx]; call [eax+0x4]
        const blk = ebx.getObjectById(eax1);
        // Split of the 2 pushed slots: ebx is a CWorld. It is used as `this` of the direct CWorld methods
        // sub_43bfb0 (0x427bef; reads the world dims +0x6/+0x8) and sub_43ab00 (0x427c00; reads the grid +0xe);
        // vtable 0x48d2f0 (CWorld, stored only by its ctors/dtor 0x43a12a/0x43a38f/0x43a5d0/0x43a7cb) is the only
        // vtable whose slot +0x4 is sub_43ab22 (ret 4 @0x43ab43 / 0x43ab4b); _vtables.json has no class derived from CWorld.
        // So slot +0x4 pops eax and slot 0x15c pops s1 (_abi.json indirect_call_pops_unproven: 2 settled this way).
        // 0x427c0d..0x427c11: mov ecx, eax; mov eax,[ecx]; call [eax+0x15c]
        if (blk.canBeEnteredBy(s1) !== 0) {         // 0x427c17: test eax,eax; je 0x427c23
            return 1;                                   // 0x427c1b: mov eax, 1
        }
    }
    return 0;                                           // 0x427c23: xor eax, eax
}
