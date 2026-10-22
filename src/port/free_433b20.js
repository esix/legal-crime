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
//  - A local SOCKADDR_IN is zeroInit({}, 'SOCKADDR_IN') (decision X4).
//  - Stack byte buffers are Uint8Array (§12c); `char*` parameters are read with cbyte/csbyte and advanced
//    with cadd (§12b).
//  - Scalar out-params (`int16_t*`, HMMIO*, WAVEFORMATEX**) are refs from mem.js (§4): .get() / .set(v).
//  - MMCKINFO pointers are struct objects with the 'MMCKINFO' layout; a local one is zeroInit({}, 'MMCKINFO').
//  - COM objects are host objects called as obj.vtable[off](obj, ...) (§5, §12d).
// ===================================================================================
// WinSock helpers (0x433b20..0x433dac)
// ===================================================================================
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u8 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, csbyte, fieldPtr, i16, rd16u, wr16 } from "../runtime/mem.js";
import { GlobalAlloc, GlobalFree, Ordinal_WSOCK32_111, Ordinal_WSOCK32_13, Ordinal_WSOCK32_16, Ordinal_WSOCK32_19, Ordinal_WSOCK32_2, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_9, mmioAscend, mmioClose, mmioDescend, mmioOpenA, mmioRead, mmioSeek } from "../runtime/win32.js";
import { sub_408dd0 } from "./CApp_part1.js";
import { sub_41ab62 } from "./CApp_part2.js";
import { sub_40a118 } from "./CGameScreen_part1.js";
import { sub_414683 } from "./CGameScreen_part10.js";
import { sub_414d80 } from "./CList.js";
import { sub_469274, sub_469380, sub_46950c, sub_46ae64, sub_46af58 } from "./crt.js";
import { sub_433af0 } from "./free_42ff42.js";
// </imports>

// Port of sub_433b20 — PseudoC-result/sub_433b20.c; ghidra fcn.00433b20.c; disasm 0x433b20
// cdecl (plain ret), s0 = port (pushed 0x9c5 by the only caller 0x445867). Creates a TCP socket, makes it
// non-blocking (sub_433af0), binds it to the local host's first address with port htons(s0), listens.
// Returns the socket, or -1 (0xffffffff) on any failure (the socket is closed first, except when socket() failed).
export function sub_433b20(s0) {
    const var_114 = new Uint8Array(0x114 - 0x14);       // [ebp-0x114] host name buffer (0x100 bytes up to [ebp-0x14]) (§12c)
    const var_14 = new Uint8Array(4);                   // [ebp-0x14] dword local, only written by the memcpy @0x433ba5
    const var_10 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x10] SOCKADDR_IN (decision X4)
    // 0x433b2b..0x433b31: push 6; push 1; push 2; call 0x472c5c (socket(AF_INET=2, SOCK_STREAM=1, IPPROTO_TCP=6))
    const ebx = Ordinal_WSOCK32_23(2, 1, 6);
    let eax = 0xffffffff | 0;                           // 0x433b38: mov eax, 0xffffffff
    if ((ebx | 0) === eax) {                            // 0x433b3d: cmp ebx, eax; jne 0x433b47
        return eax;                                     // 0x433b46: ret (eax = -1)
    }
    eax = sub_433af0(ebx);                              // 0x433b47..0x433b4d: push ebx; call 0x433af0; add esp, 4
    if ((eax | 0) !== -1) {                             // 0x433b50: cmp eax, -1; je 0x433bdd
        // 0x433b59..0x433b65: push 0xff; lea eax, [ebp-0x114]; push eax; call 0x472c62 (gethostname)
        eax = Ordinal_WSOCK32_57(var_114, 0xff);
        if ((eax | 0) !== -1) {                         // 0x433b6a: cmp eax, -1; je 0x433bdd
            // 0x433b6f..0x433b76: lea ecx, [ebp-0x114]; push ecx; call 0x472c68 (gethostbyname)
            const esi = Ordinal_WSOCK32_52(var_114);
            if (esi) {                                  // 0x433b7d: test esi, esi; je 0x433bdd
                var_10.field_0x0 = 2;                   // 0x433b81: mov word [ebp-0x10], 2 (sin_family = AF_INET)
                // 0x433b87..0x433b95: movsx ecx, word [esi+0xa] (h_length); push ecx; mov ecx, [esi+0xc];
                // push dword [ecx] (h_addr_list[0]); lea ecx, [ebp-0xc]; push ecx; call 0x469380 (memmove)
                // UNVERIFIED: no W32_HOSTENT layout exists; the gethostbyname host shim's HOSTENT is assumed to be a
                // struct with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
                // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
                // sub_469380 struct<->bytes rule (_conventions.md §12b).
                sub_469380(fieldPtr(var_10, 0x4), esi.field_0xc[0], i16(esi.field_0xa));
                // 0x433b9a..0x433ba5: push 4; mov ecx, [esi+0xc]; push dword [ecx]; lea ecx, [ebp-0x14]; push ecx;
                // call 0x469380 (the copy into [ebp-0x14] is never read)
                sub_469380(var_14, esi.field_0xc[0], 4);
                // 0x433baa..0x433bb2: push dword [ebp+8]; call 0x472c6e (htons); mov word [ebp-0xe], ax (sin_port)
                var_10.field_0x2 = Ordinal_WSOCK32_9(s0) & 0xffff;
                // 0x433bb6: add esp, 0x18 (both memmove calls)
                // [ebp-0x8..-0x1] sin_zero is never written: stack garbage in the original.
                // UNVERIFIED: sin_zero stays 0 from zeroInit instead of stack garbage (§12d).
                // 0x433bb9..0x433bc0: push 0x10; lea ecx, [ebp-0x10]; push ecx; push ebx; call 0x472c74 (bind)
                eax = Ordinal_WSOCK32_2(ebx, var_10, 0x10);
                if (eax === 0) {                        // 0x433bc5: test eax, eax; jne 0x433bdd
                    // 0x433bc9..0x433bcc: push 5; push ebx; call 0x472c7a (listen)
                    eax = Ordinal_WSOCK32_13(ebx, 5);
                    if (eax === 0) {                    // 0x433bd1: test eax, eax; jne 0x433bdd
                        return ebx;                     // 0x433bd5: mov eax, ebx; 0x433bdc: ret
                    }
                }
            }
        }
    }
    // 0x433bdd..0x433bde: push ebx; call 0x472c80 (closesocket) — no add esp (stdcall import)
    Ordinal_WSOCK32_3(ebx);
    return 0xffffffff | 0;                              // 0x433be3: mov eax, 0xffffffff; 0x433bed: ret
}


// Port of sub_433bf0 — PseudoC-result/sub_433bf0.c; ghidra fcn.00433bf0.c; disasm 0x433bf0
// cdecl (plain ret): s0 = socket, s1 = destination buffer, s2 = capacity (only its low word is read, movsx).
// Peeks the first byte (message length L); when L+1 bytes are not yet available returns 0; when L+1 exceeds
// the capacity returns -1; otherwise receives L+1 bytes into s1 and returns recv's result.
export function sub_433bf0(s0, s1, s2) {
    const var_104 = new Uint8Array(0x100);              // [ebp-0x104] peek buffer (0x100 bytes) (§12c)
    // 0x433bfa..0x433c0b: push 2 (MSG_PEEK); push 0x100; lea eax, [ebp-0x104]; push eax; push dword [ebp+8];
    // call 0x472c86 (recv)
    let ebx = Ordinal_WSOCK32_16(s0, var_104, 0x100, 2);
    if ((ebx | 0) === -1) {                             // 0x433c12: cmp ebx, -1; jne 0x433c2a
        // 0x433c17: call 0x472c92 (WSAGetLastError); 0x433c1c: cmp eax, 0x2733 (WSAEWOULDBLOCK); jne 0x433c63
        if (Ordinal_WSOCK32_111() !== 0x2733) {
            return 0xffffffff | 0;                      // 0x433c63: mov eax, 0xffffffff; 0x433c6c: ret
        }
        return 0;                                       // 0x433c23: xor eax, eax; 0x433c29: ret
    }
    if (ebx === 0) {                                    // 0x433c2a: test ebx, ebx; je 0x433c23
        return 0;                                       // 0x433c23: xor eax, eax
    }
    // 0x433c2e..0x433c36: xor eax, eax; mov al, byte [ebp-0x104]; mov word [ebp-0x4], ax
    const var_4 = var_104[0] & 0xffff;
    let eax = i16(var_4);                               // 0x433c3a: cwde
    if (eax >= ebx) {                                   // 0x433c3b: cmp eax, ebx; jge 0x433c23 (signed)
        return 0;                                       // 0x433c23: xor eax, eax
    }
    eax = (i16(var_4) + 1) | 0;                         // 0x433c3f..0x433c43: movsx eax, word [ebp-0x4]; inc eax
    if (eax > i16(s2)) {                                // 0x433c44..0x433c4a: movsx ecx, word [ebp+0x10]; cmp eax, ecx; jg (signed)
        return 0xffffffff | 0;                          // 0x433c63: mov eax, 0xffffffff
    }
    // 0x433c4c..0x433c55: push 0; push eax; push dword [ebp+0xc]; push dword [ebp+8]; call 0x472c86 (recv)
    ebx = Ordinal_WSOCK32_16(s0, s1, eax, 0);
    return ebx;                                         // 0x433c5a..0x433c5c: mov ebx, eax; mov eax, ebx; 0x433c62: ret
}


// Port of sub_433c70 — PseudoC-result/sub_433c70.c; ghidra fcn.00433c70.c; disasm 0x433c70
// cdecl (plain ret), 6 slots. Caller 0x444491..0x4444b3 (sub_444485) pushes (socket, &local[0x104], 0x101,
// this+0x148, &this+0x24a, 0x101). s0 = socket, s1 = output message buffer, s2 = never read,
// s3 = length-prefixed receive buffer (char*; first byte = message length L), s4 = int16 fill count (ref),
// s5 = buffer capacity (only its low word is read, movsx).
// Fills s3 with recv until a whole message (L+1 bytes) is present, then moves it to s1, shifts the rest down
// and returns L+1. Returns 0 when no data / would block, -1 on a socket error.
export function sub_433c70(s0, s1, s2, s3, s4, s5) {
    const edi = s3;                                     // 0x433c77: mov edi, dword [ebp+0x14]
    const esi = s4;                                     // 0x433c7a: mov esi, dword [ebp+0x18]
    let ebx;
    let cx = esi.get();                                 // 0x433c7d: mov cx, word [esi]
    let haveMsg = false;
    if (i16(cx) > 0) {                                  // 0x433c80: test cx, cx; jle 0x433c91 (signed)
        const edx = (cbyte(edi, 0) + 1) | 0;            // 0x433c85..0x433c89: xor edx, edx; mov dl, byte [edi]; inc edx
        if (edx <= i16(cx)) {                           // 0x433c8a..0x433c8f: movsx ecx, cx; cmp edx, ecx; jle 0x433cd0
            haveMsg = true;
        }
    }
    if (!haveMsg) {
        const var_4 = i16(s5);                          // 0x433c91..0x433c95: movsx ecx, word [ebp+0x1c]; mov [ebp-0x4], ecx
        for (;;) {
            // 0x433c98: push 0
            const ecx = (var_4 - i16(esi.get())) | 0;   // 0x433c9a..0x433ca0: mov ecx, [ebp-0x4]; movsx edx, word [esi]; sub ecx, edx
            // 0x433ca2..0x433ca5: push ecx; add edx, edi; push edx  (edi + count)
            // 0x433ca6..0x433ca9: push dword [ebp+8]; call 0x472c86 (recv)
            ebx = Ordinal_WSOCK32_16(s0, cadd(edi, i16(esi.get())), ecx, 0);
            if ((ebx | 0) === -1) {                     // 0x433cb0: cmp ebx, -1; je 0x433d0e
                // 0x433d0e: call 0x472c92 (WSAGetLastError); 0x433d13: cmp eax, 0x2733; je 0x433d26
                if (Ordinal_WSOCK32_111() === 0x2733) {
                    return 0;                           // 0x433d26: xor eax, eax; 0x433d2e: ret
                }
                return 0xffffffff | 0;                  // 0x433d1a: mov eax, 0xffffffff; 0x433d25: ret
            }
            if (ebx === 0) {                            // 0x433cb5: test ebx, ebx; je 0x433d26
                return 0;                               // 0x433d26: xor eax, eax
            }
            esi.set(i16(esi.get() + ebx));              // 0x433cb9: add word [esi], bx (16-bit)
            cx = esi.get();                             // 0x433cbc: mov cx, word [esi]
            if (i16(cx) <= 0) {                         // 0x433cbf: test cx, cx; jle 0x433c98 (signed)
                continue;
            }
            const edx = (cbyte(edi, 0) + 1) | 0;        // 0x433cc4..0x433cc8: xor edx, edx; mov dl, byte [edi]; inc edx
            if (edx > i16(cx)) {                        // 0x433cc9..0x433cce: movsx ecx, cx; cmp edx, ecx; jg 0x433c98
                continue;
            }
            break;                                      // falls through to 0x433cd0
        }
    }
    // 0x433cd0..0x433cd6: xor ecx, ecx; mov cl, byte [edi]; mov ebx, ecx; inc ebx
    ebx = (cbyte(edi, 0) + 1) | 0;
    esi.set(i16(esi.get() - ebx));                      // 0x433cd7: sub word [esi], bx (16-bit)
    // 0x433cda..0x433ce7: movsx ecx, bx; push ecx; push edi; push dword [ebp+0xc]; call 0x469380; add esp, 0xc
    sub_469380(s1, edi, i16(ebx));
    cx = esi.get();                                     // 0x433cea: mov cx, word [esi]
    if (i16(cx) > 0) {                                  // 0x433ced: test cx, cx; jle 0x433d05 (signed)
        // 0x433cf2..0x433d02: movsx ecx, cx; push ecx; movsx ecx, bx; add ecx, edi; push ecx; push edi;
        // call 0x469380 (memmove, overlap-safe); add esp, 0xc
        sub_469380(edi, cadd(edi, i16(ebx)), i16(cx));
    }
    return ebx;                                         // 0x433d05: mov eax, ebx; 0x433d0d: ret
}


// Port of sub_433d30 — PseudoC-result/sub_433d30.c; ghidra fcn.00433d30.c; disasm 0x433d30
// cdecl (plain ret): s0 = socket, s1 = length-prefixed message (char*; first byte = L). Sends L+1 bytes.
// Returns 0 when the send would block, -1 on another error, otherwise send's result.
export function sub_433d30(s0, s1) {
    // 0x433d34..0x433d43: push 0; xor eax, eax; mov ecx, [ebp+0xc]; mov al, byte [ecx]; inc eax; push eax;
    // push ecx; push dword [ebp+8]; call 0x472c8c (send)
    const var_4 = Ordinal_WSOCK32_19(s0, s1, (cbyte(s1, 0) + 1) | 0, 0);   // 0x433d48: mov [ebp-0x4], eax
    if ((var_4 | 0) === -1) {                           // 0x433d4b: cmp eax, -1; jne 0x433d66
        // 0x433d50: call 0x472c92 (WSAGetLastError); 0x433d55: cmp eax, 0x2733; 0x433d5a: mov eax, 0;
        // 0x433d5f: je 0x433d62; 0x433d61: dec eax
        let eax = 0;
        if (Ordinal_WSOCK32_111() !== 0x2733) {
            eax = (eax - 1) | 0;
        }
        return eax;                                     // 0x433d65: ret
    }
    // 0x433d66: mov ax, word [ebp-0x4] — eax still holds send's result from 0x433d43 (the cmp at 0x433d4b does
    // not change it), so reloading its low word leaves eax equal to the full result.
    return var_4;                                       // 0x433d6d: ret
}


// Port of sub_433d70 — PseudoC-result/sub_433d70.c; ghidra fcn.00433d70.c; disasm 0x433d70
// cdecl (plain ret): s0 = socket, s1 = buffer, s2 = length. send(s0, s1, s2, 0).
// Returns 0 when the send would block, -1 on another error, otherwise send's result.
export function sub_433d70(s0, s1, s2) {
    // 0x433d74..0x433d7f: push 0; push dword [ebp+0x10]; push dword [ebp+0xc]; push dword [ebp+8]; call 0x472c8c (send)
    const var_4 = Ordinal_WSOCK32_19(s0, s1, s2, 0);    // 0x433d84: mov [ebp-0x4], eax
    if ((var_4 | 0) === (0xffffffff | 0)) {             // 0x433d87..0x433d8e: mov ecx, 0xffffffff; cmp eax, ecx; jne 0x433da6
        // 0x433d90: call 0x472c92 (WSAGetLastError); 0x433d95: cmp eax, 0x2733; 0x433d9a: mov eax, 0;
        // 0x433d9f: je 0x433da2; 0x433da1: dec eax
        let eax = 0;
        if (Ordinal_WSOCK32_111() !== 0x2733) {
            eax = (eax - 1) | 0;
        }
        return eax;                                     // 0x433da5: ret
    }
    return var_4;                                       // 0x433da6: mov eax, [ebp-0x4]; 0x433dac: ret
}


// ===================================================================================
// Small accessors (0x436c70..0x436f76). __thiscall / fastcall with ecx = object.
// ===================================================================================

// Port of sub_436c70 — PseudoC-result/sub_436c70.c; ghidra fcn.00436c70.c; disasm 0x436c70
// ecx = CStartNetScreen (only caller 0x4346a8 in sub_4345f1; ecx = ebx survives sub_434440). Returns the
// sign-extended int16 at +0x27c.
export function sub_436c70(ecx) {
    // 0x436c74..0x436c7a: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; movsx eax, word [eax+0x27c]
    return i16(ecx.field_0x27c);                        // 0x436c84: ret
}


// Port of sub_436c90 — PseudoC-result/sub_436c90.c; ghidra fcn.00436c90.c; disasm 0x436c90
// ecx = CList (callers pass &CStartNetScreen+0x2bc @0x434627 and &obj+0x13c @0x45e2d5/0x45e310).
// Returns the CList count (sub_414d80, ax) sign-extended.
export function sub_436c90(ecx) {
    // 0x436c94..0x436c9a: mov [ebp-0x4], ecx; mov ecx, [ebp-0x4]; call 0x414d80
    return i16(sub_414d80(ecx));                        // 0x436c9f: cwde; 0x436ca3: ret
}


// Port of sub_436cd0 — PseudoC-result/sub_436cd0.c; ghidra fcn.00436cd0.c; disasm 0x436cd0
// Same body as sub_436c90 (ecx = CList; callers 0x4347ca/0x4347da/0x436037 pass [CStartNetScreen+0xe4] = &CApp+0x10810).
// X5 choice: CList-typed (ecx goes unchanged to sub_414d80). The pointee is a CAppSub10810 whose CList sits at +0 and
// is held as field_0x0, so every JS caller passes `field_0xe4.field_0x0`.
export function sub_436cd0(ecx) {
    // 0x436cd4..0x436cda: mov [ebp-0x4], ecx; mov ecx, [ebp-0x4]; call 0x414d80
    return i16(sub_414d80(ecx));                        // 0x436cdf: cwde; 0x436ce3: ret
}


// Port of sub_436cf0 — PseudoC-result/sub_436cf0.c; ghidra fcn.00436cf0.c; disasm 0x436cf0
// Same body as sub_436c90 (ecx = CList; callers pass &CStartNetScreen+0x2a8 @0x43483c/0x4354f4/0x435559 and
// &obj+0x128 @0x45e35d).
export function sub_436cf0(ecx) {
    // 0x436cf4..0x436cfa: mov [ebp-0x4], ecx; mov ecx, [ebp-0x4]; call 0x414d80
    return i16(sub_414d80(ecx));                        // 0x436cff: cwde; 0x436d03: ret
}


// Port of sub_436d10 — PseudoC-result/sub_436d10.c; ghidra fcn.00436d10.c; disasm 0x436d10
// Returns the dword at +0xb4 (CRefItem_48e48c field_0xb4 for the list items read by sub_45f0b6 @0x43693e).
export function sub_436d10(ecx) {
    // 0x436d14..0x436d1a: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov eax, [eax+0xb4]
    return ecx.field_0xb4;                              // 0x436d23: ret
}


// Port of sub_436d90 — PseudoC-result/sub_436d90.c; ghidra fcn.00436d90.c; disasm 0x436d90
// Returns this+0x59 (start of the embedded char array field_0x59; CRefItem_48e4c4 at 0x43569d, where the same
// ecx is then passed to its +8 getter sub_436db0).
export function sub_436d90(ecx) {
    // 0x436d94..0x436d9a: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; add eax, 0x59
    return ecx.field_0x59;                              // 0x436da0: ret (pointer to the char[] = the array itself, §12b)
}


// Port of sub_436dd0 — PseudoC-result/sub_436dd0.c; ghidra fcn.00436dd0.c; disasm 0x436dd0
// Returns the dword at +0x130 (CRefItem_48e4bc line count; same objects as sub_436df0 at 0x435dec/0x45e691).
export function sub_436dd0(ecx) {
    // 0x436dd4..0x436dda: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov eax, [eax+0x130]
    return ecx.field_0x130;                             // 0x436de3: ret
}


// Port of sub_436df0 — PseudoC-result/sub_436df0.c; ghidra fcn.00436df0.c; disasm 0x436df0
// __thiscall, ret 4: ecx = CRefItem_48e4bc (wrapped text item), s0 = line index. Returns a char* to the start
// of line s0 inside the text field_0x8 (offset table dword[] at +0x108, line count at +0x130), or the text start
// when s0 >= count.
export function sub_436df0(ecx, s0) {
    const edx = ecx;                                    // 0x436df3: mov edx, ecx
    const eax = edx.field_0x130;                        // 0x436df5: mov eax, [edx+0x130]
    if ((eax | 0) > (s0 | 0)) {                         // 0x436dfb: cmp eax, [ebp+8]; jle 0x436e11 (signed)
        // 0x436e00..0x436e0c: mov eax, [ebp+8]; mov eax, [edx+4*eax+0x108]; add eax, edx; add eax, 8
        // +0x108 is int32[10]: indexed here as [edx+4*eax+0x108] (0x436e06) and in the ctor sub_45f5a0, whose loop
        // 0x45f5dc..0x45f5f4 zeroes the 10 dwords +0x108..+0x12c and which indexes it by the line count +0x130 (< 10,
        // 0x45f629 / 0x45f6bb) at 0x45f666 / 0x45f66b. sub_45f5a0 creates it as Int32Array(10) (CRefItem_48e4bc.js);
        // the scalar i32 in _layouts.json is a gap in the layout file only.
        const off = edx.field_0x108[s0];
        return edx.field_0x8.subarray(off);             // this + 8 + off: interior pointer into char[0x100] (§12b)
    }
    return edx.field_0x8;                               // 0x436e11: lea eax, [edx+8]; 0x436e15: ret 4
}


// Port of sub_436ea0 — PseudoC-result/sub_436ea0.c; ghidra fcn.00436ea0.c; disasm 0x436ea0
// Returns the word at +0x24 (CRefItem_48d620 field_0x24; only caller 0x43589f, followed by cwde).
export function sub_436ea0(ecx) {
    // 0x436ea4..0x436eaa: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov ax, word [eax+0x24]
    // Only ax is written: the upper 16 bits of eax are the high half of the `this` pointer.
    // UNVERIFIED: upper 16 bits of eax not representable; the only caller (0x4358a4: cwde) uses ax alone.
    return ecx.field_0x24;                              // 0x436eb1: ret
}


// Port of sub_436ec0 — PseudoC-result/sub_436ec0.c; ghidra fcn.00436ec0.c; disasm 0x436ec0
// Returns the word at +0x22 (CRefItem_48d620 field_0x22; only caller 0x4358a8, followed by cwde).
export function sub_436ec0(ecx) {
    // 0x436ec4..0x436eca: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; mov ax, word [eax+0x22]
    // Only ax is written: the upper 16 bits of eax are the high half of the `this` pointer.
    // UNVERIFIED: upper 16 bits of eax not representable; the only caller (0x4358ad: cwde) uses ax alone.
    return ecx.field_0x22;                              // 0x436ed1: ret
}


// Port of sub_436f20 — PseudoC-result/sub_436f20.c; ghidra fcn.00436f20.c; disasm 0x436f20
// Returns this+0xbc: the embedded SOCKADDR_IN of CRefItem_48e48c (caller 0x436980 copies 0x10 bytes from it;
// 0x4350bf compares its +4 sin_addr). A pointer to an embedded struct is the nested object (§4).
export function sub_436f20(ecx) {
    // 0x436f24..0x436f2a: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]; add eax, 0xbc
    return ecx.field_0xbc;                              // 0x436f32: ret
}


// Port of sub_436f40 — PseudoC-result/sub_436f40.c; ghidra fcn.00436f40.c; disasm 0x436f40
// __thiscall, ret 4: stores s0 to the dword at +0xb4 (CRefItem_48e48c field_0xb4).
export function sub_436f40(ecx, s0) {
    // 0x436f44..0x436f4d: mov [ebp-0x4], ecx; mov eax, [ebp+8]; mov ecx, [ebp-0x4]; mov [ecx+0xb4], eax
    ecx.field_0xb4 = s0 | 0;
    return s0;                                          // eax = s0 (loaded @0x436f47); 0x436f56: ret 4
}


// Port of sub_436f60 — PseudoC-result/sub_436f60.c; ghidra fcn.00436f60.c; disasm 0x436f60
// __thiscall, ret 4: stores s0 to the dword at +0xf0 (CRefItem_48d620 field_0xf0).
export function sub_436f60(ecx, s0) {
    // 0x436f64..0x436f6d: mov [ebp-0x4], ecx; mov eax, [ebp+8]; mov ecx, [ebp-0x4]; mov [ecx+0xf0], eax
    ecx.field_0xf0 = s0 | 0;
    return s0;                                          // eax = s0 (loaded @0x436f67); 0x436f76: ret 4
}


// ===================================================================================
// Error log / string helpers (0x437280..0x43744e)
// ===================================================================================

// Port of sub_437280 — PseudoC-result/sub_437280.c; ghidra fcn.00437280.c; disasm 0x437280
// cdecl (plain ret): s0 = text (char*), s1 = number. Appends "Line: %ld. Text: %s\n" to the file "lc.err"
// (fopen mode "a"). Push order 0x43729c..0x4372a7 is (f, fmt, s1, s0), so %ld = s1 and %s = s0.
// Returns 0 if fopen failed, otherwise fclose's result.
export function sub_437280(s0, s1) {
    // 0x437284..0x43728e: push 0x488d2f ("a"); push 0x488d28 ("lc.err"); call 0x46af58 (fopen); add esp, 8
    const ebx = sub_46af58(0x488d28, 0x488d2f);
    let eax = ebx;                                      // 0x437296: mov ebx, eax
    if (ebx) {                                          // 0x437298: test ebx, ebx; je 0x4372b6
        // 0x43729c..0x4372a8: push dword [ebp+8]; push dword [ebp+0xc]; push 0x488d31 ("Line: %ld. Text: %s\n");
        // push ebx; call 0x46950c (fprintf)
        sub_46950c(ebx, 0x488d31, s1, s0);
        eax = sub_46ae64(ebx);                          // 0x4372ad..0x4372ae: push ebx; call 0x46ae64 (fclose); add esp, 0x14
    }
    return eax;                                         // 0x4372b8: ret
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


// Port of sub_437390 — PseudoC-result/sub_437390.c; ghidra fcn.00437390.c; disasm 0x437390
// cdecl (plain ret): s0 = source char*, s1 = destination byte buffer (callers pass a stack buffer).
// Skips leading ctype-space (bit 0x8) characters, copies the following run up to the next space or ';' into s1
// (NUL-terminated) and returns a char* to the first character after the copied token, or 0 when the source is
// exhausted / the token is empty.
export function sub_437390(s0, s1) {
    let ebx = 0;                                        // 0x437399: xor ebx, ebx
    const esi = sub_469274(s0);                         // 0x43739b..0x4373a6: push dword [ebp+8]; call 0x469274 (strlen); mov esi, eax
    if (esi > ebx) {                                    // 0x4373a8: cmp esi, ebx; jle 0x4373d0 (signed)
        // 0x4373ac..0x4373b9: mov ecx, [ebp+8]; movsx ecx, byte [ecx]; test byte [ecx+0x49f45d], 0x8; je 0x4373d0
        if ((ctypeByte49f45d(csbyte(s0, 0)) & 0x8) !== 0) {
            let eax = 0;                                // 0x4373bb: mov eax, [ebp+8]  (eax = s0 + eax)
            for (;;) {
                eax = (eax + 1) | 0;                    // 0x4373be: inc eax
                ebx = (ebx + 1) | 0;                    // 0x4373bf: inc ebx
                if (ebx >= esi) break;                  // 0x4373c0: cmp ebx, esi; jge 0x4373d0
                // 0x4373c4..0x4373ce: movsx ecx, byte [eax]; test byte [ecx+0x49f45d], 0x8; jne 0x4373be
                if ((ctypeByte49f45d(csbyte(s0, eax)) & 0x8) === 0) break;
            }
        }
    }
    if (ebx === esi) {                                  // 0x4373d0: cmp ebx, esi; je 0x43740a
        return 0;                                       // 0x43740a: xor eax, eax; 0x437412: ret
    }
    let var_c = 0;                                      // 0x4373d4: mov dword [ebp-0xc], 0
    let doCopy = false;
    if (ebx < esi) {                                    // 0x4373db: cmp ebx, esi; jge 0x4373fc
        // 0x4373df..0x4373e5: mov ecx, [ebp+8]; mov cl, byte [ecx+ebx]; mov [ebp-0x8], ecx
        const cl = csbyte(s0, ebx);
        // 0x4373e8..0x4373f2: movsx ecx, cl; test byte [ecx+0x49f45d], 0x8; jne 0x4373fc
        if ((ctypeByte49f45d(cl) & 0x8) === 0) {
            if ((cl & 0xff) !== 0x3b) {                 // 0x4373f4..0x4373fa: mov ecx, [ebp-0x8]; cmp cl, 0x3b; jne 0x43741f
                doCopy = true;
            }
        }
    }
    if (doCopy) {
        let edi = 0;                                    // 0x43741f: mov edi, [ebp+0xc]  (edi = s1 + edi)
        let edx = ebx;                                  // 0x437422..0x437424: mov edx, ebx; add edx, [ebp+8]  (edx = s0 + edx)
        for (;;) {
            s1[edi] = cbyte(s0, edx);                   // 0x437427..0x437429: mov cl, byte [edx]; mov byte [edi], cl
            edx = (edx + 1) | 0;                        // 0x43742b: inc edx
            ebx = (ebx + 1) | 0;                        // 0x43742c: inc ebx
            edi = (edi + 1) | 0;                        // 0x43742d: inc edi
            var_c = (var_c + 1) | 0;                    // 0x43742e: inc dword [ebp-0xc]
            if (ebx >= esi) break;                      // 0x437431: cmp ebx, esi; jge 0x4373fc
            const cl = csbyte(s0, edx);                 // 0x437435..0x437437: mov cl, byte [edx]; mov [ebp-0x4], ecx
            // 0x43743a..0x437444: movsx ecx, cl; test byte [ecx+0x49f45d], 0x8; jne 0x4373fc
            if ((ctypeByte49f45d(cl) & 0x8) !== 0) break;
            if ((cl & 0xff) === 0x3b) break;            // 0x437446..0x43744c: mov ecx, [ebp-0x4]; cmp cl, 0x3b; jne 0x437427; jmp 0x4373fc
        }
    }
    // 0x4373fc..0x437402: mov eax, [ebp+0xc]; mov ecx, [ebp-0xc]; mov byte [eax+ecx], 0
    s1[var_c] = 0;
    if (var_c === 0) {                                  // 0x437406: test ecx, ecx; jne 0x437413
        return 0;                                       // 0x43740a: xor eax, eax
    }
    return cadd(s0, ebx);                               // 0x437413..0x437416: mov eax, [ebp+8]; add eax, ebx; 0x43741e: ret
}


// ===================================================================================
// Global CApp wrappers (G.data_477994 = the CApp instance)
// ===================================================================================

// Port of sub_437760 — PseudoC-result/sub_437760.c; ghidra fcn.00437760.c; disasm 0x437760
// stdcall (ret 4), s0. Stack sharing (§7a): s0 is pushed @0x437763 before sub_408dd0 (0 slots, caller cleanup)
// and is consumed as the stack argument of sub_40a118 (ret 4).
export function sub_437760(s0) {
    // 0x437763: push dword [ebp+8]
    // 0x437766..0x43776c: mov ecx, [0x477994]; call 0x408dd0
    const eax = sub_408dd0(G.data_477994);
    sub_40a118(eax, s0);                                // 0x437771..0x437773: mov ecx, eax; call 0x40a118 (pops s0)
    return; // eax not set: original returns caller's stale eax (_abi.json: returns none)
}


// Port of sub_4378e6 — PseudoC-result/sub_4378e6.c; ghidra (absent); disasm 0x4378e6
// stdcall (ret 0x10), no direct callers. Stack sharing (§7a): the five pushes @0x4378ea..0x4378f5
// (0x11, s3, s2, s1, s0) are left on the stack across sub_41ab62 (0 slots) and become the arguments of the COM call
// IDirectDrawSurface::BltFast (slot 0x1c) on the surface sub_41ab62 returns: BltFast(surf, s0 x, s1 y, s2 srcSurface,
// s3 srcRect, 0x11 = DDBLTFAST_SRCCOLORKEY | DDBLTFAST_WAIT). Returns BltFast's HRESULT.
export function sub_4378e6(s0, s1, s2, s3) {
    // 0x4378ea..0x4378f5: push 0x11; push dword [ebp+0x14]; push dword [ebp+0x10]; push dword [ebp+0xc]; push dword [ebp+8]
    const ebx = sub_41ab62(G.data_477994);              // 0x4378f8..0x437903: mov ecx, [0x477994]; call 0x41ab62; mov ebx, eax
    // 0x437905..0x437908: push ebx; mov eax, [ebx]; call dword [eax+0x1c] (BltFast)
    return ebx.vt1c(s0, s1, s2, s3, 0x11); // 0x43790d: ret 0x10
}


// Port of sub_4383b0 — PseudoC-result/sub_4383b0.c; ghidra fcn.004383b0.c; disasm 0x4383b0
// stdcall (ret 0x14), 5 slots. Stack sharing (§7a): the five pushes @0x4383b3..0x4383bf are left across
// sub_408dd0 (0 slots) and are consumed by sub_414683 (ret 0x14).
export function sub_4383b0(s0, s1, s2, s3, s4) {
    // 0x4383b3..0x4383bf: push dword [ebp+0x18]; push [ebp+0x14]; push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]
    const eax = sub_408dd0(G.data_477994);              // 0x4383c2..0x4383c8: mov ecx, [0x477994]; call 0x408dd0
    sub_414683(eax, s0, s1, s2, s3, s4);                // 0x4383cd..0x4383cf: mov ecx, eax; call 0x414683 (pops 5 slots)
    return; // eax not set: original returns caller's stale eax (_abi.json: returns none)
}


// ===================================================================================
// RIFF/WAVE file helpers (DirectX SDK wave.c style)
// ===================================================================================

// Port of sub_439830 — PseudoC-result/sub_439830.c; ghidra fcn.00439830.c; disasm 0x439830
// cdecl (plain ret): s0 = file name, s1 = HMMIO* (ref, out), s2 = WAVEFORMATEX** (ref, out), s3 = MMCKINFO* (RIFF
// parent chunk, filled by mmioDescend). WaveOpenFile: opens the file, checks RIFF/WAVE, reads the 'fmt ' chunk
// into a GlobalAlloc'd WAVEFORMATEX (cbExtra + 0x12 bytes) and ascends out of it.
// Returns 0 on success, an MMIO error, or 0xe100 (open failed) / 0xe101 (bad format) / 0xe102 (short read) /
// 0xe000 (alloc failed). On failure the block is freed and *s2 = 0, the file closed and *s1 = 0.
export function sub_439830(s0, s1, s2, s3) {
    const var_28 = zeroInit({}, 'MMCKINFO');            // [ebp-0x28] ckIn MMCKINFO (0x14 bytes, -0x28..-0x15)
    const var_14 = new Uint8Array(0x10);                // [ebp-0x14] PCMWAVEFORMAT (0x10 bytes, filled by mmioRead) (§12c)
    const var_4 = new Uint8Array(2);                    // [ebp-0x4] word cbExtraAlloc (filled by mmioRead @0x43998d) (§12c)
    const esi = s2;                                     // 0x439839: mov esi, dword [ebp+0x10]
    esi.set(0);                                         // 0x43983c..0x43983e: xor ecx, ecx; mov [esi], ecx
    // 0x439840..0x439849: push 0x10000 (MMIO_ALLOCBUF); push ecx (0); push dword [ebp+8]; call [0x401d80] (mmioOpenA)
    let ebx = mmioOpenA(s0, 0, 0x10000);
    let edi;
    // `fail` selects the 0x43985a error tail; otherwise control reaches 0x43987c directly.
    let fail = true;
    if (ebx === 0) {                                    // 0x439851: test ebx, ebx; jne 0x43988a
        edi = 0xe100;                                   // 0x439855: mov edi, 0xe100
    } else {
        // 0x43988a..0x439892: push 0; push 0; push dword [ebp+0x14]; push ebx; call [0x401d94] (mmioDescend)
        edi = mmioDescend(ebx, s3, 0, 0);
        if (edi === 0) {                                // 0x43989a: test edi, edi; jne 0x43985a
            // 0x43989e..0x4398b4: mov ecx, [ebp+0x14]; cmp dword [ecx], 0x46464952 ('RIFF'); jne 0x439956;
            // cmp dword [ecx+8], 0x45564157 ('WAVE'); jne 0x439956
            if ((s3.field_0x0 >>> 0) !== 0x46464952 || (s3.field_0x8 >>> 0) !== 0x45564157) {
                edi = 0xe101;                           // 0x439956: mov edi, 0xe101; jmp 0x43985a
            } else {
                var_28.field_0x0 = 0x20746d66;          // 0x4398ba: mov dword [ebp-0x28], 0x20746d66 ('fmt ')
                // 0x4398c1..0x4398c9: push 0x10 (MMIO_FINDCHUNK); push ecx (s3); lea ecx, [ebp-0x28]; push ecx; push ebx;
                // call [0x401d94] (mmioDescend)
                edi = mmioDescend(ebx, var_28, s3, 0x10);
                if (edi === 0) {                        // 0x4398d1: test edi, edi; jne 0x43985a
                    if ((var_28.field_0x4 >>> 0) < 0x10) {  // 0x4398d5: cmp dword [ebp-0x24], 0x10; jb 0x439956 (unsigned)
                        edi = 0xe101;                   // 0x439956: mov edi, 0xe101
                    } else {
                        // 0x4398db..0x4398e2: push 0x10; lea ecx, [ebp-0x14]; push ecx; push ebx; call [0x401d9c] (mmioRead)
                        let eax = mmioRead(ebx, var_14, 0x10);
                        let haveExtra = false;
                        if (eax !== 0x10) {             // 0x4398e8..0x4398ef: mov ecx, 0x10; cmp eax, ecx; jne 0x4399a0
                            edi = 0xe102;               // 0x4399a0: mov edi, 0xe102; jmp 0x43985a
                        } else if (rd16u(var_14, 0) !== 0x1) {  // 0x4398f5: cmp word [ebp-0x14], 1; jne 0x439986
                            // 0x439986..0x43998d: push 2; lea ecx, [ebp-0x4]; push ecx; push ebx; call [0x401d9c] (mmioRead)
                            eax = mmioRead(ebx, var_4, 2);
                            if (eax === 0x2) {          // 0x439993..0x43999a: mov ecx, 2; cmp eax, ecx; je 0x439906
                                haveExtra = true;
                            } else {
                                edi = 0xe102;           // 0x4399a0: mov edi, 0xe102
                            }
                        } else {
                            wr16(var_4, 0, 0);          // 0x439900: mov word [ebp-0x4], 0
                            haveExtra = true;
                        }
                        if (haveExtra) {
                            // 0x439906..0x439910: movzx ecx, word [ebp-0x4]; add ecx, 0x12; push ecx; push 0 (GMEM_FIXED);
                            // call [0x401eec] (GlobalAlloc)
                            // GlobalAlloc host shim (src/host/kernel32.js): GMEM_FIXED (uFlags 0) returns a raw byte
                            // buffer (Uint8Array, §12c), accessed by byte offset by the WAVEFORMATEX readers. On the success
                            // path every byte is written (memmove 0x10 @0x439923, cbSize @0x43992e, mmioRead of the cbSize
                            // extra bytes @0x439948, checked at 0x43994e), so the zero fill is never observed.
                            eax = GlobalAlloc(0, (rd16u(var_4, 0) + 0x12) | 0);
                            esi.set(eax);               // 0x439916: mov [esi], eax
                            if (!eax) {                 // 0x439918: test eax, eax; je 0x43997c
                                edi = 0xe000;           // 0x43997c: mov edi, 0xe000; jmp 0x43985a
                            } else {
                                // 0x43991c..0x439923: push 0x10; lea ecx, [ebp-0x14]; push ecx; push eax; call 0x469380 (memmove)
                                sub_469380(eax, var_14, 0x10);
                                // 0x439928..0x43992e: mov cx, word [ebp-0x4]; mov edx, [esi]; mov word [edx+0x10], cx (cbSize)
                                wr16(esi.get(), 0x10, rd16u(var_4, 0));
                                // 0x439932: add esp, 0xc
                                let ok = true;
                                if (rd16u(var_4, 0) !== 0) {    // 0x439935: cmp word [ebp-0x4], 0; je 0x439960
                                    // 0x43993c..0x439948: movzx ecx, word [ebp-0x4]; push ecx; mov ecx, [esi]; add ecx, 0x12;
                                    // push ecx; push ebx; call [0x401d9c] (mmioRead)
                                    eax = mmioRead(ebx, esi.get().subarray(0x12), rd16u(var_4, 0));
                                    if (eax !== rd16u(var_4, 0)) {  // 0x43994e..0x439954: movzx ecx, word [ebp-0x4]; cmp eax, ecx; je 0x439960
                                        edi = 0xe101;   // 0x439956: mov edi, 0xe101; jmp 0x43985a
                                        ok = false;
                                    }
                                }
                                if (ok) {
                                    // 0x439960..0x439967: push 0; lea ecx, [ebp-0x28]; push ecx; push ebx; call [0x401da4] (mmioAscend)
                                    edi = mmioAscend(ebx, var_28, 0);
                                    if (edi === 0) {    // 0x43996f: test edi, edi; je 0x43987c
                                        fail = false;
                                    }                   // 0x439977: jmp 0x43985a
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    if (fail) {
        // 0x43985a..0x43985e: mov ecx, [esi]; test ecx, ecx; je 0x43986d
        const ecx = esi.get();
        if (ecx) {
            GlobalFree(ecx);                            // 0x439860..0x439861: push ecx; call [0x401ef4] (GlobalFree)
            esi.set(0);                                 // 0x439867: mov dword [esi], 0
        }
        if (ebx) {                                      // 0x43986d: test ebx, ebx; je 0x43987c
            mmioClose(ebx, 0);                          // 0x439871..0x439874: push 0; push ebx; call [0x401da8] (mmioClose)
            ebx = 0;                                    // 0x43987a: xor ebx, ebx
        }
    }
    s1.set(ebx);                                        // 0x43987c..0x43987f: mov ecx, [ebp+0xc]; mov [ecx], ebx
    return edi;                                         // 0x439881: mov eax, edi; 0x439889: ret
}


// Port of sub_4399b0 — PseudoC-result/sub_4399b0.c; ghidra fcn.004399b0.c; disasm 0x4399b0
// cdecl (plain ret): s0 = HMMIO* (ref), s1 = MMCKINFO* (data chunk, out), s2 = MMCKINFO* (RIFF parent chunk).
// WaveStartDataRead: seeks to the parent's data offset + 4 and descends into the 'data' chunk.
// Returns -1 if the seek failed, otherwise mmioDescend's result.
export function sub_4399b0(s0, s1, s2) {
    // 0x4399b4..0x4399c5: push 0 (SEEK_SET); mov eax, [ebp+0x10]; mov ecx, [eax+0xc] (dwDataOffset); add ecx, 4;
    // push ecx; mov ecx, [ebp+8]; push dword [ecx]; call [0x401d90] (mmioSeek)
    let ebx = mmioSeek(s0.get(), (s2.field_0xc + 4) | 0, 0);
    if ((ebx | 0) !== -1) {                             // 0x4399cd: cmp ebx, -1; je 0x4399ee
        s1.field_0x0 = 0x61746164;                      // 0x4399d2..0x4399d5: mov eax, [ebp+0xc]; mov dword [eax], 0x61746164 ('data')
        // 0x4399db..0x4399e6: push 0x10 (MMIO_FINDCHUNK); push dword [ebp+0x10]; push eax; mov eax, [ebp+8];
        // push dword [eax]; call [0x401d94] (mmioDescend)
        ebx = mmioDescend(s0.get(), s1, s2, 0x10);
    }
    return ebx;                                         // 0x4399ee: mov eax, ebx; 0x4399f2: ret
}
