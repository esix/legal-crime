// free_40f126.js — free functions (no owning class per _owners_final.json), batch B_40f126.
// Strict port of: sub_40f126, sub_410f60, sub_4110e9, sub_41142e, sub_4114cb, sub_411594, sub_41194a,
// sub_414ed0, sub_414fd0, sub_415044, sub_416790.
//
// sub_410f60 / sub_4110e9 / sub_41142e / sub_4114cb / sub_411594 / sub_41194a are NOT functions: they are
// switch-case bodies inside sub_410ec3 (0x410ec3..0x411c7c, keyboard handler of CGameScreen), reached only
// through its jump table at 0x4770d4 (`jmp dword ptr [4*ebx + 0x4770d4]` @0x410f59, ebx = key - 0x30, 0..0x44).
// Table contents read from the Capone.EXE image: entries 0..9 = 0x41194a ('0'..'9'), 17/49 = 0x411594
// ('A'/'a'), 23/55 = 0x4114cb ('G'/'g'), 24/56 = 0x410f60 ('H'/'h'), 25/57 = 0x41142e ('I'/'i'),
// 29/61 = 0x4110e9 ('M'/'m'). They use the parent's frame ([ebp-0xa4] = this, [ebp+0x8] = key) and no call,
// vtable slot or code pointer refers to them. _abi.json marks them `fragment_of: ["sub_410ec3"]`, params null
// ("not a function, no ABI"). Their code is ported inline in sub_410ec3 (CGameScreen_part7.js, wave 0 batch 12).
// They are exported here only as throwing stubs so that no "not yet ported" stub is generated for them.
//
// Representations (_conventions.md §12):
//  - [ebp-0x8]/[ebp-0x4] in sub_40f126 is a Win32 SIZE local passed to GetTextExtentPoint32A → zeroInit({}, 'W32_SIZE') (§12d).
//  - The out-param [ebp-0x4] of sub_414fd0 is a localRef (§4); sub_414fd0's s1 is a ref (int32* out-param).
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { localRef, unported } from "../runtime/mem.js";
import { GetTextExtentPoint32A, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { sub_41ab73 } from "./CApp_part2.js";
import { sub_469274, sub_46af0c } from "./crt.js";
import { sub_42fe20 } from "./free_427c28.js";
// </imports>

// Port of sub_40f126 — PseudoC-result/sub_40f126.c; ghidra fcn.0040f126.c; disasm 0x40f126
// __stdcall, ret 0x1c (7 slots): s0 = HDC, s1 = char* text, s2 = x, s3 = y, s4 = max text width,
// s5 = font index (sub_41ab73), s6 = colour index (+100 → TA_CENTER).
// Draws text with a 2-pixel shadow (colour 0x2101010) and then in the colour picked by s6.
// Imports (IAT dwords read from the image, hint/name RVAs resolved): [0x401f60] TextOutA, [0x401f64] SetTextColor,
// [0x401f68] SetTextAlign, [0x401f6c] SetBkMode, [0x401f70] SelectObject, [0x401f74] GetTextExtentPoint32A.
export function sub_40f126(s0, s1, s2, s3, s4, s5, s6) {
    const edi = s0;                                          // 0x40f12f: mov edi, [ebp+0x8]
    let ebx = s4;                                            // 0x40f132: mov ebx, [ebp+0x18]
    if (edi === 0) {                                         // 0x40f135: test edi,edi; je 0x40f24d
        return; // eax not set: original returns caller's stale eax
    }
    const var_18 = SetTextColor(edi, 0x2101010);             // 0x40f13d..0x40f149: push 0x2101010; push edi; call [0x401f64]
    let var_14;
    if (s6 >= 0x64) {                                        // 0x40f14c: cmp [ebp+0x20],0x64; jge 0x40f256 (signed)
        s6 = (s6 + -0x64) | 0;                               // 0x40f256: add dword [ebp+0x20], -0x64
        var_14 = SetTextAlign(edi, 6);                       // 0x40f25a..0x40f263: push 6 (TA_CENTER); push edi; call [0x401f68]
        // 0x40f266: jmp 0x40f162
    } else {
        var_14 = SetTextAlign(edi, 0);                       // 0x40f156..0x40f15f: push 0; push edi; call [0x401f68]
    }
    const var_10 = SetBkMode(edi, 1);                        // 0x40f162..0x40f16b: push 1; push edi; call [0x401f6c]
    // 0x40f16e..0x40f177: push [ebp+0x1c]; mov ecx,[0x477994]; call 0x41ab73 (ret 4)
    let eax = sub_41ab73(G.data_477994, s5);
    const var_c = SelectObject(edi, eax);                    // 0x40f17c..0x40f184: push eax; push edi; call [0x401f70]
    // 0x40f187..0x40f18a: push [ebp+0xc]; call 0x469274 (strlen; arg popped @0x40f198)
    eax = sub_469274(s1);
    let esi = (eax + 1) | 0;                                 // 0x40f18f: lea esi, [eax+0x1]
    // [ebp-0x8] = SIZE.cx, [ebp-0x4] = SIZE.cy (never initialised in the original; GetTextExtentPoint32A writes both)
    const psizl = zeroInit({}, 'W32_SIZE');
    let ecx = (ebx + 0xa) | 0;                               // 0x40f192: lea ecx, [ebx+0xa]
    psizl.field_0x0 = ecx;                                   // 0x40f195: mov [ebp-0x8], ecx
    // 0x40f19b: cmp ecx,ebx; jle 0x40f1a8 (signed); 0x40f19f: cmp esi,0x1; jg 0x40f26b (signed)
    if (ecx > ebx && esi > 1) {
        do {
            esi = (esi - 1) | 0;                             // 0x40f26b: dec esi
            // 0x40f26c..0x40f275: lea ecx,[ebp-0x8]; push ecx; push esi; push [ebp+0xc]; push edi; call [0x401f74]
            GetTextExtentPoint32A(edi, s1, esi, psizl);
            ecx = psizl.field_0x0;                           // 0x40f27b: mov ecx, [ebp-0x8]
            if (ecx <= ebx) break;                           // 0x40f27e: cmp ecx,ebx; jle 0x40f1a8 (signed)
        } while (esi > 1);                                   // 0x40f286: cmp esi,0x1; jg 0x40f26b (signed); 0x40f28b: jmp 0x40f1a8
    }
    // 0x40f1a8..0x40f1bb: push esi; push [ebp+0xc]; push [ebp+0x14]+2; push [ebp+0x10]+2; push edi; call [0x401f60]
    TextOutA(edi, (s2 + 2) | 0, (s3 + 2) | 0, s1, esi);
    ebx = s6;                                                // 0x40f1c1: mov ebx, [ebp+0x20]
    // 0x40f1c4: cmp ebx,0x4; ja 0x40f208 (unsigned); 0x40f1c9: jmp dword ptr [4*ebx + 0x476f7c]
    // Jump table 0x476f7c (image dwords): [0x40f1d0, 0x40f1de, 0x40f208, 0x40f1ec, 0x40f1fa].
    switch (ebx) {
        case 0:                                              // → 0x40f1d0
            SetTextColor(edi, 0x200ff00);                    // 0x40f1d0..0x40f1d6: push 0x200ff00; push edi; call [0x401f64]
            break;                                           // 0x40f1dc: jmp 0x40f214
        case 1:                                              // → 0x40f1de
            SetTextColor(edi, 0x24a4ad6);                    // 0x40f1de..0x40f1e4: push 0x24a4ad6; push edi; call [0x401f64]
            break;                                           // 0x40f1ea: jmp 0x40f214
        case 3:                                              // → 0x40f1ec
            SetTextColor(edi, 0x2c6ef8c);                    // 0x40f1ec..0x40f1f2: push 0x2c6ef8c; push edi; call [0x401f64]
            break;                                           // 0x40f1f8: jmp 0x40f214
        case 4:                                              // → 0x40f1fa
            SetTextColor(edi, 0x2184252);                    // 0x40f1fa..0x40f200: push 0x2184252; push edi; call [0x401f64]
            break;                                           // 0x40f206: jmp 0x40f214
        default:                                             // table entry 2 and every ebx >u 4 → 0x40f208
            SetTextColor(edi, 0x27bf7ff);                    // 0x40f208..0x40f20e: push 0x27bf7ff; push edi; call [0x401f64]
            break;
    }
    // 0x40f214..0x40f21f: push esi; push [ebp+0xc]; push [ebp+0x14]; push [ebp+0x10]; push edi; call [0x401f60]
    TextOutA(edi, s2, s3, s1, esi);
    SetTextColor(edi, var_18);                               // 0x40f225..0x40f229: push [ebp-0x18]; push edi; call [0x401f64]
    SetTextAlign(edi, var_14);                               // 0x40f22f..0x40f233: push [ebp-0x14]; push edi; call [0x401f68]
    SetBkMode(edi, var_10);                                  // 0x40f239..0x40f23d: push [ebp-0x10]; push edi; call [0x401f6c]
    SelectObject(edi, var_c);                                // 0x40f243..0x40f247: push [ebp-0xc]; push edi; call [0x401f70]
    // 0x40f24d..0x40f253: ret 0x1c
    return; // eax not set: original returns caller's stale eax (_abi.json returns "none"; eax = SelectObject result here)
}


// Port of sub_410f60 — PseudoC-result/sub_410f60.c; disasm 0x410f60
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 24/56 ('H'/'h') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_410f60 = unported('sub_410f60'); // fragment of sub_410ec3 (jump-table case), not an entry point


// Port of sub_4110e9 — PseudoC-result/sub_4110e9.c; disasm 0x4110e9
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 29/61 ('M'/'m') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_4110e9 = unported('sub_4110e9'); // fragment of sub_410ec3 (jump-table case), not an entry point


// Port of sub_41142e — PseudoC-result/sub_41142e.c; disasm 0x41142e
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 25/57 ('I'/'i') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_41142e = unported('sub_41142e'); // fragment of sub_410ec3 (jump-table case), not an entry point


// Port of sub_4114cb — PseudoC-result/sub_4114cb.c; disasm 0x4114cb
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 23/55 ('G'/'g') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_4114cb = unported('sub_4114cb'); // fragment of sub_410ec3 (jump-table case), not an entry point


// Port of sub_411594 — PseudoC-result/sub_411594.c; disasm 0x411594
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 17/49 ('A'/'a') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_411594 = unported('sub_411594'); // fragment of sub_410ec3 (jump-table case), not an entry point


// Port of sub_41194a — PseudoC-result/sub_41194a.c; disasm 0x41194a
// Not a function: _abi.json "fragment_of": ["sub_410ec3"]; entries 0..9 ('0'..'9') of the jump table at 0x4770d4
// (dispatch 0x410f59). Its code belongs to sub_410ec3. Kept as a throwing stub.
export const sub_41194a = unported('sub_41194a'); // fragment of sub_410ec3 (jump-table case), not an entry point


// Port of sub_414ed0 — PseudoC-result/sub_414ed0.c; ghidra fcn.00414ed0.c (absent); disasm 0x414ed0
// __thiscall (ecx = CWorld*, loaded from CGameScreen+0x8b4 at all 3 call sites 0x414a42/0x414aa8/0x414ae7).
// Returns the int16 CWorld +0xa in ax; every caller extends it with cwde.
export function sub_414ed0(ecx) {
    const var_4 = ecx;                                       // 0x414ed3: push eax; 0x414ed4: mov [ebp-0x4], ecx
    // 0x414ed7: mov eax, [ebp-0x4]; 0x414eda: mov ax, word ptr [eax+0xa]
    // UNVERIFIED: _abi.json returns "eax" but only ax is written — the upper 16 bits of eax hold the upper half of
    // the `this` pointer (eax = this @0x414ed7); all 3 callers use only ax (cwde @0x414a47/0x414aad/0x414aec).
    return var_4.field_0xa;
    // 0x414ede..0x414ee1: mov esp,ebp; pop ebp; ret
}


// Port of sub_414fd0 — PseudoC-result/sub_414fd0.c; ghidra fcn.00414fd0.c; disasm 0x414fd0
// cdecl (caller cleanup, 2 slots): s0 = input stream (CGameInput*: CWorld+0x4d2 at the only call site 0x43b376),
// s1 = ref to a CCommand* out-param ([ebp-0xc] of sub_43b354). Reads a command type byte from the stream, creates
// the command with sub_42fe20, loads it from the stream, and deletes it again if its slot +0x5c returns 0.
// Returns s0 (eax = ebx @0x41503c).
export function sub_414fd0(s0, s1) {
    // [ebp-0x4]: frame slot created by `push eax` @0x414fd3 (initial value = caller's stale eax).
    // Its initial value (the stale eax) is never observed: s0 is always a CGameInput_Packet (CWorld +0x4d2 is
    // written only at 0x43a302 / 0x43a562 with the result of its ctor sub_405176; no class derives from 0x476514),
    // whose slot +0x18 sub_405012 always stores the low byte (0x405040: mov byte [ecx], al), and sub_42fe20 reads
    // only that byte (0x42fe29: mov bl, byte [ebp+0x8], its only access to the slot). 0 here.
    const var_4 = localRef(0);
    const ebx = s0;                                          // 0x414fd6: mov ebx, [ebp+0x8]
    const esi = s1;                                          // 0x414fd9: mov esi, [ebp+0xc]
    esi.set(0);                                              // 0x414fdc..0x414fde: xor ecx,ecx; mov [esi], ecx
    // 0x414fe0..0x414fe4: mov ecx,ebx; mov edx,[ebx]; call [edx+0x8]
    let eax = ebx.vt8();
    if ((eax & 0xffff) !== 0) {                              // 0x414fe7: test ax,ax; je 0x41503c
        // 0x414fec..0x414ff4: lea ecx,[ebp-0x4]; push ecx; mov ecx,ebx; mov edx,[ebx]; call [edx+0x18]
        ebx.vt18(var_4);
        // 0x414ff7..0x414ffa: push [ebp-0x4]; call 0x42fe20 (cdecl; its slot is popped by add esp,0x4 @0x41501e)
        eax = sub_42fe20(var_4.get());
        esi.set(eax);                                        // 0x414fff: mov [esi], eax
        // 0x415001..0x415005: mov ecx,ebx; mov edx,[ebx]; call [edx]
        eax = ebx.vt0();
        // 0x415007..0x41500c: push eax; mov ecx,[esi]; mov edx,[ecx]; call [edx+0x20]
        let ecx = esi.get();
        ecx.vt20(eax);
        // 0x41500f..0x415014: push ebx; mov ecx,[esi]; mov edx,[ecx]; call [edx+0x48]
        ecx = esi.get();
        ecx.vt48(ebx);
        // 0x415017..0x41501b: mov ecx,ebx; mov edx,[ebx]; call [edx+0x4]
        ebx.vt4();
        // 0x41501e: add esp, 0x4 (pops the sub_42fe20 argument)
        // 0x415021..0x415025: mov ecx,[esi]; mov edx,[ecx]; call [edx+0x5c]
        ecx = esi.get();
        eax = ecx.vt5c();
        if (eax === 0) {                                     // 0x415028: test eax,eax; jne 0x41503c
            sub_46af0c(esi.get());                           // 0x41502c..0x41502e: push [esi]; call 0x46af0c (operator delete)
            esi.set(0);                                      // 0x415033: mov dword [esi], 0x0
            // 0x415039: add esp, 0x4
        }
    }
    return ebx;                                              // 0x41503c: mov eax, ebx; 0x415043: ret
}


// Port of sub_415044 — PseudoC-result/sub_415044.c; ghidra fcn.00415044.c; disasm 0x415044
// cdecl (caller cleanup, 2 slots): s0 = output stream (CGameOutput*: CWorld+0x4ce at the only call site 0x43b2bb),
// s1 = command object (CCommand*, the arg of sub_43b297). Writes the command type and the command to the stream
// if the command's slot +0x50 (type byte) is nonzero. Returns s0 (eax = ebx @0x41507e).
export function sub_415044(s0, s1) {
    const ebx = s0;                                          // 0x415049: mov ebx, [ebp+0x8]
    const esi = s1;                                          // 0x41504c: mov esi, [ebp+0xc]
    // 0x41504f..0x415053: mov ecx,esi; mov edx,[esi]; call [edx+0x50]
    let eax = esi.vt50();
    if ((eax & 0xff) !== 0) {                                // 0x415056: test al,al; je 0x41507e
        // 0x41505a..0x41505e: mov ecx,ebx; mov edx,[ebx]; call [edx]
        ebx.vt0();
        // 0x415060..0x415064: mov ecx,esi; mov edx,[esi]; call [edx+0x50]
        eax = esi.vt50();
        // 0x415067..0x41506c: push eax; mov ecx,ebx; mov edx,[ebx]; call [edx+0x8]
        // (slot +0x50 is al-only for most CCommand classes; the callee, e.g. CGameOutput_Text sub_405400, reads
        // only the low byte: movsx eax, byte [ebp+0x8] @0x405407)
        ebx.vt8(eax);
        // 0x41506f..0x415074: push ebx; mov ecx,esi; mov edx,[esi]; call [edx+0x4c]
        esi.vt4c(ebx);
        // 0x415077..0x41507b: mov ecx,ebx; mov edx,[ebx]; call [edx+0x14]
        ebx.vt14();
    }
    return ebx;                                              // 0x41507e: mov eax, ebx; 0x415083: ret
}


// Port of sub_416790 — PseudoC-result/sub_416790.c; ghidra fcn.00416790.c; disasm 0x416790
// No register or stack inputs (_abi.json params []). Returns the constant 0x3c.
export function sub_416790() {
    return 0x3c;                                             // 0x416793: mov eax, 0x3c; 0x416799: ret
}
