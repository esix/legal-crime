// free_4167a0.js — free functions (no owning class per _owners_final.json), batch B_4167a0.
// Strict port of: sub_4167a0, sub_41883c, sub_418853, sub_418a57, sub_419040, sub_4190a0, sub_4190c0,
// sub_419140, sub_4191a0, sub_4191c0, sub_419210, sub_419251, sub_419290, sub_4192b0, sub_4192e0,
// sub_4192f5, sub_419310, sub_41a648, sub_41a803, sub_41a96c, sub_41a9db, sub_41aa47, sub_41aabb,
// sub_41b2f7, sub_41bd80.
//
// Jump-table fragments (NOT functions; _abi.json "fragment_of", params null, "not a function, no ABI"). Each is a
// switch-case body inside its parent, reached only through the parent's jump table (table dwords read from the
// Capone.EXE image), using the parent's frame. No call, vtable slot or code pointer refers to them. Their code is
// ported inline in the parent; here they are only throwing stubs so that no "not yet ported" stub is generated:
//  - sub_4187d7 (`jmp dword ptr [4*ebx + 0x477960]` @0x418821, ebx = key - 2, 0..8):
//      table = [0x418828, 0x418853, 0x41883c, 0x418af8, 0x4188b1, 0x41883c, 0x418af8, 0x418af8, 0x418a57]
//      → sub_418853 = entry 1, sub_41883c = entries 2 and 5, sub_418a57 = entry 8.
//  - sub_41a7d6 (`jmp dword ptr [4*ebx + 0x478cfc]` @0x41a7fc, ebx = key - 1, 0..4):
//      table = [0x41a96c, 0x41a803, 0x41a9db, 0x41aa47, 0x41aabb] → one entry each.
//  - sub_41adb0 (`jmp dword ptr [4*ebx + 0x478db4]` @0x41b294, ebx = key - 0x21, 0..7):
//      table = [0x41b2f7 ×4, 0x41b29b, 0x41b2b2, 0x41b2c9, 0x41b2e0] → sub_41b2f7 = entries 0..3;
//    (`jmp dword ptr [4*ebx + 0x478df4]` @0x41bd79, ebx = key - 1, 0..0xb):
//      table = [0x41bd80, 0x41bdf0, 0x41c1e7, 0x41be41, 0x41be58, 0x41bf1c, 0x41bf7c, 0x41c046, 0x41bba9 ×3, 0x41c131]
//      → sub_41bd80 = entry 0.
//
// Representations (_conventions.md §4 / §12b):
//  - `return this + N` of an embedded member (char array or nested struct) → the member itself (`arg1.field_0xN`).
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, unported } from "../runtime/mem.js";
import { DestroyWindow, GetTextExtentPoint32A, PostMessageA, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { sub_4194f5 } from "./CApp_part1.js";
import { sub_41ab73 } from "./CApp_part2.js";
import { sub_41adb0 } from "./CApp_part3.js";
import { sub_41c843 } from "./CApp_part4.js";
import { sub_41e080 } from "./CApp_part6.js";
import { sub_414d80, sub_41f3c2 } from "./CList.js";
import { sub_469274, sub_46af0c } from "./crt.js";
// </imports>

// Port of sub_4167a0 — PseudoC-result/sub_4167a0.c; ghidra (no fcn.004167a0.c); disasm 0x4167a0
// __thiscall, ret 8 (2 slots). _abi.json params [ecx, s0, s1] (Q10: no direct call site, ecx read before write).
// s1 is never read. Unreferenced in the binary (no call, no address reference; WorldScheduler.md §"Not refined").
// `this` has an embedded CList at +4; its class is unproven.
export function sub_4167a0(ecx, s0, s1) {
    // 0x4167a5: mov [ebp-4], ecx
    // 0x4167a8..0x4167b1: push dword [ebp+8]; mov ecx,[ebp-4]; add ecx,4; call 0x41f3c2 (ret 4)
    // UNVERIFIED: class of `this` unknown (dead code, no caller); +4 taken as an embedded CList (§4 → field_0x4).
    const ebx = sub_41f3c2(ecx.field_0x4, s0);
    // 0x4167b6..0x4167bc: mov ebx,eax; mov ecx,ebx; mov eax,[ebx]; call dword [eax+0x8]
    // UNVERIFIED: class of the returned item unknown; slot +0x8 called with ecx = item and no stack args.
    return ebx.vt8();                             // 0x4167bf..0x4167c3: ret 0x8 (eax = virtual call result)
}

// Port of sub_41883c — PseudoC-result/sub_41883c.c; disasm 0x41883c
// Not a function: _abi.json "fragment_of": ["sub_4187d7"]; entries 2 and 5 of the jump table at 0x477960
// (dispatch 0x418821). Its code belongs to sub_4187d7. Kept as a throwing stub.
export const sub_41883c = unported('sub_41883c'); // fragment of sub_4187d7 (jump-table case), not an entry point

// Port of sub_418853 — PseudoC-result/sub_418853.c; disasm 0x418853
// Not a function: _abi.json "fragment_of": ["sub_4187d7"]; entry 1 of the jump table at 0x477960
// (dispatch 0x418821). Its code belongs to sub_4187d7. Kept as a throwing stub.
export const sub_418853 = unported('sub_418853'); // fragment of sub_4187d7 (jump-table case), not an entry point

// Port of sub_418a57 — PseudoC-result/sub_418a57.c; disasm 0x418a57
// Not a function: _abi.json "fragment_of": ["sub_4187d7"]; entry 8 of the jump table at 0x477960
// (dispatch 0x418821). Its code belongs to sub_4187d7. Kept as a throwing stub.
export const sub_418a57 = unported('sub_418a57'); // fragment of sub_4187d7 (jump-table case), not an entry point

// Port of sub_419040 — PseudoC-result/sub_419040.c; ghidra fcn.00419040.c; disasm 0x419040
// __thiscall (ecx = a CList), plain ret. Returns the sign-extended count.
// X5 choice: CList-typed. ecx goes unchanged to the CList count getter sub_414d80. Every caller passes the address of a
// CObjList444920 (CJoinGameScreen+0xfc @0x417cc3; CNewGameScreen+0x480 @0x424a7d/0x424a89/0x424cba/0x424d5a/0x425dc0;
// sub_41f0e0 result = CNewGameScreen+0x480 @0x41e222), whose CList shares that address, so every JS caller passes
// `wrapper.field_0x0`.
export function sub_419040(ecx) {
    // 0x419044..0x41904a: mov [ebp-4], ecx; mov ecx, [ebp-4]; call 0x414d80 (CList count getter, ax)
    const eax = sub_414d80(ecx);
    return (eax << 16) >> 16;                                // 0x41904f: cwde
}

// Port of sub_4190a0 — PseudoC-result/sub_4190a0.c; ghidra fcn.004190a0.c; disasm 0x4190a0
// __thiscall, plain ret. Returns this + 0xc (callers use it as char*: `cmp byte [eax],0` @0x41829a/0x425552;
// CRefItem_48d8c4 +0xc is char[20], Network.md:1406).
export function sub_4190a0(ecx) {
    // 0x4190a4..0x4190aa: mov [ebp-4], ecx; mov eax, [ebp-4]; add eax, 0xc
    return ecx.field_0xc;
}

// Port of sub_4190c0 — PseudoC-result/sub_4190c0.c; ghidra fcn.004190c0.c; disasm 0x4190c0
// __thiscall, plain ret. Returns this + 0x24 (callers use it as char*: `cmp byte [eax],0` @0x4183c4/0x4256ac;
// CRefItem_48d8c4 +0x24 is char[60], Network.md:1408).
export function sub_4190c0(ecx) {
    // 0x4190c4..0x4190ca: mov [ebp-4], ecx; mov eax, [ebp-4]; add eax, 0x24
    return ecx.field_0x24;
}

// Port of sub_419140 — PseudoC-result/sub_419140.c; ghidra fcn.00419140.c; disasm 0x419140
// __thiscall, plain ret. Getter of dword +0xf0.
export function sub_419140(ecx) {
    // 0x419144..0x41914a: mov [ebp-4], ecx; mov eax, [ebp-4]; mov eax, dword [eax+0xf0]
    return ecx.field_0xf0;
}

// Port of sub_4191a0 — PseudoC-result/sub_4191a0.c; ghidra fcn.004191a0.c; disasm 0x4191a0
// __thiscall, plain ret. Getter of dword +0x8.
export function sub_4191a0(ecx) {
    // 0x4191a4..0x4191aa: mov [ebp-4], ecx; mov eax, [ebp-4]; mov eax, dword [eax+0x8]
    return ecx.field_0x8;
}

// Port of sub_4191c0 — PseudoC-result/sub_4191c0.c; ghidra fcn.004191c0.c; disasm 0x4191c0
// __thiscall, plain ret. Returns this + 0xf8 (CRefItem_48d620 +0xf8 is an embedded SOCKADDR_IN, Network.md:1228).
export function sub_4191c0(ecx) {
    // 0x4191c4..0x4191ca: mov [ebp-4], ecx; mov eax, [ebp-4]; add eax, 0xf8
    return ecx.field_0xf8;
}

// Port of sub_419210 — PseudoC-result/sub_419210.c; ghidra fcn.00419210.c; disasm 0x419210
// cdecl (2 slots): s0 = destination char buffer, s1 = source char*. Copies characters up to (not including)
// the first NUL or '\n', writes a terminating NUL and returns the number of characters copied.
export function sub_419210(s0, s1) {
    const esi = s1;                                          // 0x419216: mov esi, [ebp+0xc]
    let edi = 0;                                             // 0x419219: xor edi, edi
    let cl = cbyte(esi, 0);                                  // 0x41921b: mov cl, byte [esi]
    // 0x41921d: test cl,cl; je 0x419226; 0x419221: cmp cl,0xa; jne 0x419234
    if (cl !== 0 && cl !== 0xa) {
        let ebx = 0;                                         // 0x419234: mov ebx, esi (ebx kept as offset from esi)
        for (;;) {
            cl = cbyte(esi, ebx);                            // 0x419236: mov cl, byte [ebx]
            const edx = ebx;                                 // 0x419238..0x41923a: mov edx, ebx; sub edx, esi
            s0[edx] = cl;                                    // 0x41923c..0x41923f: mov eax,[ebp+8]; mov byte [edx+eax], cl
            ebx = (ebx + 1) | 0;                             // 0x419242: inc ebx
            edi = (edi + 1) | 0;                             // 0x419243: inc edi
            cl = cbyte(esi, ebx);                            // 0x419244: mov cl, byte [ebx]
            if (cl === 0) break;                             // 0x419246: test cl,cl; je 0x419226
            if (cl === 0xa) break;                           // 0x41924a: cmp cl,0xa; jne 0x419236; 0x41924f: jmp 0x419226
        }
    }
    s0[edi] = 0;                                             // 0x419226..0x419229: mov eax,[ebp+8]; mov byte [eax+edi], 0
    return edi;                                              // 0x41922d: mov eax, edi
}

// Port of sub_419251 — PseudoC-result/sub_419251.c; ghidra fcn.00419251.c; disasm 0x419251
// cdecl, no params. Destroys and frees the game object G.data_477994, then clears the pointer.
export function sub_419251() {
    if (G.data_477994 !== 0) {                               // 0x419254: cmp dword [0x477994],0; je 0x419289
        if (G.data_477994 !== 0) {                           // 0x41925d: cmp dword [0x477994],0; je 0x41927f
            sub_4194f5(G.data_477994);                       // 0x419266..0x41926c: mov ecx,[0x477994]; call 0x4194f5
            sub_46af0c(G.data_477994);                       // 0x419271..0x41927c: push [0x477994]; call 0x46af0c; add esp,4
        }
        G.data_477994 = 0;                                   // 0x41927f: mov dword [0x477994], 0
    }
    // 0x419289..0x41928a: pop ebp; ret
    return; // eax not set: original returns caller's stale eax (eax = sub_46af0c result / [0x477994] on some paths)
}

// Port of sub_419290 — PseudoC-result/sub_419290.c; ghidra fcn.00419290.c; disasm 0x419290
// cdecl, no params. Returns sub_41e080(G.data_477994), or 0 when there is no game object.
export function sub_419290() {
    if (G.data_477994 !== 0) {                               // 0x419293: cmp dword [0x477994],0; je 0x4192a9
        return sub_41e080(G.data_477994);                    // 0x41929c..0x4192a8: mov ecx,[0x477994]; call 0x41e080; ret
    }
    return 0;                                                // 0x4192a9: xor eax, eax
}

// Port of sub_4192b0 — PseudoC-result/sub_4192b0.c; ghidra (no fcn.004192b0.c); disasm 0x4192b0
// __stdcall, ret 0x10 (4 slots). Window procedure (its address is loaded at 0x419fe4: mov ecx, 0x4192b0).
// Forwards the 4 arguments to sub_41adb0(G.data_477994, ...) when the game object exists, else returns 0.
export function sub_4192b0(s0, s1, s2, s3) {
    let ebx = 0;                                             // 0x4192b4: xor ebx, ebx
    if (G.data_477994 !== ebx) {                             // 0x4192b6: cmp dword [0x477994], ebx; je 0x4192d7
        // 0x4192be..0x4192d0: push [ebp+0x14]; push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; mov ecx,[0x477994]; call 0x41adb0
        ebx = sub_41adb0(G.data_477994, s0, s1, s2, s3);     // 0x4192d5: mov ebx, eax
    }
    return ebx;                                              // 0x4192d7..0x4192db: mov eax, ebx; ret 0x10
}

// Port of sub_4192e0 — PseudoC-result/sub_4192e0.c; ghidra fcn.004192e0.c; disasm 0x4192e0
// cdecl (1 slot): s0 = HWND. Frees the game object, destroys the window, returns 0.
// Import [0x401f88] = DestroyWindow (IAT hint/name RVA 0x1b72 read from the image).
export function sub_4192e0(s0) {
    sub_419251();                                            // 0x4192e3: call 0x419251
    DestroyWindow(s0);                                       // 0x4192e8..0x4192eb: push [ebp+8]; call [0x401f88]
    return 0;                                                // 0x4192f1: xor eax, eax
}

// Port of sub_4192f5 — PseudoC-result/sub_4192f5.c; ghidra (no fcn.004192f5.c); disasm 0x4192f5
// cdecl (3 slots). CWorld +0x17a notification callback `fn(ctx, a, b)` (WorldScheduler.md:167; stored at
// 0x41c0b3 / 0x41e2c2 / 0x41e42d / 0x41e663). When the low word of s2 is 0x400, calls sub_41c843(ctx).
export function sub_4192f5(s0, s1, s2) {
    if ((s2 & 0xffff) === 0x400) {                           // 0x4192f8: cmp word [ebp+0x10], 0x400; jne 0x419308
        sub_41c843(s0);                                      // 0x419300..0x419303: mov ecx, [ebp+8]; call 0x41c843
    }
    // 0x419308..0x419309: pop ebp; ret
    return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax = sub_41c843 result on the 0x400 path)
}

// Port of sub_419310 — PseudoC-result/sub_419310.c; ghidra (no fcn.00419310.c); disasm 0x419310
// cdecl (3 slots). CWorld +0x17a notification callback (stored at 0x41c87f; WorldScheduler.md:167).
// Unless the low word of s2 is 0x800, posts message 0x3e9 to the window G.data_477998 with
// wParam = (int16)s2 sign-extended and lParam = s1.
// Import [0x401fb8] = PostMessageA (IAT hint/name RVA 0x1c2e read from the image).
// _abi.json returns "ax-only".
export function sub_419310(s0, s1, s2) {
    const ax = s2 & 0xffff;                                  // 0x419313: mov ax, word [ebp+0x10]
    if (ax !== 0x800) {                                      // 0x419317: cmp ax, 0x800; je 0x419335
        // 0x41931d..0x41932f: push [ebp+0xc]; movsx ecx,ax; push ecx; push 0x3e9; push [0x477998]; call [0x401fb8]
        const eax = PostMessageA(G.data_477998, 0x3e9, (ax << 16) >> 16, s1);
        // UNVERIFIED: on this path ax holds the low word of PostMessageA's result (no caller uses it).
        return eax & 0xffff;                                 // 0x419335..0x419336: pop ebp; ret
    }
    return ax;                                               // 0x419335..0x419336: pop ebp; ret (ax = s2 low word)
}

// Port of sub_41a648 — PseudoC-result/sub_41a648.c; ghidra fcn.0041a648.c; disasm 0x41a648
// __stdcall, ret 0x1c (7 slots): s0 = HDC, s1 = char* text, s2 = x, s3 = y, s4 = max text width,
// s5 = font index (+100 → TA_CENTER, +200 → TA_RIGHT), s6 = colour index (5 → no shadow).
// Draws text with a 2-pixel shadow (colour 0x2101010, skipped when s6 == 5) and then in the colour picked by s6.
// Imports (IAT, same as sub_40f126): [0x401f60] TextOutA, [0x401f64] SetTextColor, [0x401f68] SetTextAlign,
// [0x401f6c] SetBkMode, [0x401f70] SelectObject, [0x401f74] GetTextExtentPoint32A.
export function sub_41a648(s0, s1, s2, s3, s4, s5, s6) {
    const edi = s0;                                          // 0x41a651: mov edi, [ebp+0x8]
    let ebx = s4;                                            // 0x41a654: mov ebx, [ebp+0x18]
    if (edi === 0) {                                         // 0x41a657: test edi,edi; je 0x41a775
        return; // eax not set: original returns caller's stale eax
    }
    const var_18 = SetTextColor(edi, 0x2101010);             // 0x41a65f..0x41a66b: push 0x2101010; push edi; call [0x401f64]
    let var_14;
    if (s5 >= 0x64) {                                        // 0x41a66e: cmp [ebp+0x1c],0x64; jge 0x41a77e (signed)
        const ecx = 0xc8;                                    // 0x41a77e: mov ecx, 0xc8
        if (s5 < ecx) {                                      // 0x41a783: cmp [ebp+0x1c],ecx; jl 0x41a79c (signed)
            s5 = (s5 + -0x64) | 0;                           // 0x41a79c: add dword [ebp+0x1c], -0x64
            var_14 = SetTextAlign(edi, 6);                   // 0x41a7a0..0x41a7a9: push 6 (TA_CENTER); push edi; call [0x401f68]
            // 0x41a7ac: jmp 0x41a684
        } else {
            s5 = (s5 - ecx) | 0;                             // 0x41a788: sub dword [ebp+0x1c], ecx
            var_14 = SetTextAlign(edi, 2);                   // 0x41a78b..0x41a794: push 2 (TA_RIGHT); push edi; call [0x401f68]
            // 0x41a797: jmp 0x41a684
        }
    } else {
        var_14 = SetTextAlign(edi, 0);                       // 0x41a678..0x41a681: push 0; push edi; call [0x401f68]
    }
    const var_10 = SetBkMode(edi, 1);                        // 0x41a684..0x41a68d: push 1; push edi; call [0x401f6c]
    // 0x41a690..0x41a699: push [ebp+0x1c]; mov ecx,[0x477994]; call 0x41ab73 (ret 4)
    let eax = sub_41ab73(G.data_477994, s5);
    const var_c = SelectObject(edi, eax);                    // 0x41a69e..0x41a6a6: push eax; push edi; call [0x401f70]
    // 0x41a6a9..0x41a6ac: push [ebp+0xc]; call 0x469274 (strlen; arg popped @0x41a6ba)
    eax = sub_469274(s1);
    let esi = (eax + 1) | 0;                                 // 0x41a6b1: lea esi, [eax+0x1]
    // [ebp-0x8] = SIZE.cx, [ebp-0x4] = SIZE.cy (cy never initialised in the original; GetTextExtentPoint32A writes both)
    const psizl = zeroInit({}, 'W32_SIZE');
    let ecx = (ebx + 0xa) | 0;                               // 0x41a6b4: lea ecx, [ebx+0xa]
    psizl.field_0x0 = ecx;                                   // 0x41a6b7: mov [ebp-0x8], ecx
    // 0x41a6bd: cmp ecx,ebx; jle 0x41a6ca (signed); 0x41a6c1: cmp esi,0x1; jg 0x41a7b1 (signed)
    if (ecx > ebx && esi > 1) {
        do {
            esi = (esi - 1) | 0;                             // 0x41a7b1: dec esi
            // 0x41a7b2..0x41a7bb: lea ecx,[ebp-0x8]; push ecx; push esi; push [ebp+0xc]; push edi; call [0x401f74]
            GetTextExtentPoint32A(edi, s1, esi, psizl);
            ecx = psizl.field_0x0;                           // 0x41a7c1: mov ecx, [ebp-0x8]
            if (ecx <= ebx) break;                           // 0x41a7c4: cmp ecx,ebx; jle 0x41a6ca (signed)
        } while (esi > 1);                                   // 0x41a7cc: cmp esi,0x1; jg 0x41a7b1 (signed); 0x41a7d1: jmp 0x41a6ca
    }
    if (s6 !== 5) {                                          // 0x41a6ca: cmp dword [ebp+0x20], 0x5; je 0x41a6e9
        // 0x41a6d0..0x41a6e3: push esi; push [ebp+0xc]; push [ebp+0x14]+2; push [ebp+0x10]+2; push edi; call [0x401f60]
        TextOutA(edi, (s2 + 2) | 0, (s3 + 2) | 0, s1, esi);
    }
    ebx = s6;                                                // 0x41a6e9: mov ebx, [ebp+0x20]
    // 0x41a6ec: cmp ebx,0x5; ja 0x41a730 (unsigned); 0x41a6f1: jmp dword ptr [4*ebx + 0x478c78]
    // Jump table 0x478c78 (image dwords): [0x41a6f8, 0x41a706, 0x41a730, 0x41a714, 0x41a722, 0x41a722].
    switch (ebx) {
        case 0:                                              // → 0x41a6f8
            SetTextColor(edi, 0x200ff00);                    // 0x41a6f8..0x41a6fe: push 0x200ff00; push edi; call [0x401f64]
            break;                                           // 0x41a704: jmp 0x41a73c
        case 1:                                              // → 0x41a706
            SetTextColor(edi, 0x20000ff);                    // 0x41a706..0x41a70c: push 0x20000ff; push edi; call [0x401f64]
            break;                                           // 0x41a712: jmp 0x41a73c
        case 3:                                              // → 0x41a714
            SetTextColor(edi, 0x2ff0000);                    // 0x41a714..0x41a71a: push 0x2ff0000; push edi; call [0x401f64]
            break;                                           // 0x41a720: jmp 0x41a73c
        case 4:                                              // → 0x41a722
        case 5:                                              // → 0x41a722
            SetTextColor(edi, 0x2184252);                    // 0x41a722..0x41a728: push 0x2184252; push edi; call [0x401f64]
            break;                                           // 0x41a72e: jmp 0x41a73c
        default:                                             // table entry 2 and every ebx >u 5 → 0x41a730
            SetTextColor(edi, 0x200ffff);                    // 0x41a730..0x41a736: push 0x200ffff; push edi; call [0x401f64]
            break;
    }
    // 0x41a73c..0x41a747: push esi; push [ebp+0xc]; push [ebp+0x14]; push [ebp+0x10]; push edi; call [0x401f60]
    TextOutA(edi, s2, s3, s1, esi);
    SetTextColor(edi, var_18);                               // 0x41a74d..0x41a751: push [ebp-0x18]; push edi; call [0x401f64]
    SetTextAlign(edi, var_14);                               // 0x41a757..0x41a75b: push [ebp-0x14]; push edi; call [0x401f68]
    SetBkMode(edi, var_10);                                  // 0x41a761..0x41a765: push [ebp-0x10]; push edi; call [0x401f6c]
    SelectObject(edi, var_c);                                // 0x41a76b..0x41a76f: push [ebp-0xc]; push edi; call [0x401f70]
    // 0x41a775..0x41a77b: ret 0x1c
    return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax = SelectObject result here)
}

// Port of sub_41a803 — PseudoC-result/sub_41a803.c; disasm 0x41a803
// Not a function: _abi.json "fragment_of": ["sub_41a7d6"]; entry 1 of the jump table at 0x478cfc
// (dispatch 0x41a7fc). Its code belongs to sub_41a7d6. Kept as a throwing stub.
export const sub_41a803 = unported('sub_41a803'); // fragment of sub_41a7d6 (jump-table case), not an entry point

// Port of sub_41a96c — PseudoC-result/sub_41a96c.c; disasm 0x41a96c
// Not a function: _abi.json "fragment_of": ["sub_41a7d6"]; entry 0 of the jump table at 0x478cfc
// (dispatch 0x41a7fc). Its code belongs to sub_41a7d6. Kept as a throwing stub.
export const sub_41a96c = unported('sub_41a96c'); // fragment of sub_41a7d6 (jump-table case), not an entry point

// Port of sub_41a9db — PseudoC-result/sub_41a9db.c; disasm 0x41a9db
// Not a function: _abi.json "fragment_of": ["sub_41a7d6"]; entry 2 of the jump table at 0x478cfc
// (dispatch 0x41a7fc). Its code belongs to sub_41a7d6. Kept as a throwing stub.
export const sub_41a9db = unported('sub_41a9db'); // fragment of sub_41a7d6 (jump-table case), not an entry point

// Port of sub_41aa47 — PseudoC-result/sub_41aa47.c; disasm 0x41aa47
// Not a function: _abi.json "fragment_of": ["sub_41a7d6"]; entry 3 of the jump table at 0x478cfc
// (dispatch 0x41a7fc). Its code belongs to sub_41a7d6. Kept as a throwing stub.
export const sub_41aa47 = unported('sub_41aa47'); // fragment of sub_41a7d6 (jump-table case), not an entry point

// Port of sub_41aabb — PseudoC-result/sub_41aabb.c; disasm 0x41aabb
// Not a function: _abi.json "fragment_of": ["sub_41a7d6"]; entry 4 of the jump table at 0x478cfc
// (dispatch 0x41a7fc). Its code belongs to sub_41a7d6. Kept as a throwing stub.
export const sub_41aabb = unported('sub_41aabb'); // fragment of sub_41a7d6 (jump-table case), not an entry point

// Port of sub_41b2f7 — PseudoC-result/sub_41b2f7.c; disasm 0x41b2f7
// Not a function: _abi.json "fragment_of": ["sub_41adb0"]; entries 0..3 of the jump table at 0x478db4
// (dispatch 0x41b294). Its code belongs to sub_41adb0. Kept as a throwing stub.
export const sub_41b2f7 = unported('sub_41b2f7'); // fragment of sub_41adb0 (jump-table case), not an entry point

// Port of sub_41bd80 — PseudoC-result/sub_41bd80.c; disasm 0x41bd80
// Not a function: _abi.json "fragment_of": ["sub_41adb0"]; entry 0 of the jump table at 0x478df4
// (dispatch 0x41bd79). Its code belongs to sub_41adb0. Kept as a throwing stub.
export const sub_41bd80 = unported('sub_41bd80'); // fragment of sub_41adb0 (jump-table case), not an entry point
