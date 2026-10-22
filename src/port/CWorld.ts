// CWorld — vtable 0x48d2f0, size 0x50c (docs/specs/structs/WorldScheduler.md §A, §B).
// Part 1: accessors, ctors, dtor, map grid and object table.
//
// Representation of the raw buffers (WorldScheduler.md §B; they are not classes in _layouts.json),
// _conventions.md §12c (a raw `operator new` buffer is never a {}; no call to the sub_46a378 shim):
//   field_0xe   -> grid row table (B.1), new(H*4): a JS Array of H pointers (elements 0 = NULL until
//                  written). Pointers cannot be stored in a typed array, so it is an Array (§12b "scalar
//                  array stored as Array"); element i (C table + 4*i) is field_0xe[i].
//   row         -> (B.2), new(W*2): Uint16Array(W) of object ids (0xea60 = empty); only ever accessed
//                  as words (0x43a982 write, 0x43ab18 read).
//   field_0x12  -> object table (B.3), new(0x3a980): a JS Array of 0xea60 object pointers. The original
//                  does not initialise it (B.3); decision X2 makes new memory zero (NULL).
//
// CWorld — vtable 0x48d2f0, size 0x50c (docs/specs/structs/WorldScheduler.md §A).
// Part 2: object removal, scheduler tick, per-category lists, random name picks, ready flags,
// notification callback, command issue/receive, player-counter controls.
//
// field_0x1a is the embedded CObList[0x10] array (stride 0x14, _layouts.json CWorld 0x1a): the C
// expression `this + 0x1a + k*0x14` is the element object arg1.field_0x1a[k] (_conventions.md §4/§7b).
// field_0x15a is the CScheduler / CScheduler10 pointer; [ebx] with ebx = &this->field_0x15a re-reads
// the field, so it is written arg1.field_0x15a at every use.
// field_0x17a is a code pointer (cdecl fn(ctx, a, b)) stored as its VA and called with callAddr (§4).
//
// CWorld — vtable 0x48d2f0, size 0x50c (docs/specs/structs/WorldScheduler.md §A, §B).
// Part 3: object removal / end-of-game messages, spiral cell searches, start positions, map bounds,
// per-category levels (+0x4f2), game time (+0x166) and local-player (+0x162) accessors.
//
// Packed coordinates (WorldScheduler.md §B.2): one dword, low int16 = x (column), high int16 = y (row);
// built with pack16(x, y) and read with lo16s / hi16s.
//
// CWorld — vtable 0x48d2f0, size 0x50c (docs/specs/structs/WorldScheduler.md §A, §B).
// Part 4: episode result check (sub_43c1b2), episode load (sub_43c2b1, vtable slot +0x0) and the
// dtor of the embedded CObList[0x10] array at +0x1a (sub_43c300).
// <imports>
import { callAddr } from "../runtime/fnreg.js";
import { G } from "../runtime/globals.js";
import { ro_f32, ro_i32, ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { hi16s, i16, i8, idiv32, irem32, lo16s, lo16u, localRef, pack16, setHi16, setLo16, u16, ugt } from "../runtime/mem.js";
import { fromDouble, fromInt32, toFloat32 } from "../runtime/x87.js";
import { sub_402cb0, sub_403430, sub_4208f0, sub_420a90, sub_429870 } from "./CPtr.js";
import { sub_467000 } from "./CStringTable.js";
import { setClass, sub_404352, sub_4047e2, sub_4049e0, sub_404a80, sub_405176, sub_4053d4, sub_416a97, sub_416f10, sub_4175e0, sub_417600, sub_420940, sub_429620, sub_436f80, sub_43c320, sub_43c340 } from "./classes.ts";
import { sub_469380, sub_46956c, sub_46a378, sub_46af0c, sub_46afb4, sub_46b7c4, sub_46b8e8, sub_46c310, sub_46ca33, sub_46ca50 } from "./crt.js";
import { sub_408a70, sub_408b87, sub_408b92, sub_408ca0, sub_408d10 } from "./free_407e51.js";
import { sub_414fd0, sub_415044, sub_416790 } from "./free_40f126.js";
import { sub_437280 } from "./free_433b20.js";
import { sub_43af56, sub_43afa5 } from "./free_4399f3.js";
import { sub_4670a5, sub_468006 } from "./free_4670a5.js";
// </imports>

// Port of sub_404b50 — PseudoC-result/sub_404b50.c; ghidra fcn.00404b50.c; disasm 0x404b50
// thiscall (this, s0), ret 4 (0x404b66). Stores s0 into +0x4ea.
export function sub_404b50(arg1: any, arg2: any) {
    arg1.field_0x4ea = arg2 | 0;        // 0x404b57..0x404b5d: mov eax, [ebp+8]; mov [ecx+0x4ea], eax
    return arg2;                        // eax = s0 (0x404b57), not changed afterwards
}

// Port of sub_404b70 — PseudoC-result/sub_404b70.c; ghidra fcn.00404b70.c; disasm 0x404b70
// thiscall (this, s0), ret 4 (0x404b86). Stores s0 into +0x4fe.
export function sub_404b70(arg1: any, arg2: any) {
    arg1.field_0x4fe = arg2 | 0;        // 0x404b77..0x404b7d: mov eax, [ebp+8]; mov [ecx+0x4fe], eax
    return arg2;                        // eax = s0 (0x404b77), not changed afterwards
}

// Port of sub_404c00 — PseudoC-result/sub_404c00.c; ghidra fcn.00404c00.c; disasm 0x404c00
// thiscall (this), ret (0x404c14). Returns word +0x18a in ax (ax-only).
export function sub_404c00(arg1: any) {
    // 0x404c0a: mov ax, word [eax+0x18a]. Upper eax bits = this pointer's upper half (stale);
    // only ax is the computed value (_conventions.md §7a ax-only).
    return arg1.field_0x18a;
}

// Port of sub_404c20 — PseudoC-result/sub_404c20.c; ghidra fcn.00404c20.c; disasm 0x404c20
// thiscall (this), ret (0x404c33). Returns dword +0x4fe.
export function sub_404c20(arg1: any) {
    return arg1.field_0x4fe;            // 0x404c2a: mov eax, [eax+0x4fe]
}

// Port of sub_404c40 — PseudoC-result/sub_404c40.c; ghidra fcn.00404c40.c; disasm 0x404c40
// thiscall (this, s0), ret 4 (0x404c56). Stores the pointer s0 into +0x162 (local player object).
export function sub_404c40(arg1: any, arg2: any) {
    arg1.field_0x162 = arg2;            // 0x404c47..0x404c4d: mov eax, [ebp+8]; mov [ecx+0x162], eax
    return arg2;                        // eax = s0 (0x404c47), not changed afterwards
}

// Port of sub_404c80 — PseudoC-result/sub_404c80.c; ghidra fcn.00404c80.c; disasm 0x404c80
// thiscall (this), ret (0x404c93). Returns dword +0x196.
export function sub_404c80(arg1: any) {
    return arg1.field_0x196;            // 0x404c8a: mov eax, [eax+0x196]
}

// Port of sub_414ba0 — PseudoC-result/sub_414ba0.c; ghidra fcn.00414ba0.c; disasm 0x414ba0
// thiscall (this), ret (0x414bb3). Returns byte +0x1a6 in al (al-only).
export function sub_414ba0(arg1: any) {
    // 0x414baa: mov al, byte [eax+0x1a6]. Upper eax bits = this pointer's upper bytes (stale);
    // only al is the computed value (_conventions.md §7a al-only).
    return arg1.field_0x1a6;
}

// Port of sub_414cb0 — PseudoC-result/sub_414cb0.c; ghidra fcn.00414cb0.c; disasm 0x414cb0
// thiscall (this, s0 = index (read as word), s1 = float32), ret 8 (0x414ccb).
export function sub_414cb0(arg1: any, arg2: any, arg3: any) {
    const st0 = fromDouble(arg3);       // 0x414cb7: fld dword [ebp+0xc] (s1 holds a float32 value; exact, §12a)
    // 0x414cba: movsx eax, word [ebp+8]; 0x414cc1: fstp dword [ecx + 4*eax + 0x4d6]
    arg1.field_0x4d6[i16(arg2)] = toFloat32(st0);
    // eax = movsx index (0x414cba); no caller uses it
    return i16(arg2);
}

// Port of sub_414cd0 — PseudoC-result/sub_414cd0.c; ghidra fcn.00414cd0.c; disasm 0x414cd0
// thiscall (this), ret (0x414ce1). Returns word +0x6 (map width W) in ax (ax-only).
export function sub_414cd0(arg1: any) {
    return arg1.field_0x6;              // 0x414cda: mov ax, word [eax+0x6] (upper eax bits stale)
}

// Port of sub_414cf0 — PseudoC-result/sub_414cf0.c; ghidra fcn.00414cf0.c; disasm 0x414cf0
// thiscall (this), ret (0x414d01). Returns word +0x8 (map height H) in ax (ax-only).
export function sub_414cf0(arg1: any) {
    return arg1.field_0x8;              // 0x414cfa: mov ax, word [eax+0x8] (upper eax bits stale)
}

// Port of sub_414da0 — PseudoC-result/sub_414da0.c; ghidra fcn.00414da0.c; disasm 0x414da0
// thiscall (this), ret (0x414db3). Returns dword +0x186.
export function sub_414da0(arg1: any) {
    return arg1.field_0x186;            // 0x414daa: mov eax, [eax+0x186]
}

// Port of sub_414de0 — PseudoC-result/sub_414de0.c; ghidra fcn.00414de0.c; disasm 0x414de0
// thiscall (this, s0 = float* out, s1 = index (read as word)), ret 8 (0x414dfd).
// The callers pass the address of a stack float (e.g. 0x40c3d2 `lea ecx,[ebp-0x58]; push ecx`) and
// then `fld dword [eax]`: s0 is a ref (_conventions.md §4) and the function returns it.
export function sub_414de0(arg1: any, arg2: any, arg3: any) {
    // 0x414de7: movsx eax, word [ebp+0xc]; 0x414dee: fld dword [ecx + 4*eax + 0x4d6]
    const st0 = fromDouble(arg1.field_0x4d6[i16(arg3)]);
    // 0x414df5: mov eax, [ebp+8]; 0x414df8: fstp dword [eax]
    arg2.set(toFloat32(st0));
    return arg2;                        // eax = s0 (0x414df5)
}

// Port of sub_41f140 — PseudoC-result/sub_41f140.c; ghidra fcn.0041f140.c; disasm 0x41f140
// thiscall (this), ret (0x41f153). Returns dword +0x4ee.
export function sub_41f140(arg1: any) {
    return arg1.field_0x4ee;            // 0x41f14a: mov eax, [eax+0x4ee]
}

// Port of sub_437260 — PseudoC-result/sub_437260.c; ghidra fcn.00437260.c; disasm 0x437260
// thiscall (this), ret (0x437273). Returns dword +0x16a.
export function sub_437260(arg1: any) {
    return arg1.field_0x16a;            // 0x43726a: mov eax, [eax+0x16a]
}

// Port of sub_438540 — PseudoC-result/sub_438540.c; ghidra fcn.00438540.c; disasm 0x438540
// thiscall (this), ret (0x438552). Returns &this->field_0x4d6 (the embedded float[5] array).
export function sub_438540(arg1: any) {
    return arg1.field_0x4d6;            // 0x438547..0x43854a: mov eax, this; add eax, 0x4d6 (§4: pointer to embedded array)
}

// Port of sub_43a100 — PseudoC-result/sub_43a100.c; ghidra fcn.0043a100.c; disasm 0x43a100
// CWorld ctor A (thiscall (this, s0), ret 4 at 0x43a362). Alloc site 0x41e296 in sub_41e140.
export function sub_43a100(arg1: any, arg2: any) {
    // [ebp-0x14], [ebp-0x10], [ebp-0xc] stack CPtr temporaries (decision X2 / X3)
    const var_14 = zeroInit({}, 'CPtr');
    const var_10 = zeroInit({}, 'CPtr');
    const var_c = zeroInit({}, 'CPtr');
    // 0x43a10b..0x43a11a: push 0; push 0x414bc0; push 0x10; push 0x14; push &this[0x1a]; call sub_46b8e8
    // (cdecl; its 0x14 bytes are popped later at 0x43a1d1). 16 CObList, ctor sub_414bc0, no dtor.
    sub_46b8e8(arg1.field_0x1a, 0x14, 0x10, 0x414bc0, 0);
    sub_4208f0(arg1.field_0x166);       // 0x43a11f..0x43a125: lea ecx, [ebx+0x166]; call sub_4208f0
    setClass(arg1, CWorld);            // 0x43a12a: mov dword [ebx], 0x48d2f0
    arg1.field_0xe = 0;                 // 0x43a130
    arg1.field_0x12 = 0;                // 0x43a137
    arg1.field_0x16 = 0;                // 0x43a13e: mov word [ebx+0x16], 0
    arg1.field_0x17e = 0;               // 0x43a144
    arg1.field_0x17a = 0;               // 0x43a14e
    // 0x43a158..0x43a15d: push 0; lea ecx, [ebp-0x14]; call sub_402cb0
    const eax_1 = sub_402cb0(var_14, 0);
    // 0x43a162..0x43a16e: push dword [eax]; lea ecx, [ebp-0x10]; push ecx; lea ecx, [ebx+0x166]; call sub_420a90
    sub_420a90(arg1.field_0x166, var_10, eax_1.field_0x0);
    arg1.field_0x16a = 0x3e8;           // 0x43a173: mov dword [ebx+0x16a], 0x3e8
    arg1.field_0x182 = 0;               // 0x43a17d..0x43a17f: xor ecx, ecx; mov [ebx+0x182], ecx
    arg1.field_0x16e = 0;               // 0x43a185
    arg1.field_0x19a = 0;               // 0x43a18b
    arg1.field_0x19e = 0;               // 0x43a191
    arg1.field_0x1a2 = 0;               // 0x43a197
    arg1.field_0x4ee = 0;               // 0x43a19d
    arg1.field_0x186 = 1;               // 0x43a1a3..0x43a1a8: mov edx, 1; mov [ebx+0x186], edx
    arg1.field_0x4fe = 0;               // 0x43a1ae
    arg1.field_0x502 = -1;              // 0x43a1b4: mov byte [ebx+0x502], -1 (int8)
    arg1.field_0x506 = 1;               // 0x43a1bb: mov [ebx+0x506], edx
    arg1.field_0x4ca = 1;               // 0x43a1c1: mov word [ebx+0x4ca], dx
    arg1.field_0x50a = 0;               // 0x43a1c8: mov word [ebx+0x50a], cx
    let si: any = 0;                         // 0x43a1cf: mov esi, ecx (0); 0x43a1d1: add esp, 0x14
    do {
        // 0x43a1d4..0x43a1d9: fldz; movsx ecx, si; fstp dword [ebx + 4*ecx + 0x4d6]
        arg1.field_0x4d6[si] = toFloat32(fromInt32(0));
        si = i16(si + 1);               // 0x43a1e0: inc si
    } while (u16(si) < 5);              // 0x43a1e2..0x43a1e6: cmp si, 5; jb (unsigned)
    // 0x43a1e8..0x43a1ee: fld dword [0x48d258] (100.0f, reko line 6681); fstp dword [ebx+0x4d6]
    arg1.field_0x4d6[0] = toFloat32(fromDouble(ro_f32(0x48d258)));
    let cx: any = 0;                         // 0x43a1f4: xor ecx, ecx
    do {
        arg1.field_0x4f2[cx] = 0;       // 0x43a1f6..0x43a1f9: movsx eax, cx; mov word [ebx + 2*eax + 0x4f2], 0
        cx = i16(cx + 1);               // 0x43a203: inc cx
    } while (u16(cx) < 6);              // 0x43a205..0x43a209: cmp cx, 6; jb (unsigned)
    // 0x43a20b..0x43a213: call sub_408d10; test ax, ax; jne 0x43a236
    if (lo16u(sub_408d10()) === 0) {
        let esi: any = zeroInit(sub_46a378(0x28), 'CScheduler');     // 0x43a215..0x43a21f: push 0x28; call operator new; add esp, 4; decision X2 (ctor sub_416a97 = CScheduler)
        if (esi) {                      // 0x43a221..0x43a223: test esi, esi; je 0x43a22e
            esi = sub_416a97(esi);      // 0x43a225..0x43a22c: mov ecx, esi; call sub_416a97; mov esi, eax
        }
        arg1.field_0x15a = esi;         // 0x43a22e
    } else {
        let esi: any = zeroInit(sub_46a378(0x30), 'CScheduler10');     // 0x43a236..0x43a240: push 0x30; call operator new; add esp, 4; decision X2 (ctor sub_416f10 = CScheduler10)
        if (esi) {                      // 0x43a242..0x43a244: test esi, esi; je 0x43a24f
            esi = sub_416f10(esi);      // 0x43a246..0x43a24d: mov ecx, esi; call sub_416f10; mov esi, eax
        }
        arg1.field_0x15a = esi;         // 0x43a24f
    }
    // 0x43a255..0x43a25f: push 0x3a980; call operator new (its push is left on the stack until the
    // `add esp, 4` at 0x43a357); object table, not initialised (WorldScheduler.md §B.3)
    // operator new(0x3a980) @0x43a255: raw buffer of 0xea60 object pointers (§12c), see the file header
    arg1.field_0x12 = new Array(0xea60).fill(0);
    arg1.field_0x162 = 0;               // 0x43a262
    let esi_2: any = zeroInit(sub_46a378(0x20), 'CGameObject_Kind8');       // 0x43a26c..0x43a276: push 0x20; call operator new; add esp, 4; decision X2 (ctor sub_436f80 = CGameObject_Kind8)
    if (esi_2) {                        // 0x43a278..0x43a27a: test esi, esi; je 0x43a286
        esi_2 = sub_436f80(esi_2, arg1);    // 0x43a27c..0x43a284: push ebx; mov ecx, esi; call sub_436f80; mov esi, eax
    }
    arg1.field_0x172 = esi_2;           // 0x43a286
    // 0x43a28c..0x43a291: push 0; lea ecx, [ebp-0xc]; call sub_402cb0
    const eax_2 = sub_402cb0(var_c, 0);
    // 0x43a296..0x43a2a2: push dword [eax]; push 1; push dword [ebx+0x172]; mov ecx, ebx; call sub_43af10 (ret 0xc)
    sub_43af10(arg1, arg1.field_0x172, 1, eax_2.field_0x0);
    // 0x43a2a7..0x43a2af: mov ecx, [ebx+0x15a]; mov edx, [ecx]; call [edx+4] (no stack args)
    arg1.field_0x15a.seekFirstEvent();
    arg1.field_0x18a = 1;               // 0x43a2b2: mov word [ebx+0x18a], 1
    arg1.field_0x1a6 = 0;               // 0x43a2bb: mov byte [ebx+0x1a6], 0
    arg1.field_0x18c = 1;               // 0x43a2c2: mov word [ebx+0x18c], 1
    arg1.field_0x18e = 0;               // 0x43a2cb: mov word [ebx+0x18e], 0
    arg1.field_0x192 = 0;               // 0x43a2d4..0x43a2d6: xor ecx, ecx; mov [ebx+0x192], ecx
    arg1.field_0x196 = 0;               // 0x43a2dc
    let edi: any = zeroInit(sub_46a378(0x114), 'CGameInput_Packet');        // 0x43a2e2..0x43a2ef: push 0x114; call operator new; add esp, 4; decision X2 (ctor sub_405176 = CGameInput_Packet)
    if (edi) {                          // 0x43a2f1..0x43a2f3: test edi, edi; je 0x43a302
        // 0x43a2f5..0x43a300: push dword [ebp+8]; push ebx; mov ecx, edi; call sub_405176; mov edi, eax
        edi = sub_405176(edi, arg1, arg2);
    }
    arg1.field_0x4d2 = edi;             // 0x43a302
    let var_8: any = zeroInit(sub_46a378(0x110), 'CGameOutput_Text');      // 0x43a308..0x43a317: push 0x110; call operator new; add esp, 4; [ebp-8] = eax; decision X2 (ctor sub_4053d4 = CGameOutput_Text)
    if (var_8) {                        // 0x43a315 / 0x43a31a: test eax, eax; je 0x43a329
        // 0x43a31c..0x43a326: push dword [ebp+8]; mov ecx, eax; call sub_4053d4; [ebp-8] = eax
        var_8 = sub_4053d4(var_8, arg2);
    }
    arg1.field_0x4ce = var_8;           // 0x43a329..0x43a32c
    let var_4: any = zeroInit(sub_46a378(0x10), 'CControl_Id50');       // 0x43a332..0x43a33e: push 0x10; call operator new; add esp, 4; [ebp-4] = eax; decision X2 (ctor sub_404a80 = CControl_Id50)
    if (var_4) {                        // 0x43a33c / 0x43a341: test eax, eax; je 0x43a34d
        var_4 = sub_404a80(var_4);      // 0x43a343..0x43a34a: mov ecx, eax; call sub_404a80; [ebp-4] = eax
    }
    // 0x43a34d..0x43a352: push dword [ebp-4]; mov ecx, ebx; call sub_43b297 (ret 4)
    sub_43b297(arg1, var_4);
    // 0x43a357: add esp, 4 (pops the 0x3a980 push of 0x43a255)
    return arg1;                        // 0x43a35a: mov eax, ebx
}

// Port of sub_43a365 — PseudoC-result/sub_43a365.c; ghidra fcn.0043a365.c; disasm 0x43a365
// CWorld ctor B (thiscall (this, s0, s1), ret 8 at 0x43a5a4). s1 is never read (the only caller,
// 0x41e3fe, pushes 0). Alloc site 0x41e3f0 in sub_41e140.
export function sub_43a365(arg1: any, arg2: any, arg3: any) {
    // [ebp-0x10], [ebp-0xc], [ebp-0x8] stack CPtr temporaries (decision X2 / X3)
    const var_10 = zeroInit({}, 'CPtr');
    const var_c = zeroInit({}, 'CPtr');
    const var_8 = zeroInit({}, 'CPtr');
    // 0x43a370..0x43a37f: push 0; push 0x414bc0; push 0x10; push 0x14; push &this[0x1a]; call sub_46b8e8
    // (cdecl; popped at 0x43a436)
    sub_46b8e8(arg1.field_0x1a, 0x14, 0x10, 0x414bc0, 0);
    sub_4208f0(arg1.field_0x166);       // 0x43a384..0x43a38a: lea ecx, [ebx+0x166]; call sub_4208f0
    setClass(arg1, CWorld);            // 0x43a38f: mov dword [ebx], 0x48d2f0
    arg1.field_0xe = 0;                 // 0x43a395
    arg1.field_0x12 = 0;                // 0x43a39c
    arg1.field_0x16 = 0;                // 0x43a3a3: mov word [ebx+0x16], 0
    arg1.field_0x17e = 0;               // 0x43a3a9
    arg1.field_0x17a = 0;               // 0x43a3b3
    // 0x43a3bd..0x43a3c2: push 0; lea ecx, [ebp-0x10]; call sub_402cb0
    const eax_1 = sub_402cb0(var_10, 0);
    // 0x43a3c7..0x43a3d3: push dword [eax]; lea ecx, [ebp-0xc]; push ecx; lea ecx, [ebx+0x166]; call sub_420a90
    sub_420a90(arg1.field_0x166, var_c, eax_1.field_0x0);
    arg1.field_0x16a = 0x3e8;           // 0x43a3d8: mov dword [ebx+0x16a], 0x3e8
    arg1.field_0x182 = 0;               // 0x43a3e2..0x43a3e4: xor ecx, ecx; mov [ebx+0x182], ecx
    arg1.field_0x16e = 0;               // 0x43a3ea
    arg1.field_0x19a = 0;               // 0x43a3f0
    arg1.field_0x19e = 0;               // 0x43a3f6
    arg1.field_0x1a2 = 0;               // 0x43a3fc
    arg1.field_0x4ee = 0;               // 0x43a402
    arg1.field_0x186 = 1;               // 0x43a408..0x43a40d: mov edx, 1; mov [ebx+0x186], edx
    arg1.field_0x4fe = 0;               // 0x43a413
    arg1.field_0x502 = -1;              // 0x43a419: mov byte [ebx+0x502], -1 (int8)
    arg1.field_0x506 = 1;               // 0x43a420: mov [ebx+0x506], edx
    arg1.field_0x4ca = 1;               // 0x43a426: mov word [ebx+0x4ca], dx
    arg1.field_0x50a = 0;               // 0x43a42d: mov word [ebx+0x50a], cx
    let si: any = 0;                         // 0x43a434: mov esi, ecx (0); 0x43a436: add esp, 0x14
    do {
        // 0x43a439..0x43a43e: fldz; movsx ecx, si; fstp dword [ebx + 4*ecx + 0x4d6]
        arg1.field_0x4d6[si] = toFloat32(fromInt32(0));
        si = i16(si + 1);               // 0x43a445: inc si
    } while (u16(si) < 5);              // 0x43a447..0x43a44b: cmp si, 5; jb (unsigned)
    // 0x43a44d..0x43a453: fld dword [0x48d258] (100.0f, reko line 6681); fstp dword [ebx+0x4d6]
    arg1.field_0x4d6[0] = toFloat32(fromDouble(ro_f32(0x48d258)));
    let cx: any = 0;                         // 0x43a459: xor ecx, ecx
    do {
        arg1.field_0x4f2[cx] = 0;       // 0x43a45b..0x43a45e: movsx eax, cx; mov word [ebx + 2*eax + 0x4f2], 0
        cx = i16(cx + 1);               // 0x43a468: inc cx
    } while (u16(cx) < 6);              // 0x43a46a..0x43a46e: cmp cx, 6; jb (unsigned)
    // 0x43a470..0x43a478: call sub_408d10; test ax, ax; jne 0x43a49b
    if (lo16u(sub_408d10()) === 0) {
        let esi: any = zeroInit(sub_46a378(0x28), 'CScheduler');     // 0x43a47a..0x43a484: push 0x28; call operator new; add esp, 4; decision X2 (ctor sub_416a97 = CScheduler)
        if (esi) {                      // 0x43a486..0x43a488: test esi, esi; je 0x43a493
            esi = sub_416a97(esi);      // 0x43a48a..0x43a491: mov ecx, esi; call sub_416a97; mov esi, eax
        }
        arg1.field_0x15a = esi;         // 0x43a493
    } else {
        let esi: any = zeroInit(sub_46a378(0x30), 'CScheduler10');     // 0x43a49b..0x43a4a5: push 0x30; call operator new; add esp, 4; decision X2 (ctor sub_416f10 = CScheduler10)
        if (esi) {                      // 0x43a4a7..0x43a4a9: test esi, esi; je 0x43a4b4
            esi = sub_416f10(esi);      // 0x43a4ab..0x43a4b2: mov ecx, esi; call sub_416f10; mov esi, eax
        }
        arg1.field_0x15a = esi;         // 0x43a4b4
    }
    // 0x43a4ba..0x43a4c4: push 0x3a980; call operator new (its push is left on the stack and is
    // popped by the `add esp, 8` at 0x43a599); object table, not initialised (WorldScheduler.md §B.3)
    // operator new(0x3a980) @0x43a4ba: raw buffer of 0xea60 object pointers (§12c), see the file header
    arg1.field_0x12 = new Array(0xea60).fill(0);
    arg1.field_0x162 = 0;               // 0x43a4c7
    let esi_2: any = zeroInit(sub_46a378(0x20), 'CGameObject_Kind8');       // 0x43a4d1..0x43a4db: push 0x20; call operator new; add esp, 4; decision X2 (ctor sub_436f80 = CGameObject_Kind8)
    if (esi_2) {                        // 0x43a4dd..0x43a4df: test esi, esi; je 0x43a4eb
        esi_2 = sub_436f80(esi_2, arg1);    // 0x43a4e1..0x43a4e9: push ebx; mov ecx, esi; call sub_436f80; mov esi, eax
    }
    arg1.field_0x172 = esi_2;           // 0x43a4eb
    // 0x43a4f1..0x43a4f6: push 0; lea ecx, [ebp-0x8]; call sub_402cb0
    const eax_2 = sub_402cb0(var_8, 0);
    // 0x43a4fb..0x43a507: push dword [eax]; push 1; push dword [ebx+0x172]; mov ecx, ebx; call sub_43af10 (ret 0xc)
    sub_43af10(arg1, arg1.field_0x172, 1, eax_2.field_0x0);
    // 0x43a50c..0x43a514: mov ecx, [ebx+0x15a]; mov edx, [ecx]; call [edx+4] (no stack args)
    arg1.field_0x15a.seekFirstEvent();
    arg1.field_0x18a = 0;               // 0x43a517..0x43a519: xor ecx, ecx; mov word [ebx+0x18a], cx
    arg1.field_0x1a6 = 0;               // 0x43a520: mov byte [ebx+0x1a6], cl
    arg1.field_0x18c = 1;               // 0x43a526: mov word [ebx+0x18c], 1
    arg1.field_0x18e = 0;               // 0x43a52f: mov word [ebx+0x18e], cx
    arg1.field_0x192 = 0;               // 0x43a536
    arg1.field_0x196 = 0;               // 0x43a53c
    let edi: any = zeroInit(sub_46a378(0x114), 'CGameInput_Packet');        // 0x43a542..0x43a54f: push 0x114; call operator new; add esp, 4; decision X2 (ctor sub_405176 = CGameInput_Packet)
    if (edi) {                          // 0x43a551..0x43a553: test edi, edi; je 0x43a562
        // 0x43a555..0x43a560: push dword [ebp+8]; push ebx; mov ecx, edi; call sub_405176; mov edi, eax
        edi = sub_405176(edi, arg1, arg2);
    }
    arg1.field_0x4d2 = edi;             // 0x43a562
    let var_4: any = zeroInit(sub_46a378(0x110), 'CGameOutput_Text');      // 0x43a568..0x43a577: push 0x110; call operator new; add esp, 4; [ebp-4] = eax; decision X2 (ctor sub_4053d4 = CGameOutput_Text)
    if (var_4) {                        // 0x43a575 / 0x43a57a: test eax, eax; je 0x43a589
        // 0x43a57c..0x43a586: push dword [ebp+8]; mov ecx, eax; call sub_4053d4; [ebp-4] = eax
        var_4 = sub_4053d4(var_4, arg2);
    }
    arg1.field_0x4ce = var_4;           // 0x43a589..0x43a58c
    // 0x43a592..0x43a594: push 1; call sub_46c310 (sleep(seconds), crt-library.md; reads only
    // [esp+4] = 1). 0x43a599: add esp, 8 pops this push and the 0x3a980 push of 0x43a4ba.
    sub_46c310(1);
    return arg1;                        // 0x43a59c: mov eax, ebx
}

// Port of sub_43a5a7 — PseudoC-result/sub_43a5a7.c; ghidra fcn.0043a5a7.c; disasm 0x43a5a7
// CWorld ctor C (thiscall (this, s0, s1, s2), ret 0xc at 0x43a7bd). s1 ([ebp+0xc]) is never read.
// Alloc sites 0x41c087 in sub_41bf1c and 0x41e638 in sub_41e590.
export function sub_43a5a7(arg1: any, arg2: any, arg3: any, arg4: any) {
    // [ebp-0xc], [ebp-0x8], [ebp-0x4] stack CPtr temporaries (decision X2 / X3)
    const var_c = zeroInit({}, 'CPtr');
    const var_8 = zeroInit({}, 'CPtr');
    const var_4 = zeroInit({}, 'CPtr');
    // 0x43a5b1..0x43a5c0: push 0; push 0x414bc0; push 0x10; push 0x14; push &this[0x1a]; call sub_46b8e8
    // (cdecl; popped at 0x43a674)
    sub_46b8e8(arg1.field_0x1a, 0x14, 0x10, 0x414bc0, 0);
    sub_4208f0(arg1.field_0x166);       // 0x43a5c5..0x43a5cb: lea ecx, [ebx+0x166]; call sub_4208f0
    setClass(arg1, CWorld);            // 0x43a5d0: mov dword [ebx], 0x48d2f0
    arg1.field_0xe = 0;                 // 0x43a5d6
    arg1.field_0x12 = 0;                // 0x43a5dd
    arg1.field_0x16 = 0;                // 0x43a5e4: mov word [ebx+0x16], 0
    arg1.field_0x17e = 0;               // 0x43a5ea
    arg1.field_0x17a = 0;               // 0x43a5f4
    // 0x43a5fe..0x43a603: push 0; lea ecx, [ebp-0xc]; call sub_402cb0
    const eax_1 = sub_402cb0(var_c, 0);
    // 0x43a608..0x43a614: push dword [eax]; lea ecx, [ebp-0x8]; push ecx; lea ecx, [ebx+0x166]; call sub_420a90
    sub_420a90(arg1.field_0x166, var_8, eax_1.field_0x0);
    arg1.field_0x16a = 0x3e8;           // 0x43a619: mov dword [ebx+0x16a], 0x3e8
    arg1.field_0x182 = arg2 | 0;        // 0x43a623..0x43a626: mov ecx, [ebp+8]; mov [ebx+0x182], ecx
    arg1.field_0x16e = 0;               // 0x43a62c..0x43a62e: xor ecx, ecx; mov [ebx+0x16e], ecx
    arg1.field_0x19a = 0;               // 0x43a634
    arg1.field_0x19e = 0;               // 0x43a63a
    arg1.field_0x1a2 = 0;               // 0x43a640
    arg1.field_0x186 = 1;               // 0x43a646..0x43a64b: mov edx, 1; mov [ebx+0x186], edx
    arg1.field_0x4fe = 0;               // 0x43a651
    arg1.field_0x502 = -1;              // 0x43a657: mov byte [ebx+0x502], -1 (int8)
    arg1.field_0x506 = 1;               // 0x43a65e: mov [ebx+0x506], edx
    arg1.field_0x4ca = 1;               // 0x43a664: mov word [ebx+0x4ca], dx
    arg1.field_0x50a = 0;               // 0x43a66b: mov word [ebx+0x50a], cx
    let si: any = 0;                         // 0x43a672: mov esi, ecx (0); 0x43a674: add esp, 0x14
    do {
        // 0x43a677..0x43a67c: fldz; movsx ecx, si; fstp dword [ebx + 4*ecx + 0x4d6]
        arg1.field_0x4d6[si] = toFloat32(fromInt32(0));
        si = i16(si + 1);               // 0x43a683: inc si
    } while (u16(si) < 5);              // 0x43a685..0x43a689: cmp si, 5; jb (unsigned)
    // 0x43a68b..0x43a691: fld dword [0x48d258] (100.0f, reko line 6681); fstp dword [ebx+0x4d6]
    arg1.field_0x4d6[0] = toFloat32(fromDouble(ro_f32(0x48d258)));
    let cx: any = 0;                         // 0x43a697: xor ecx, ecx
    do {
        arg1.field_0x4f2[cx] = 0;       // 0x43a699..0x43a69c: movsx eax, cx; mov word [ebx + 2*eax + 0x4f2], 0
        cx = i16(cx + 1);               // 0x43a6a6: inc cx
    } while (u16(cx) < 6);              // 0x43a6a8..0x43a6ac: cmp cx, 6; jb (unsigned)
    // 0x43a6ae..0x43a6b6: call sub_408d10; test ax, ax; jne 0x43a6d9
    if (lo16u(sub_408d10()) === 0) {
        let esi: any = zeroInit(sub_46a378(0x28), 'CScheduler');     // 0x43a6b8..0x43a6c2: push 0x28; call operator new; add esp, 4; decision X2 (ctor sub_416a97 = CScheduler)
        if (esi) {                      // 0x43a6c4..0x43a6c6: test esi, esi; je 0x43a6d1
            esi = sub_416a97(esi);      // 0x43a6c8..0x43a6cf: mov ecx, esi; call sub_416a97; mov esi, eax
        }
        arg1.field_0x15a = esi;         // 0x43a6d1
    } else {
        let esi: any = zeroInit(sub_46a378(0x30), 'CScheduler10');     // 0x43a6d9..0x43a6e3: push 0x30; call operator new; add esp, 4; decision X2 (ctor sub_416f10 = CScheduler10)
        if (esi) {                      // 0x43a6e5..0x43a6e7: test esi, esi; je 0x43a6f2
            esi = sub_416f10(esi);      // 0x43a6e9..0x43a6f0: mov ecx, esi; call sub_416f10; mov esi, eax
        }
        arg1.field_0x15a = esi;         // 0x43a6f2
    }
    // 0x43a6f8..0x43a702: push 0x3a980; call operator new (its push is popped by the `add esp, 4`
    // at 0x43a755); object table, not initialised (WorldScheduler.md §B.3)
    // operator new(0x3a980) @0x43a6f8: raw buffer of 0xea60 object pointers (§12c), see the file header
    arg1.field_0x12 = new Array(0xea60).fill(0);
    arg1.field_0x162 = 0;               // 0x43a705
    let esi_2: any = zeroInit(sub_46a378(0x20), 'CGameObject_Kind8');       // 0x43a70f..0x43a719: push 0x20; call operator new; add esp, 4; decision X2 (ctor sub_436f80 = CGameObject_Kind8)
    if (esi_2) {                        // 0x43a71b..0x43a71d: test esi, esi; je 0x43a729
        esi_2 = sub_436f80(esi_2, arg1);    // 0x43a71f..0x43a727: push ebx; mov ecx, esi; call sub_436f80; mov esi, eax
    }
    arg1.field_0x172 = esi_2;           // 0x43a729
    // 0x43a72f..0x43a734: push 0; lea ecx, [ebp-0x4]; call sub_402cb0
    const eax_2 = sub_402cb0(var_4, 0);
    // 0x43a739..0x43a745: push dword [eax]; push 1; push dword [ebx+0x172]; mov ecx, ebx; call sub_43af10 (ret 0xc)
    sub_43af10(arg1, arg1.field_0x172, 1, eax_2.field_0x0);
    // 0x43a74a..0x43a752: mov ecx, [ebx+0x15a]; mov edx, [ecx]; call [edx+4] (no stack args)
    arg1.field_0x15a.seekFirstEvent();
    // 0x43a755: add esp, 4
    if (arg4 === 0) {                   // 0x43a758..0x43a75c: cmp dword [ebp+0x10], 0; jne 0x43a7b6
        arg1.field_0x186 = 0;           // 0x43a75e
        if (arg1.field_0x182 !== 0) {   // 0x43a768..0x43a76f: cmp dword [ebx+0x182], 0; je 0x43a77c
            arg1.field_0x18a = 1;       // 0x43a771: mov word [ebx+0x18a], 1
        } else {
            arg1.field_0x18a = 0;       // 0x43a77c: mov word [ebx+0x18a], 0
        }
        arg1.field_0x1a6 = 0;           // 0x43a785: mov byte [ebx+0x1a6], 0
        arg1.field_0x18c = 1;           // 0x43a78c: mov word [ebx+0x18c], 1
        arg1.field_0x18e = 0;           // 0x43a795: mov word [ebx+0x18e], 0
        arg1.field_0x192 = 0;           // 0x43a79e..0x43a7a0: xor eax, eax; mov [ebx+0x192], eax
        arg1.field_0x196 = 0;           // 0x43a7a6
        arg1.field_0x19e = 1;           // 0x43a7ac: mov dword [ebx+0x19e], 1
    }
    return arg1;                        // 0x43a7b6: mov eax, ebx
}

// Port of sub_43a7c0 — PseudoC-result/sub_43a7c0.c; ghidra fcn.0043a7c0.c; disasm 0x43a7c0
// CWorld dtor, non-deleting (thiscall (this), ret at 0x43a872).
export function sub_43a7c0(arg1: any) {
    setClass(arg1, CWorld);            // 0x43a7cb: mov dword [esi], 0x48d2f0
    let bx: any = 0;                         // 0x43a7d1: xor ebx, ebx
    if (u16(arg1.field_0x16) !== 0) {   // 0x43a7d3..0x43a7d7: cmp word [esi+0x16], bx; je 0x43a7ff
        do {
            // 0x43a7e2..0x43a7ea: movzx ecx, bx; mov edx, [edi] (= [esi+0x12]); push dword [edx+4*ecx];
            // call sub_46af0c (raw operator delete, no virtual dtor; WorldScheduler.md §B.3)
            sub_46af0c(arg1.field_0x12[u16(bx)]);
            bx = i16(bx + 1);           // 0x43a7ef: inc bx; 0x43a7f1: add esp, 4
            // 0x43a7f4..0x43a7fd: mov cx, word [esi+0x16]; cmp cx, bx; ja 0x43a7e2 (unsigned)
        } while (u16(arg1.field_0x16) > u16(bx));
    }
    arg1.field_0x16 = 0;                // 0x43a7ff: mov word [esi+0x16], 0
    const eax = arg1.field_0x12;        // 0x43a805: mov eax, [esi+0x12]
    if (eax) {                          // 0x43a808..0x43a80a: test eax, eax; je 0x43a815
        sub_46af0c(eax);                // 0x43a80c..0x43a812: push eax; call sub_46af0c; add esp, 4
    }
    if (arg1.field_0xe !== 0) {         // 0x43a815..0x43a819: cmp dword [esi+0xe], 0; je 0x43a856
        bx = 0;                         // 0x43a81b: xor ebx, ebx
        if (i16(arg1.field_0x8) > 0) {  // 0x43a81d..0x43a821: cmp word [esi+0x8], bx; jle 0x43a84b (signed)
            do {
                // 0x43a82c..0x43a834: movzx ecx, bx; mov edx, [edi] (= [esi+0xe]); push dword [edx+4*ecx];
                // call sub_46af0c (free one grid row)
                sub_46af0c(arg1.field_0xe[u16(bx)]);
                bx = i16(bx + 1);       // 0x43a839: inc bx; 0x43a83b: add esp, 4
                // 0x43a83e..0x43a849: movzx ecx, bx; movsx edx, word [esi+0x8]; cmp ecx, edx; jl (signed)
            } while (u16(bx) < i16(arg1.field_0x8));
        }
        sub_46af0c(arg1.field_0xe);     // 0x43a84b..0x43a853: push dword [esi+0xe]; call sub_46af0c; add esp, 4
    }
    // 0x43a856..0x43a85c: push dword [esi+0x15a]; call sub_46af0c (plain delete, no virtual dtor;
    // the push is popped by the `add esp, 4` at 0x43a869)
    sub_46af0c(arg1.field_0x15a);
    // 0x43a861..0x43a864: lea ecx, [esi+0x1a]; call sub_43c300 (destroys the 16 embedded CObList).
    // eax is not written after this call, so sub_43c300's eax is what the dtor returns.
    return sub_43c300(arg1.field_0x1a);
}

// Port of sub_43a873 — PseudoC-result/sub_43a873.c; ghidra fcn.0043a873.c; disasm 0x43a873
// thiscall (this, s0 = W (read as word), s1 = H (read as word)), ret 8 (0x43a943).
// Allocates the map grid (WorldScheduler.md §B.1/§B.2) and fills every cell with 0xea60 (empty).
export function sub_43a873(arg1: any, arg2: any, arg3: any) {
    const di = i16(arg3);               // 0x43a87e: mov di, word [ebp+0xc]
    const cx = i16(arg2);               // 0x43a882: mov cx, word [ebp+8]
    arg1.field_0x6 = cx;                // 0x43a886: mov word [ebx+0x6], cx
    arg1.field_0x8 = di;                // 0x43a88a: mov word [ebx+0x8], di
    // 0x43a88e..0x43a896: movsx eax, cx; cdq; sub eax, edx; sar eax; mov word [ebx+0xa], ax
    arg1.field_0xa = i16((cx - (cx >> 31)) >> 1);
    // 0x43a89a..0x43a8a2: movsx eax, di; cdq; sub eax, edx; sar eax; mov word [ebx+0xc], ax
    arg1.field_0xc = i16((di - (di >> 31)) >> 1);
    // 0x43a8a6..0x43a8b2: movsx edx, di; shl edx, 2; push edx; call operator new; mov [ebx+0xe], eax
    // operator new(H*4) @0x43a8ad: raw buffer of H row pointers (§12c), see the file header.
    // UNVERIFIED: a negative H (operator new of a huge unsigned size) is not modelled; new Array throws.
    arg1.field_0xe = new Array(di).fill(0);
    let si: any = 0;                         // 0x43a8b5: xor esi, esi; 0x43a8b7: add esp, 4
    if (di > si) {                      // 0x43a8ba..0x43a8bd: cmp di, si; jle 0x43a8eb (signed)
        const var_10 = (i16(arg2) + i16(arg2)) | 0;  // 0x43a8bf..0x43a8c5: movsx ecx, word [ebp+8]; add ecx, ecx
        do {
            // 0x43a8ce..0x43a8de: push dword [ebp-0x10]; call operator new; movsx ecx, si;
            // mov edx, [[ebp-0xc]] (= [ebx+0xe]); mov [edx+4*ecx], eax
            // operator new(W*2) @0x43a8d1: raw buffer of W uint16 cells (§12c), see the file header.
            // UNVERIFIED: a negative W (operator new of a huge unsigned size) is not modelled; Uint16Array throws.
            arg1.field_0xe[si] = new Uint16Array(var_10 >> 1);
            si = i16(si + 1);           // 0x43a8e1: inc si; 0x43a8e3: add esp, 4
        } while (si < di);              // 0x43a8e6..0x43a8e9: cmp si, di; jl (signed)
    }
    let eax: any = 0;                        // 0x43a8eb: xor eax, eax
    let var_14: any = 0;                     // 0x43a8ed: mov word [ebp-0x14], ax (x, low word of the packed dword)
    if (i16(arg1.field_0x6) > 0) {      // 0x43a8f1..0x43a8f5: cmp word [ebx+0x6], ax; jle 0x43a93d (signed)
        do {
            let var_12: any = 0;             // 0x43a906..0x43a908: xor ecx, ecx; mov word [ebp-0x12], cx (y, high word)
            if (i16(arg1.field_0x8) > 0) {  // 0x43a90c..0x43a90f: cmp word [edi], cx (edi = &+0x8); jle 0x43a92d (signed)
                do {
                    // 0x43a911..0x43a91b: push 0xea60; push dword [ebp-0x14] (= x | y<<16); mov ecx, ebx;
                    // call sub_43a965 (ret 8)
                    eax = sub_43a965(arg1, pack16(var_14, var_12), 0xea60);
                    var_12 = i16(var_12 + 1);   // 0x43a920: inc word [ebp-0x12]
                    // 0x43a924..0x43a92b: mov cx, word [esi] (esi = &+0x8); cmp cx, word [ebp-0x12]; jg (signed)
                } while (i16(arg1.field_0x8) > var_12);
            }
            var_14 = i16(var_14 + 1);   // 0x43a92d: inc word [ebp-0x14]
            // 0x43a931..0x43a93b: mov ecx, [ebp-0x8] (= &+0x6); mov cx, word [ecx]; cmp cx, word [ebp-0x14]; jg (signed)
        } while (i16(arg1.field_0x6) > var_14);
    }
    // eax = 0 (0x43a8eb) or the ax value left by the last sub_43a965 call; no caller uses it (0x4036ae)
    return eax;
}

// Port of sub_43a946 — PseudoC-result/sub_43a946.c; ghidra fcn.0043a946.c; disasm 0x43a946
// thiscall (this), ret (0x43a964).
export function sub_43a946(arg1: any) {
    // 0x43a94c..0x43a954: mov ecx, [ebx+0x172]; mov eax, [ecx]; call [eax+0x24]
    arg1.field_0x172.onAddedToWorld();
    // 0x43a957..0x43a95f: mov ecx, [ebx+0x15a]; mov eax, [ecx]; call [eax+4]
    return arg1.field_0x15a.seekFirstEvent();  // eax = the slot's return value
}

// Port of sub_43a965 — PseudoC-result/sub_43a965.c; ghidra fcn.0043a965.c; disasm 0x43a965
// thiscall (this, s0 = packed x | y<<16, s1 = object id (read as word)), ret 8 (0x43a98a).
// Writes one map cell: row y, column x (WorldScheduler.md §B.2).
export function sub_43a965(arg1: any, arg2: any, arg3: any) {
    const ax = lo16u(arg3);             // 0x43a96d: mov ax, word [ebp+0xc]
    const ecx = lo16s(arg2);            // 0x43a971: movsx ecx, word [ebp+8] (x)
    const edx = hi16s(arg2);            // 0x43a975: movsx edx, word [ebp+0xa] (y)
    // 0x43a979..0x43a982: mov ebx, [this+0xe]; mov edx, [ebx+4*edx]; mov word [edx+2*ecx], ax
    arg1.field_0xe[edx][ecx] = ax;
    // ax-only return (_conventions.md §7a): upper eax bits are the caller's stale eax
    return ax;
}

// Port of sub_43a990 — PseudoC-result/sub_43a990.c; ghidra fcn.0043a990.c; disasm 0x43a990
// thiscall (this, s0 = object), ret 4 (0x43aaf6). Registers the object in the object table, gives it
// the next id and, for kind-1 objects, stamps its id over its map footprint. Returns the id in ax.
export function sub_43a990(arg1: any, arg2: any) {
    // 0x43a99b..0x43a9a1: cmp word [ebx+0x16], 0xea60; jb 0x43a9bc (unsigned)
    if (!(u16(arg1.field_0x16) < 0xea60)) {
        // 0x43a9a3..0x43a9ad: push 0x525; push 0x48d25c ("Maximum number of objects exceeded."); call sub_437280
        sub_437280(0x48d25c, 0x525);
        sub_46ca50(1);                  // 0x43a9b2..0x43a9b4: push 1; call sub_46ca50 (exit); 0x43a9b9: add esp, 0xc
    }
    // 0x43a9bc..0x43a9c4: push dword [ebx+0x16]; mov ecx, [ebp+8]; mov eax, [ecx]; call [eax+4].
    // The dword push also covers the +0x18 gap; per decision X1 it is ported as the 16-bit field.
    arg2.setObjectId(arg1.field_0x16);
    const eax = arg2;                   // 0x43a9c7: mov eax, [ebp+8]
    let ecx: any = arg1.field_0x16;          // 0x43a9ca: mov cx, word [ebx+0x16]
    arg1.field_0x16 = u16(arg1.field_0x16 + 1);     // 0x43a9ce: inc word [ebx+0x16]
    ecx = ecx & 0xffff;                 // 0x43a9d2: and ecx, 0xffff
    arg1.field_0x12[ecx] = eax;         // 0x43a9d8..0x43a9db: mov edx, [ebx+0x12]; mov [edx+4*ecx], eax
    eax.onAddedToWorld();              // 0x43a9de..0x43a9e2: mov ecx, eax; mov edx, [eax]; call [edx+0x24]
    // 0x43a9e5..0x43a9f1: mov ecx, [ebp+8]; mov eax, [ecx]; call [eax+0xc]; cmp ax, 1; jne 0x43aaea
    if (lo16u(arg2.getPlacementKind()) === 1) {
        let esi: any = 0;                    // 0x43a9f7: xor esi, esi
        // 0x43a9f9..0x43aa02: call [vt+0x64]; cwde; mov [ebp-0x28], eax
        const var_28 = lo16s(arg2.getFootprintSize());
        // 0x43aa05..0x43aa0d: call [vt+0x60]; mov [ebp-0x20], eax (packed x | y<<16)
        const var_20 = arg2.getPosition();
        let var_24: any = lo16s(var_20);     // 0x43aa10..0x43aa14: mov cx, word [ebp-0x20]; mov word [ebp-0x24], cx
        const var_1e = hi16s(var_20);   // word [ebp-0x1e] = high word of [ebp-0x20]
        const var_c = var_24;           // 0x43aa18..0x43aa1b: movsx edx, cx; mov [ebp-0xc], edx
        const edx = (var_c - var_28) | 0;   // 0x43aa1e: sub edx, [ebp-0x28]
        if (edx < var_c) {              // 0x43aa21..0x43aa26: mov ecx, [ebp-0xc]; cmp edx, ecx; jge 0x43aacd (signed)
            const var_14 = edx;         // 0x43aa2c: mov [ebp-0x14], edx
            const var_4 = var_1e;       // 0x43aa2f..0x43aa33: movsx ecx, word [ebp-0x1e]; mov [ebp-0x4], ecx
            // 0x43aa36..0x43aa47: sub ecx, [ebp-0x28]; cmp ecx, [ebp-0x4]; mov ecx, 1; jl +2; xor ecx, ecx;
            // mov [ebp-0x10], ecx (signed)
            const var_10 = (((var_4 - var_28) | 0) < var_4) ? 1 : 0;
            do {
                let var_22: any = var_1e;    // 0x43aa4a..0x43aa4e: mov cx, word [ebp-0x1e]; mov word [ebp-0x22], cx
                if (var_10 !== 0) {     // 0x43aa52..0x43aa56: cmp dword [ebp-0x10], 0; je 0x43aabc
                    // 0x43aa58..0x43aa64: var_1c = &+0x16; movsx edx, cx; sub edx, [ebp-0x28]; mov [ebp-0x18], edx
                    const var_18 = (var_1e - var_28) | 0;
                    do {
                        // 0x43aa67..0x43aa6c: push dword [ebp-0x24] (= x | y<<16, var_24 low, var_22 high);
                        // mov ecx, ebx; call sub_43ab00 (ret 4)
                        const ax = sub_43ab00(arg1, pack16(var_24, var_22));
                        if (u16(ax) !== 0xea60) {   // 0x43aa71..0x43aa75: cmp ax, 0xea60; je 0x43aa9c
                            // 0x43aa77..0x43aa7f: push eax; mov ecx, ebx; mov edx, [ebx]; call [edx+4]
                            // (sub_43ab22 reads only the low word); mov edi, eax
                            const edi = arg1.getObjectById(ax);
                            // 0x43aa81..0x43aa8b: mov ecx, edi; mov edx, [edi]; call [edx+0x8c]; mov esi, eax
                            esi = edi.getParentBlock();
                            if (esi) {          // 0x43aa8d..0x43aa8f: test esi, esi; je 0x43aa9c
                                esi.removeOccupant(edi);     // 0x43aa91..0x43aa96: push edi; mov ecx, esi; call [edx+0x84]
                            }
                        }
                        // 0x43aa9c..0x43aaaa: mov ecx, [ebp-0x1c]; mov cx, word [ecx]; dec cx; push ecx;
                        // push dword [ebp-0x24]; mov ecx, ebx; call sub_43a965 (ret 8; it reads only the
                        // low word of the id slot, whose upper half is the stale pointer half of ecx)
                        sub_43a965(arg1, pack16(var_24, var_22), u16(arg1.field_0x16 - 1));
                        var_22 = i16(var_22 - 1);       // 0x43aaaf: dec word [ebp-0x22]
                        // 0x43aab3..0x43aaba: movsx ecx, word [ebp-0x22]; cmp ecx, [ebp-0x18]; jg (signed)
                    } while (var_22 > var_18);
                }
                var_24 = i16(var_24 - 1);       // 0x43aabc: dec word [ebp-0x24]
                // 0x43aac0..0x43aac7: movsx ecx, word [ebp-0x24]; cmp ecx, [ebp-0x14]; jg 0x43aa4a (signed)
            } while (var_24 > var_14);
        }
        // 0x43aacd..0x43aad3: push esi; mov ecx, [ebp+8]; mov edx, [ecx]; call [edx+0x13c]
        arg2.setParentBlock(esi);
        if (esi) {                      // 0x43aad9..0x43aadb: test esi, esi; je 0x43aaea
            esi.addOccupant(arg2);    // 0x43aadd..0x43aae4: push dword [ebp+8]; mov ecx, esi; call [edx+0x80]
        }
    }
    // 0x43aaea..0x43aaee: mov ax, word [ebx+0x16]; dec ax. ax-only return (_conventions.md §7a):
    // the upper eax bits are stale.
    return u16(arg1.field_0x16 - 1);
}

// Port of sub_43ab00 — PseudoC-result/sub_43ab00.c; ghidra fcn.0043ab00.c; disasm 0x43ab00
// thiscall (this, s0 = packed x | y<<16), ret 4 (0x43ab1f). Reads one map cell (object id) in ax.
export function sub_43ab00(arg1: any, arg2: any) {
    const eax = lo16s(arg2);            // 0x43ab07: movsx eax, word [ebp+8] (x)
    const ecx = hi16s(arg2);            // 0x43ab0b: movsx ecx, word [ebp+0xa] (y)
    // 0x43ab0f..0x43ab18: mov edx, [this+0xe]; mov ecx, [edx+4*ecx]; mov ax, word [ecx+2*eax]
    // ax-only return (_conventions.md §7a): the upper eax bits are the sign extension of x.
    return arg1.field_0xe[ecx][eax];
}

// vtable 0x48d2f0
export class CWorld {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_43ab22 — PseudoC-result/sub_43ab22.c; ghidra fcn.0043ab22.c (absent); disasm 0x43ab22
    // CWorld vtable slot +0x4 (0x48d2f4, reko line 6691). thiscall (this, s0 = id (read as word)), ret 4.
    // Object lookup: returns field_0x12[id] if id < field_0x16, else 0.
    /** Return world object for id from the object table, or 0 if out of range */
    getObjectById(id: any): any {
        // 0x43ab2c..0x43ab34: mov cx, word [eax+0x16]; cmp cx, word [ebp+8]; jbe 0x43ab46 (unsigned)
        if (u16(this.field_0x16) > u16(id)) {
            // 0x43ab36..0x43ab3d: movzx ecx, word [ebp+8]; mov eax, [eax+0x12]; mov eax, [eax+4*ecx]
            return this.field_0x12[u16(id)];
        }
        return 0;                           // 0x43ab46: xor eax, eax
    }

    // Port of sub_43c2b1 — PseudoC-result/sub_43c2b1.c; ghidra fcn.0043c2b1.c; disasm 0x43c2b1
    // CWorld vtable slot +0x0 (0x48d2f0). thiscall (this, s0, s1), ret 8 (0x43c2e0); s1 is never read.
    // Clears +0x4ca, stores the episode index (low word of s0) in +0x50a and loads episode file
    // data_48d1f4[ep] (WorldScheduler.md line 95).
    /** Store episode index and load its episode\epN.epi file */
    loadEpisode(episode: any, unused: any): any {
        this.field_0x4ca = 0;                                // 0x43c2b7: mov word [ebx+0x4ca], 0x0
        const ax = lo16s(episode);                               // 0x43c2c0: mov ax, word [ebp+0x8]
        this.field_0x50a = ax;                               // 0x43c2c4: mov word [ebx+0x50a], ax
        const idx = ax;                                     // 0x43c2cb: movsx ecx, ax
        // 0x43c2ce..0x43c2d6: push dword [4*ecx+0x48d1f4]; push ebx; call sub_4670a5; 0x43c2db: add esp, 0x8
        return sub_4670a5(this, ro_u32((0x48d1f4 + idx * 4) | 0)); // eax = sub_4670a5's result (0x43c2de..0x43c2e0)
    }

    vt0(...args: any[]): any { return (this as any).loadEpisode(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).getObjectById(...args); }   // call sites not yet resolved
}

// Port of sub_43ab50 — PseudoC-result/sub_43ab50.c; ghidra fcn.0043ab50.c; disasm 0x43ab50
// thiscall (this, s0 = object), ret 4 (0x43abcd). Removes the object from the object table and from
// the scheduler (WorldScheduler.md §B.3).
export function sub_43ab50(arg1: any, arg2: any) {
    const esi = arg1;                   // 0x43ab56: mov esi, ecx
    const ebx = arg2;                   // 0x43ab58: mov ebx, [ebp+8]
    // 0x43ab5b..0x43ab65: mov ecx, ebx; mov edx, [ebx]; call [edx+0x8]; test ax, ax; je 0x43ab7d
    if (lo16u(ebx.getObjectId()) !== 0) {
        // 0x43ab67..0x43ab6e: mov ecx, ebx; mov edx, [ebx]; call [edx+0x8]; and eax, 0xffff
        const eax = ebx.getObjectId() & 0xffff;
        esi.field_0x12[eax] = 0;        // 0x43ab73..0x43ab76: mov ecx, [esi+0x12]; mov dword [ecx+4*eax], 0
    }
    ebx.onRemovedFromWorld();              // 0x43ab7d..0x43ab81: mov ecx, ebx; mov edx, [ebx]; call [edx+0x28]
    // 0x43ab84..0x43ab8b: mov ecx, ebx; mov edx, [ebx]; call [edx+0xc]; cwde
    const eax_1 = lo16s(ebx.getPlacementKind());
    switch (eax_1) {
        case 1:                         // 0x43ab8c..0x43ab8f: cmp eax, 1; je 0x43abbd
            break;
        case 2: {                       // 0x43ab91..0x43ab94: cmp eax, 2; je 0x43ab9c
            ebx.getHostObject();     // 0x43ab9c..0x43aba0: mov ecx, ebx; mov edx, [ebx]; call [edx+0x12c]
            // 0x43aba6: push ebx (argument of the [edi]+0x84 call below; slot +0x12c takes no stack
            // argument: the first call at 0x43aba0 pushes nothing)
            // 0x43aba7..0x43abb1: mov ecx, ebx; mov edx, [ebx]; call [edx+0x12c]; mov edi, eax
            const edi = ebx.getHostObject();
            edi.removeOccupant(ebx); // 0x43abb3..0x43abb7: mov ecx, edi; mov edx, [edi]; call [edx+0x84] (pops the 0x43aba6 push)
            break;
        }
        case 0:                         // 0x43ab96..0x43ab98: test eax, eax; je 0x43abbd
            break;
        default:                        // 0x43ab9a: jmp 0x43abbd
            break;
    }
    // 0x43abbd..0x43abc6: push ebx; mov ecx, [esi+0x15a]; mov edx, [ecx]; call [edx+0x18]
    // (scheduler slot +0x18: remove every event of this target); eax = its return value
    return esi.field_0x15a.removeEventsFor(ebx);
}

// Port of sub_43abd0 — PseudoC-result/sub_43abd0.c; ghidra fcn.0043abd0.c; disasm 0x43abd0
// thiscall (this, s0 = time budget in ticks), ret 4 (0x43ad03). CWorld tick: dispatches due
// scheduler events (WorldScheduler.md §M) until the GetTickCount budget or the per-tick event budget
// (field_0x506) is exhausted.
export function sub_43abd0(arg1: any, arg2: any) {
    const edi = arg1;                   // 0x43abd9: mov edi, ecx
    let var_20: any = 1;                     // 0x43abdb: mov dword [ebp-0x20], 1
    const al = edi.field_0x502;         // 0x43abe2: mov al, byte [edi+0x502]
    // 0x43abe8..0x43abee: cmp al, byte [edi+0x1a6]; je 0x43ac32
    if ((al & 0xff) !== (edi.field_0x1a6 & 0xff)) {
        if ((al & 0xff) !== 0xff) {     // 0x43abf0..0x43abf2: cmp al, -1; je 0x43abff
            // 0x43abf4..0x43abfc: mov ecx, [edi+0x15a]; mov eax, [ecx]; call [eax+0x10]
            edi.field_0x15a.advanceCursorHour();
        }
        // 0x43abff..0x43ac05: mov cl, byte [edi+0x1a6]; mov byte [edi+0x502], cl
        edi.field_0x502 = i8(edi.field_0x1a6);
        // 0x43ac0b..0x43ac16: mov ecx, [edi+0x15a]; mov edx, [ecx]; call [edx+0xc]; mov ebx, eax
        const ebx = edi.field_0x15a.countPendingEventsInHour();
        // 0x43ac18..0x43ac1f: call sub_408b92; add eax, ebx; dec eax
        const eax_1 = (((sub_408b92() + ebx) | 0) - 1) | 0;
        const ecx_1 = sub_408b92();     // 0x43ac20..0x43ac26: push eax; call sub_408b92; mov ecx, eax; pop eax
        // 0x43ac29..0x43ac2c: cdq; idiv ecx; mov [edi+0x506], eax (signed, truncating)
        edi.field_0x506 = idiv32(eax_1, ecx_1, 0x43ac2a);
    }
    // 0x43ac32..0x43ac3d: mov ecx, [edi+0x15a]; mov eax, [ecx]; call [eax+0xc]; mov [ebp-0x24], eax
    const var_24 = edi.field_0x15a.countPendingEventsInHour();
    // 0x43ac40..0x43ac4f: [ebp-0x8] = &edi->field_0x15a; [ebp-0x4] = &edi->field_0x506 (register
    // caching of field addresses only; every use below re-reads the field)
    // [ebp-0x14], [ebp-0x10]: stack CPtr temporaries (decision X2 / X3)
    const var_14 = zeroInit({}, 'CPtr');
    const var_10 = zeroInit({}, 'CPtr');
    let eax: any = 0;
    do {
        // 0x43ac52..0x43ac5a: call sub_408b87; add eax, [ebp+8]; mov [ebp-0x1c], eax
        const var_1c = (sub_408b87() + arg2) | 0;
        let var_18: any = 1;                 // 0x43ac5d: mov dword [ebp-0x18], 1
        G.data_48d284 = sub_408b87() | 0;   // 0x43ac64..0x43ac69: call sub_408b87; mov [0x48d284], eax
        // 0x43ac6e..0x43ac76: call sub_408b87; cmp eax, [ebp-0x1c]; jl 0x43ad06 (signed)
        if ((sub_408b87() | 0) < var_1c) {
            // 0x43ad06..0x43ad0f: [ebp-0xc] = &edi->field_0x166; ebx = &edi->field_0x15a
            for (;;) {
                // 0x43ad15..0x43ad18: lea ecx, [ebp-0x14]; push ecx (argument of sub_4175e0 below;
                // scheduler slot +0x8 takes no stack argument, _abi.json sub_416b30 / sub_416fc8)
                // 0x43ad19..0x43ad20: mov ecx, [ebx]; mov edx, [ecx]; call [edx+0x8]; mov esi, eax
                const esi = arg1.field_0x15a.getCurrentEvent();
                // 0x43ad22..0x43ad24: mov ecx, esi; call sub_4175e0 (ret 4, pops the 0x43ad18 push)
                const eax_2 = sub_4175e0(esi, var_14);
                // 0x43ad29..0x43ad32: push dword [eax]; lea ecx, [ebp-0x10]; push ecx;
                // mov ecx, [ebp-0xc]; call sub_420a90 (field_0x166 = event time)
                sub_420a90(edi.field_0x166, var_10, eax_2.field_0x0);
                const eax_3 = sub_417600(esi);  // 0x43ad37..0x43ad3e: mov ecx, esi; call sub_417600; push eax
                const ecx_3 = sub_43c320(esi);  // 0x43ad3f..0x43ad41: mov ecx, esi; call sub_43c320
                // 0x43ad46..0x43ad4a: mov ecx, eax; mov edx, [ecx]; call [edx+0x2c] (timer handler(code))
                // sub_417600 sets only ax (0x41760a: mov ax, word [eax+0x10]). The upper half of the dword
                // pushed at 0x43ad3e is the high word of the event pointer esi. Every slot +0x2c handler
                // (_vtables.json) reads only that word, or nothing. Some read it directly; others forward it with
                // `push dword [ebp+8]` to parents that read only the word: sub_423ee0 @0x423f26 and sub_428500
                // @0x4286c3 -> sub_4279e7; sub_429375 @0x4293b8 -> sub_428500; sub_42a535 @0x42a777 ->
                // sub_439620; sub_438490 @0x43852c and sub_462590 @0x4626a3 -> sub_430a58; sub_429c60 @0x429d02
                // -> sub_414f40, which does not read it. The exception is CNetPlayerSlot sub_45ada7: it pushes
                // the full dword (0x45adcc / 0x45ae3b) and leaves it on the stack across sub_45a8b5 (no stack
                // param). Its vt+0x90 sub_45b170 then compares it as a dword (cmp eax, dword [ebp+0xc] @0x45b176).
                // UNVERIFIED: if a CNetPlayerSlot is ever a timer target, the original compares the stale
                // upper 16 bits too.
                const eax_4 = ecx_3.onTimerEvent(eax_3);
                var_18 = eax_4;         // 0x43ad4d..0x43ad4f: test eax, eax; mov [ebp-0x18], eax
                if (eax_4 !== 0) {      // 0x43ad52: je 0x43ad6a
                    // 0x43ad54..0x43ad61: mov ecx, [edi+0x15a]; mov edx, [ecx]; call [edx+0x8];
                    // cmp eax, esi; jne 0x43ad6a
                    if (edi.field_0x15a.getCurrentEvent() === esi) {
                        // 0x43ad63..0x43ad67: mov ecx, [ebx]; mov edx, [ecx]; call [edx+0x14] (delete current event)
                        arg1.field_0x15a.removeCurrentEvent();
                    }
                }
                // 0x43ad6a..0x43ad72: call sub_408b87; cmp eax, [ebp-0x1c]; jge 0x43ac7c (signed)
                if ((sub_408b87() | 0) >= var_1c) {
                    break;
                }
                // 0x43ad78..0x43ad7e: cmp dword [ebp-0x18], 1; je 0x43ad15; jmp 0x43ac7c
                if (var_18 !== 1) {
                    break;
                }
            }
        }
        // 0x43ac7c..0x43ac87: call sub_408b87; sub eax, [0x48d284]; add [0x48d288], eax
        G.data_48d288 = (G.data_48d288 + ((sub_408b87() - G.data_48d284) | 0)) | 0;
        // 0x43ac8d..0x43aca0: call sub_408b87; mov ecx, [0x48d280]; add ecx, 0x44c; cmp eax, ecx; jle 0x43acb6 (signed)
        const eax_5 = sub_408b87() | 0;
        if (eax_5 > ((G.data_48d280 + 0x44c) | 0)) {
            G.data_48d288 = 0;          // 0x43aca2: mov dword [0x48d288], 0
            G.data_48d280 = sub_408b87() | 0;   // 0x43acac..0x43acb1: call sub_408b87; mov [0x48d280], eax
        }
        // 0x43acb6..0x43acc9: mov eax, [ebp-0x8]; mov ecx, [eax]; mov eax, [ecx]; call [eax+0xc];
        // cmp eax, 1; jl 0x43accb (signed); cmp dword [ebp-0x18], 0; jne 0x43acd2
        if (((arg1.field_0x15a.countPendingEventsInHour() | 0) < 1) || var_18 === 0) {
            var_20 = 0;                 // 0x43accb: mov dword [ebp-0x20], 0
        }
        // 0x43acd2..0x43ace3: mov eax, [ebp-0x24]; push eax; mov ecx, [ebp-0x8]; mov ecx, [ecx];
        // mov edx, [ecx]; call [edx+0xc]; mov ecx, eax; pop eax; sub eax, ecx
        const ecx_6 = arg1.field_0x15a.countPendingEventsInHour();
        eax = (var_24 - ecx_6) | 0;
        // 0x43ace5..0x43acea: mov ecx, [ebp-0x4]; cmp eax, [ecx] (= field_0x506); jl 0x43acf3 (signed)
        if (!(eax < (edi.field_0x506 | 0))) {
            var_20 = 0;                 // 0x43acec: mov dword [ebp-0x20], 0
        }
    } while (var_20 !== 0);             // 0x43acf3..0x43acf7: cmp dword [ebp-0x20], 0; jne 0x43ac52
    return eax;                         // eax = the difference computed at 0x43ace3 (unchanged to 0x43ad03)
}

// Port of sub_43ad83 — PseudoC-result/sub_43ad83.c; ghidra fcn.0043ad83.c; disasm 0x43ad83
// No register or stack inputs (_abi.json params []; does not read ecx). Returns rand() / 0x3fff.
export function sub_43ad83() {
    const eax = sub_46afb4();           // 0x43ad86: call sub_46afb4 (rand)
    // 0x43ad8b..0x43ad91: mov ecx, 0x3fff; cdq; idiv ecx (signed, truncating; quotient in eax)
    return (eax / 0x3fff) | 0;
}

// Port of sub_43ae61 — PseudoC-result/sub_43ae61.c; ghidra fcn.0043ae61.c; disasm 0x43ae61
// thiscall (this, s0 = object, s1 = list index k), ret 8 (0x43ae81). Appends the object to list k.
export function sub_43ae61(arg1: any, arg2: any, arg3: any) {
    const var_4 = arg1;                 // 0x43ae65: mov [ebp-0x4], ecx
    // 0x43ae68..0x43ae6b: push dword [ebp+8]; push 8
    // 0x43ae6d..0x43ae76: mov eax, [ebp+0xc]; imul ecx, eax, 0x14; add ecx, [ebp-0x4]; add ecx, 0x1a
    const ecx = var_4.field_0x1a[arg3];
    // 0x43ae79..0x43ae7b: mov eax, [ecx]; call [eax+0x4] (CObList insert, mode 8 = append)
    return ecx.insert(8, arg2);
}

// Port of sub_43ae84 — PseudoC-result/sub_43ae84.c; ghidra fcn.0043ae84.c; disasm 0x43ae84
// thiscall (this, s0 = object, s1 = list index k), ret 8 (0x43aeed). Removes the object from list k.
export function sub_43ae84(arg1: any, arg2: any, arg3: any) {
    const var_c = arg1;                 // 0x43ae8d: mov [ebp-0xc], ecx
    const esi = arg2;                   // 0x43ae90: mov esi, [ebp+8]
    // 0x43ae93..0x43aea5: push 0; push 4; mov ecx, [ebp+0xc]; imul ecx, ecx, 0x14; add ecx, [ebp-0xc];
    // add ecx, 0x1a; mov edx, [ecx]; mov [ebp-0x4], ecx
    const var_4 = var_c.field_0x1a[arg3];
    let ebx: any = var_4.seek(4, 0);   // 0x43aea8..0x43aeaa: call [edx]; mov ebx, eax (op 4: first)
    if (ebx !== esi && ebx !== 0) {     // 0x43aeac..0x43aeb2: cmp ebx, esi; je 0x43aed2; test ebx, ebx; je 0x43aed2
        const edi = var_4;              // 0x43aeb4: mov edi, [ebp-0x4]
        const var_8 = var_4;            // 0x43aeb7..0x43aeba: mov ecx, [ebp-0x4]; mov [ebp-0x8], ecx
        do {
            // 0x43aebd..0x43aec8: push 0; push 5; mov ecx, [ebp-0x8]; mov edx, [edi]; call [edx]; mov ebx, eax (op 5: next)
            ebx = edi.seek(5, 0);  // ecx = var_8 = edi (same CObList)
            // 0x43aeca..0x43aed0: cmp ebx, esi; je 0x43aed2; test ebx, ebx; jne 0x43aebd
        } while (ebx !== esi && ebx !== 0);
    }
    if (ebx !== 0) {                    // 0x43aed2..0x43aed4: test ebx, ebx; je 0x43aee7
        // 0x43aed6..0x43aedf: mov eax, [ebp+0xc]; imul ecx, eax, 0x14; add ecx, [ebp-0xc]; add ecx, 0x1a
        const ecx = var_c.field_0x1a[arg3];
        return ecx.removeCurrent();    // 0x43aee2..0x43aee4: mov eax, [ecx]; call [eax+0xc] (remove cursor)
    }
    return ebx;                         // eax = ebx = 0 (0x43aeaa / 0x43aec8: mov ebx, eax)
}

// Port of sub_43aef0 — PseudoC-result/sub_43aef0.c; ghidra fcn.0043aef0.c; disasm 0x43aef0
// thiscall (this, s0 = list index k), ret 4 (0x43af06). Returns &this->field_0x1a[k] (a CObList).
export function sub_43aef0(arg1: any, arg2: any) {
    const var_4 = arg1;                 // 0x43aef4: mov [ebp-0x4], ecx
    // 0x43aef7..0x43af00: mov eax, [ebp+8]; imul eax, eax, 0x14; add eax, [ebp-0x4]; add eax, 0x1a
    // (pointer to offset 0 of the element struct = the element object, _conventions.md §12b)
    return var_4.field_0x1a[arg2];
}

// Port of sub_43af10 — PseudoC-result/sub_43af10.c; ghidra fcn.0043af10.c; disasm 0x43af10
// thiscall (this, s0 = target, s1 = code, s2 = time), ret 0xc (0x43af31). Schedules an event.
export function sub_43af10(arg1: any, arg2: any, arg3: any, arg4: any) {
    const var_4 = arg1;                 // 0x43af14: mov [ebp-0x4], ecx
    // 0x43af17..0x43af2b: push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; mov eax, [ebp-0x4];
    // mov ecx, [eax+0x15a]; mov eax, [ecx]; call [eax+0x1c]
    return var_4.field_0x15a.scheduleEvent(arg2, arg3, arg4);
}

// Port of sub_43af34 — PseudoC-result/sub_43af34.c; ghidra fcn.0043af34.c; disasm 0x43af34
// thiscall (this, s0 = callback VA, s1 = callback context), ret 8 (0x43af53).
export function sub_43af34(arg1: any, arg2: any, arg3: any) {
    const ecx = arg1;                   // 0x43af38 / 0x43af3e: mov [ebp-0x4], ecx; mov ecx, [ebp-0x4]
    ecx.field_0x17a = arg2;             // 0x43af3b..0x43af41: mov eax, [ebp+8]; mov [ecx+0x17a], eax (code pointer VA)
    ecx.field_0x17e = arg3;             // 0x43af47..0x43af4a: mov eax, [ebp+0xc]; mov [ecx+0x17e], eax
    return arg3;                        // eax = s1 (0x43af47)
}

// Port of sub_43b000 — PseudoC-result/sub_43b000.c; ghidra fcn.0043b000.c; disasm 0x43b000
// thiscall (this, s0 = kind (read as word), s1), ret 8 (0x43b184). Picks a random name string (image
// char* table entry) for kind 1..6 that is not yet used in the matching CWorld list; at most 5 picks
// (the 5th pick is returned untested). Returns the string VA (0 for a kind outside 1..6).
export function sub_43b000(arg1: any, arg2: any, arg3: any) {
    const var_4 = arg1;                 // 0x43b007: mov [ebp-0x4], ecx
    let esi: any = 0;                        // 0x43b00a: xor esi, esi
    let di: any = 5;                         // 0x43b00c: mov edi, 5
    const ebx = (lo16s(arg2) - 1) | 0;  // 0x43b011..0x43b015: movsx ebx, word [ebp+8]; sub ebx, 1
    // 0x43b018..0x43b01a: cmp ebx, edi; ja 0x43b17c (unsigned)
    if (!ugt(ebx, 5)) {
        // 0x43b020: jmp dword [4*ebx + 0x48d294] (jump table, 6 entries, _globals.md: 43b027 43b064
        // 43b0a1 43b0de 43b117 43b14c)
        switch (ro_u32(0x48d294 + Math.imul(ebx, 4))) {
            case 0x43b027:
                for (;;) {
                    // 0x43b027..0x43b034: call sub_46afb4 (rand); mov ecx, 0xc6; cdq; idiv ecx;
                    // mov esi, [4*edx + 0x48c590] (image char* table)
                    esi = ro_u32(0x48c590 + Math.imul((sub_46afb4() % 0xc6) | 0, 4));
                    di = (di - 1) & 0xffff;     // 0x43b03b: dec di
                    if (di === 0) break;        // 0x43b03d: je 0x43b17c
                    // 0x43b043..0x43b04c: push [ebp+0xc]; push esi; push 1; mov ecx, [ebp-0x4];
                    // call sub_43aef0 (ret 4, pops the 1); 0x43b051..0x43b057: push eax; call sub_43afa5; add esp, 0xc
                    const eax = sub_43afa5(sub_43aef0(var_4, 1), esi, arg3);
                    if (eax === 0) break;       // 0x43b05a..0x43b05c: test eax, eax; je 0x43b17c
                }                               // 0x43b062: jmp 0x43b027
                break;
            case 0x43b064:
                for (;;) {
                    // 0x43b064..0x43b071: rand(); mov ecx, 8; cdq; idiv ecx; mov esi, [4*edx + 0x48c95c]
                    esi = ro_u32(0x48c95c + Math.imul((sub_46afb4() % 8) | 0, 4));
                    di = (di - 1) & 0xffff;     // 0x43b078: dec di
                    if (di === 0) break;        // 0x43b07a: je 0x43b17c
                    // 0x43b080..0x43b094: push [ebp+0xc]; push esi; push 0; call sub_43aef0; push eax;
                    // call sub_43afa5; add esp, 0xc
                    const eax = sub_43afa5(sub_43aef0(var_4, 0), esi, arg3);
                    if (eax === 0) break;       // 0x43b097..0x43b099: test eax, eax; je 0x43b17c
                }                               // 0x43b09f: jmp 0x43b064
                break;
            case 0x43b0a1:
                for (;;) {
                    // 0x43b0a1..0x43b0ae: rand(); mov ecx, 0xa; cdq; idiv ecx; mov esi, [4*edx + 0x48c9f0]
                    esi = ro_u32(0x48c9f0 + Math.imul((sub_46afb4() % 0xa) | 0, 4));
                    di = (di - 1) & 0xffff;     // 0x43b0b5: dec di
                    if (di === 0) break;        // 0x43b0b7: je 0x43b17c
                    // 0x43b0bd..0x43b0d1: push [ebp+0xc]; push esi; push 0; call sub_43aef0; push eax;
                    // call sub_43afa5; add esp, 0xc
                    const eax = sub_43afa5(sub_43aef0(var_4, 0), esi, arg3);
                    if (eax === 0) break;       // 0x43b0d4..0x43b0d6: test eax, eax; je 0x43b17c
                }                               // 0x43b0dc: jmp 0x43b0a1
                break;
            case 0x43b0de:
                for (;;) {
                    // 0x43b0de..0x43b0eb: rand(); mov ecx, 0x1c; cdq; idiv ecx; mov esi, [4*edx + 0x48cb68]
                    esi = ro_u32(0x48cb68 + Math.imul((sub_46afb4() % 0x1c) | 0, 4));
                    di = (di - 1) & 0xffff;     // 0x43b0f2: dec di
                    if (di === 0) break;        // 0x43b0f4: je 0x43b17c
                    // 0x43b0fa..0x43b10e: push [ebp+0xc]; push esi; push 0; call sub_43aef0; push eax;
                    // call sub_43afa5; add esp, 0xc
                    const eax = sub_43afa5(sub_43aef0(var_4, 0), esi, arg3);
                    if (eax === 0) break;       // 0x43b111..0x43b113: test eax, eax; je 0x43b17c
                }                               // 0x43b115: jmp 0x43b0de
                break;
            case 0x43b117:
                for (;;) {
                    // 0x43b117..0x43b124: rand(); mov ecx, 0x10; cdq; idiv ecx; mov esi, [4*edx + 0x48cc84]
                    esi = ro_u32(0x48cc84 + Math.imul((sub_46afb4() % 0x10) | 0, 4));
                    di = (di - 1) & 0xffff;     // 0x43b12b: dec di
                    if (di === 0) break;        // 0x43b12d: je 0x43b17c
                    // 0x43b12f..0x43b143: push [ebp+0xc]; push esi; push 0; call sub_43aef0; push eax;
                    // call sub_43afa5; add esp, 0xc
                    const eax = sub_43afa5(sub_43aef0(var_4, 0), esi, arg3);
                    if (eax === 0) break;       // 0x43b146..0x43b148: test eax, eax; je 0x43b17c
                }                               // 0x43b14a: jmp 0x43b117
                break;
            case 0x43b14c:
                for (;;) {
                    // 0x43b14c..0x43b159: rand(); mov ecx, 5; cdq; idiv ecx; mov esi, [4*edx + 0x48c8ec]
                    esi = ro_u32(0x48c8ec + Math.imul((sub_46afb4() % 5) | 0, 4));
                    di = (di - 1) & 0xffff;     // 0x43b160: dec di
                    if (di === 0) break;        // 0x43b162: je 0x43b17c
                    // 0x43b164..0x43b175: push esi; push 2; mov ecx, [ebp-0x4]; call sub_43aef0 (pops the 2);
                    // push eax; call sub_43af56; add esp, 8
                    const eax = sub_43af56(sub_43aef0(var_4, 2), esi);
                    if (eax === 0) break;       // 0x43b178..0x43b17a: test eax, eax; jne 0x43b14c (falls to 0x43b17c)
                }
                break;
        }
    }
    return esi;                         // 0x43b17c: mov eax, esi
}

// Port of sub_43b187 — PseudoC-result/sub_43b187.c; ghidra fcn.0043b187.c; disasm 0x43b187
// stdcall-style (s0 = n (read as word)), ret 4 (0x43b199); does not read ecx. Returns rand() % n.
export function sub_43b187(arg1: any) {
    const eax = sub_46afb4();           // 0x43b18a: call sub_46afb4 (rand)
    const ecx = lo16s(arg1);            // 0x43b18f: movsx ecx, word [ebp+8]
    // 0x43b193..0x43b196: cdq; idiv ecx; mov eax, edx (signed remainder)
    return irem32(eax, ecx, 0x43b194);
}

// Port of sub_43b1a0 — PseudoC-result/sub_43b1a0.c; ghidra fcn.0043b1a0.c; disasm 0x43b1a0
// thiscall (this), ret (0x43b1d7). Sets ready flag B (+0x19e); when A, B and C are all set, notifies
// callback(0, 0x400).
export function sub_43b1a0(arg1: any) {
    const ebx = arg1;                   // 0x43b1a4: mov ebx, ecx
    let eax: any = 1;                        // 0x43b1a6: mov eax, 1
    ebx.field_0x19e = eax;              // 0x43b1ab: mov [ebx+0x19e], eax
    // 0x43b1b1..0x43b1c5: cmp dword [ebx+0x19a], 0; je; test eax, eax; je; cmp dword [ebx+0x1a2], 0; je 0x43b1d5
    if (ebx.field_0x19a !== 0 && eax !== 0 && ebx.field_0x1a2 !== 0) {
        // 0x43b1c7..0x43b1d0: push 0x400; push 0; mov ecx, ebx; call sub_43b271
        eax = sub_43b271(ebx, 0, 0x400);
    }
    return eax;                         // eax = 1 (0x43b1a6) or sub_43b271's return
}

// Port of sub_43b1d8 — PseudoC-result/sub_43b1d8.c; ghidra fcn.0043b1d8.c; disasm 0x43b1d8
// thiscall (this), ret (0x43b20a). Sets ready flag A (+0x19a); when A, B and C are all set, notifies
// callback(0, 0x400).
export function sub_43b1d8(arg1: any) {
    const ebx = arg1;                   // 0x43b1dc: mov ebx, ecx
    ebx.field_0x19a = 1;                // 0x43b1de: mov dword [ebx+0x19a], 1
    // 0x43b1e8..0x43b1f8: cmp dword [ebx+0x19e], 0; je 0x43b208; cmp dword [ebx+0x1a2], 0; je 0x43b208
    if (ebx.field_0x19e !== 0 && ebx.field_0x1a2 !== 0) {
        // 0x43b1fa..0x43b203: push 0x400; push 0; mov ecx, ebx; call sub_43b271
        sub_43b271(ebx, 0, 0x400);
    }
    // eax not set: original returns caller's stale eax (_abi.json returns "none"; on the call path
    // eax is sub_43b271's return value)
    return;
}

// Port of sub_43b210 — PseudoC-result/sub_43b210.c; ghidra fcn.0043b210.c; disasm 0x43b210
// thiscall (this), ret (0x43b247). Sets ready flag C (+0x1a2); when A, B and C are all set, notifies
// callback(0, 0x400).
export function sub_43b210(arg1: any) {
    const ebx = arg1;                   // 0x43b214: mov ebx, ecx
    let eax: any = 1;                        // 0x43b216: mov eax, 1
    ebx.field_0x1a2 = eax;              // 0x43b21b: mov [ebx+0x1a2], eax
    // 0x43b221..0x43b235: cmp dword [ebx+0x19a], 0; je; cmp dword [ebx+0x19e], 0; je; test eax, eax; je 0x43b245
    if (ebx.field_0x19a !== 0 && ebx.field_0x19e !== 0 && eax !== 0) {
        // 0x43b237..0x43b240: push 0x400; push 0; mov ecx, ebx; call sub_43b271
        eax = sub_43b271(ebx, 0, 0x400);
    }
    return eax;                         // eax = 1 (0x43b216) or sub_43b271's return
}

// Port of sub_43b248 — PseudoC-result/sub_43b248.c; ghidra fcn.0043b248.c; disasm 0x43b248
// thiscall (this), ret (0x43b270). Returns (field_0x19e && field_0x19a) ? 1 : 0.
export function sub_43b248(arg1: any) {
    const eax = arg1;                   // 0x43b24c..0x43b24f: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]
    // 0x43b252..0x43b262: cmp dword [eax+0x19e], 0; je 0x43b264; cmp dword [eax+0x19a], 0; jne 0x43b268
    if (eax.field_0x19e !== 0 && eax.field_0x19a !== 0) {
        return 1;                       // 0x43b268: mov eax, 1
    }
    return 0;                           // 0x43b264: xor eax, eax
}

// Port of sub_43b271 — PseudoC-result/sub_43b271.c; ghidra fcn.0043b271.c; disasm 0x43b271
// thiscall (this, s0, s1), ret 8 (0x43b294). Calls the notification callback fn(ctx, s0, s1) if set.
export function sub_43b271(arg1: any, arg2: any, arg3: any) {
    const ebx = arg1;                   // 0x43b275: mov ebx, ecx
    let eax: any = ebx.field_0x17a;          // 0x43b277: mov eax, [ebx+0x17a]
    if (eax !== 0) {                    // 0x43b27d..0x43b27f: test eax, eax; je 0x43b292
        // 0x43b281..0x43b28f: push [ebp+0xc]; push [ebp+8]; push [ebx+0x17e]; call eax; add esp, 0xc
        // (cdecl code pointer, values stored: 0x4192f5 / 0x419310, WorldScheduler.md §A +0x17a)
        eax = callAddr(eax, ebx.field_0x17e, arg2, arg3);
    }
    return eax;                         // eax = 0 or the callback's return value
}

// Port of sub_43b297 — PseudoC-result/sub_43b297.c; ghidra fcn.0043b297.c; disasm 0x43b297
// thiscall (this, s0 = command object), ret 4 (0x43b33b). Issues a command: forwards it to the output
// channel (+0x4ce) when field_0x186 is set, otherwise executes it now or schedules it for the next
// whole hour (code 1).
export function sub_43b297(arg1: any, arg2: any) {
    let esi: any = arg1;                     // 0x43b29f: mov esi, ecx
    const ebx = arg2;                   // 0x43b2a1: mov ebx, [ebp+8]
    // [ebp-0x8], [ebp-0x4]: stack CPtr temporaries (decision X2 / X3)
    const var_8 = zeroInit({}, 'CPtr');
    const var_4 = zeroInit({}, 'CPtr');
    if (esi.field_0x186 !== 0) {        // 0x43b2a4..0x43b2ab: cmp dword [esi+0x186], 0; je 0x43b2d2
        ebx.vt60();          // 0x43b2ad..0x43b2b1: mov ecx, ebx; mov edx, [ebx]; call [edx+0x60]
        // 0x43b2b4..0x43b2bb: push ebx; push [esi+0x4ce]; call sub_415044 (cdecl; popped at 0x43b2cd)
        sub_415044(esi.field_0x4ce, ebx);
        ebx.vt68();          // 0x43b2c0..0x43b2c4: mov ecx, ebx; mov edx, [ebx]; call [edx+0x68]
        // 0x43b2c7..0x43b2cd: push ebx; call sub_46af0c (operator delete); add esp, 0xc
        // eax = operator delete's eax (crt.js: the original leaves p - 4; no caller reads it)
        return sub_46af0c(ebx);
    }
    ebx.setWorld(esi);         // 0x43b2d2..0x43b2d7: push esi; mov ecx, ebx; mov edx, [ebx]; call [edx+0x20]
    ebx.onBeforeIssue();              // 0x43b2da..0x43b2de: mov ecx, ebx; mov edx, [ebx]; call [edx+0x60]
    // 0x43b2e1..0x43b2ea: mov ecx, ebx; mov edx, [ebx]; call [edx+0x64]; test eax, eax; je 0x43b30d
    if (ebx.executesImmediately() !== 0) {
        // 0x43b2ec..0x43b2f5: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx+0x2c]; mov esi, eax
        esi = ebx.onTimerEvent(1);
        // 0x43b2f7..0x43b2fb: mov ecx, ebx; mov edx, [ebx]; call [edx+0x68]. Slot +0x68 returns "none"
        // for every CCommand/CControl class (_abi.json), so eax keeps slot +0x2c's value (= esi).
        ebx.onAfterIssue();
        if (esi !== 0) {                // 0x43b2fe..0x43b300: test esi, esi; je 0x43b336
            // 0x43b302..0x43b308: push ebx; call sub_46af0c (operator delete); add esp, 4
            return sub_46af0c(ebx);     // eax = operator delete's eax (see above)
        }
        return esi;                     // eax = slot +0x2c's return value (0), untouched by slot +0x68
    }
    // 0x43b30d..0x43b317: lea ecx, [ebp-0x4]; push ecx; lea ecx, [ebp-0x8]; push ecx; mov ecx, esi;
    // call sub_43c150 (ret 4, pops &var_8; *var_8 = current game time)
    const eax_1 = sub_43c150(esi, var_8);
    // 0x43b31c..0x43b31e: mov ecx, eax; call sub_429870 (ret 4, pops the &var_4 pushed at 0x43b310;
    // *var_4 = next whole hour)
    const eax_2 = sub_429870(eax_1, var_4);
    // 0x43b323..0x43b32a: push dword [eax]; push 1; push ebx; mov ecx, esi; call sub_43af10
    const eax_3 = sub_43af10(esi, ebx, 1, eax_2.field_0x0);
    // 0x43b32f..0x43b333: mov ecx, ebx; mov edx, [ebx]; call [edx+0x68]. Slot +0x68 returns "none"
    // for every CCommand/CControl class (_abi.json), so eax keeps sub_43af10's return value.
    ebx.onAfterIssue();
    return eax_3;
}

// Port of sub_43b340 — PseudoC-result/sub_43b340.c; ghidra fcn.0043b340.c; disasm 0x43b340
// thiscall (this), ret (0x43b353). Returns dword +0x16e.
export function sub_43b340(arg1: any) {
    const eax = arg1;                   // 0x43b344..0x43b347: mov [ebp-0x4], ecx; mov eax, [ebp-0x4]
    return eax.field_0x16e;             // 0x43b34a: mov eax, [eax+0x16e]
}

// Port of sub_43b354 — PseudoC-result/sub_43b354.c; ghidra fcn.0043b354.c; disasm 0x43b354
// thiscall (this), ret (0x43b3d8 / 0x43b3e0). When field_0x186 is set, reads one command from the input
// channel (+0x4d2) and executes or schedules it. Returns 1 if a command was read, else 0.
export function sub_43b354(arg1: any) {
    const ebx = arg1;                   // 0x43b35c: mov ebx, ecx
    // [ebp-0x8], [ebp-0x4]: stack CPtr temporaries (decision X2 / X3)
    const var_8 = zeroInit({}, 'CPtr');
    const var_4 = zeroInit({}, 'CPtr');
    if (ebx.field_0x186 === 0) {        // 0x43b35e..0x43b365: cmp dword [ebx+0x186], 0; je 0x43b3d9
        return 0;                       // 0x43b3d9: xor eax, eax
    }
    let esi: any = 0;                        // 0x43b367: xor esi, esi
    const var_c = localRef(esi);        // 0x43b369: mov [ebp-0xc], esi (CCommand* out-param)
    // 0x43b36c..0x43b37b: lea ecx, [ebp-0xc]; push ecx; push [ebx+0x4d2]; call sub_414fd0; add esp, 8
    sub_414fd0(ebx.field_0x4d2, var_c);
    if (var_c.get() !== esi) {          // 0x43b37e..0x43b381: cmp [ebp-0xc], esi; je 0x43b3d1
        esi = 1;                        // 0x43b383: mov esi, 1
        let ecx: any = var_c.get();          // 0x43b388: mov ecx, [ebp-0xc]
        // 0x43b38b..0x43b392: mov edx, [ecx]; call [edx+0x64]; test eax, eax; je 0x43b3ae
        if (ecx.vt64() !== 0) {
            ecx = var_c.get();          // 0x43b395: mov ecx, [ebp-0xc]
            // 0x43b394..0x43b39f: push esi; mov eax, [ecx]; call [eax+0x2c]; test eax, eax; je 0x43b3d1
            if (ecx.vt2c(esi) !== 0) {
                // 0x43b3a1..0x43b3a9: push [ebp-0xc]; call sub_46af0c (operator delete); add esp, 4
                sub_46af0c(var_c.get());
            }
        } else {
            // 0x43b3ae..0x43b3b8: lea ecx, [ebp-0x4]; push ecx; lea ecx, [ebp-0x8]; push ecx; mov ecx, ebx;
            // call sub_43c150 (ret 4, pops &var_8)
            const eax_1 = sub_43c150(ebx, var_8);
            // 0x43b3bd..0x43b3bf: mov ecx, eax; call sub_429870 (ret 4, pops the &var_4 pushed at 0x43b3b1)
            const eax_2 = sub_429870(eax_1, var_4);
            // 0x43b3c4..0x43b3cc: push dword [eax]; push esi; push [ebp-0xc]; mov ecx, ebx; call sub_43af10
            sub_43af10(ebx, var_c.get(), esi, eax_2.field_0x0);
        }
    }
    return esi;                         // 0x43b3d1: mov eax, esi
}

// Port of sub_43b3e1 — PseudoC-result/sub_43b3e1.c; ghidra fcn.0043b3e1.c; disasm 0x43b3e1
// thiscall (this, s0 (never read), s1 = phase (read as byte)), ret 8 (0x43b459).
export function sub_43b3e1(arg1: any, arg2: any, arg3: any) {
    const ebx = arg1;                   // 0x43b3e7: mov ebx, ecx
    // 0x43b3e9..0x43b3f0: cmp dword [ebx+0x182], 0; je 0x43b454
    if (ebx.field_0x182 !== 0) {
        // 0x43b3f2..0x43b3fb: mov al, byte [ebx+0x1a6]; cmp al, byte [ebp+0xc]; jne 0x43b454
        if ((ebx.field_0x1a6 & 0xff) === (arg3 & 0xff)) {
            ebx.field_0x18e = i16(ebx.field_0x18e + 1);     // 0x43b3fd: inc word [ebx+0x18e]
            // 0x43b404..0x43b412: mov ax, word [ebx+0x18e]; cmp ax, word [ebx+0x18c]; jne 0x43b454
            if (u16(ebx.field_0x18e) === u16(ebx.field_0x18c)) {
                if (ebx.field_0x192 !== 0) {    // 0x43b414..0x43b41b: cmp dword [ebx+0x192], 0; je 0x43b454
                    // 0x43b41d..0x43b42d: movsx eax, byte [ebx+0x1a6]; inc eax; mov ecx, 0x80; cdq; idiv ecx;
                    // mov byte [ebp-0x4], dl (signed remainder)
                    // [ebp-0x4] upper 3 bytes = the caller's stale eax (push eax at 0x43b3e4); sub_4047e2
                    // reads only the low byte (0x4047fb: mov al, byte [ebp+0x8]).
                    const var_4 = i8(((i8(ebx.field_0x1a6) + 1) | 0) % 0x80);
                    // 0x43b430..0x43b43a: push 0x14; call operator new; add esp, 4; mov esi, eax
                    let esi: any = zeroInit(sub_46a378(0x14), 'CControl_Id05');  // decision X2 (ctor sub_4047e2 = CControl_Id05)
                    if (esi) {                  // 0x43b43c..0x43b43e: test esi, esi; je 0x43b44c
                        // 0x43b440..0x43b44a: push [ebp-0x4]; mov ecx, esi; call sub_4047e2; mov esi, eax
                        esi = sub_4047e2(esi, var_4);
                    }
                    sub_43b297(ebx, esi);       // 0x43b44c..0x43b44f: push esi; mov ecx, ebx; call sub_43b297
                }
            }
        }
    }
    return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
}

// Port of sub_43b460 — PseudoC-result/sub_43b460.c; ghidra fcn.0043b460.c; disasm 0x43b460
// thiscall (this, s0 = phase (read as byte)), ret 4 (0x43b48d). al-only return.
export function sub_43b460(arg1: any, arg2: any) {
    const edx = arg1;                   // 0x43b463: mov edx, ecx
    let al: any = edx.field_0x1a6;           // 0x43b465: mov al, byte [edx+0x1a6]
    // 0x43b46b..0x43b46e: cmp al, byte [ebp+8]; je 0x43b48c
    if ((al & 0xff) !== (arg2 & 0xff)) {
        al = i8(arg2);                  // 0x43b470: mov al, byte [ebp+8]
        edx.field_0x1a6 = al;           // 0x43b473: mov byte [edx+0x1a6], al
        edx.field_0x18e = 0;            // 0x43b479: mov word [edx+0x18e], 0
        edx.field_0x192 = 0;            // 0x43b482: mov dword [edx+0x192], 0
    }
    // al-only return (_conventions.md §7a): upper eax bits are the caller's stale eax
    return al;
}

// Port of sub_43b490 — PseudoC-result/sub_43b490.c; ghidra fcn.0043b490.c; disasm 0x43b490
// thiscall (this), ret (0x43b4fc).
export function sub_43b490(arg1: any) {
    const ebx = arg1;                   // 0x43b496: mov ebx, ecx
    // 0x43b498..0x43b49f: cmp dword [ebx+0x182], 0; je 0x43b4f7
    if (ebx.field_0x182 !== 0) {
        const eax: number = 1;          // 0x43b4a1: mov eax, 1
        ebx.field_0x192 = eax;          // 0x43b4a6: mov [ebx+0x192], eax
        // 0x43b4ac..0x43b4be: mov cx, word [ebx+0x18e]; cmp cx, word [ebx+0x18c]; jne 0x43b4f7;
        // test eax, eax; je 0x43b4f7
        if (u16(ebx.field_0x18e) === u16(ebx.field_0x18c) && eax !== 0) {
            // 0x43b4c0..0x43b4d0: movsx eax, byte [ebx+0x1a6]; inc eax; mov ecx, 0x80; cdq; idiv ecx;
            // mov byte [ebp-0x4], dl (signed remainder)
            // [ebp-0x4] upper 3 bytes = the caller's stale eax (push eax at 0x43b493); sub_4047e2 reads
            // only the low byte (0x4047fb: mov al, byte [ebp+0x8]).
            const var_4 = i8(((i8(ebx.field_0x1a6) + 1) | 0) % 0x80);
            // 0x43b4d3..0x43b4dd: push 0x14; call operator new; add esp, 4; mov esi, eax
            let esi: any = zeroInit(sub_46a378(0x14), 'CControl_Id05');  // decision X2 (ctor sub_4047e2 = CControl_Id05)
            if (esi) {                  // 0x43b4df..0x43b4e1: test esi, esi; je 0x43b4ef
                // 0x43b4e3..0x43b4ed: push [ebp-0x4]; mov ecx, esi; call sub_4047e2; mov esi, eax
                esi = sub_4047e2(esi, var_4);
            }
            sub_43b297(ebx, esi);       // 0x43b4ef..0x43b4f2: push esi; mov ecx, ebx; call sub_43b297
        }
    }
    return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
}

// Port of sub_43b500 — PseudoC-result/sub_43b500.c; ghidra fcn.0043b500.c; disasm 0x43b500
// thiscall (this, s0), ret 4 (0x43b5ab). Adds a player: issues CControl_Id07, CControl_Id02 ("Player")
// and CControl_Id19 commands with the incremented player counter (+0x18c).
export function sub_43b500(arg1: any, arg2: any) {
    const ebx = arg1;                   // 0x43b507: mov ebx, ecx
    // 0x43b509..0x43b510: cmp dword [ebx+0x182], 0; je 0x43b5a5
    if (ebx.field_0x182 !== 0) {
        // 0x43b516..0x43b520: push 0x18; call operator new; add esp, 4; mov esi, eax
        let esi: any = zeroInit(sub_46a378(0x18), 'CControl_Id07');  // decision X2 (ctor sub_4049e0 = CControl_Id07)
        if (esi) {                      // 0x43b522..0x43b524: test esi, esi; je 0x43b541
            ebx.field_0x18c = i16(ebx.field_0x18c + 1);     // 0x43b526: inc word [ebx+0x18c]
            // 0x43b52d..0x43b53a: mov cx, word [ebx+0x18c]; push ecx; push [ebp+8]; mov ecx, esi; call sub_4049e0
            // (upper half of the ecx slot is stale; sub_4049e0 reads only the word: 0x4049ff mov ax, word [ebp+0xc])
            esi = sub_4049e0(esi, arg2, ebx.field_0x18c);   // 0x43b53f: mov esi, eax
        }
        sub_43b297(ebx, esi);           // 0x43b541..0x43b544: push esi; mov ecx, ebx; call sub_43b297
        // 0x43b549..0x43b553: push 0x78; call operator new; add esp, 4; mov edi, eax
        let edi: any = zeroInit(sub_46a378(0x78), 'CControl_Id02');  // decision X2 (ctor sub_404352 = CControl_Id02)
        if (edi) {                      // 0x43b555..0x43b557: test edi, edi; je 0x43b56f
            // 0x43b559..0x43b568: push 0x48d2ac ("Player", _globals.md); push 0; push dword [ebx+0x18c];
            // mov ecx, edi; call sub_404352. The dword push spans +0x18e; per decision X1 it is ported as
            // the 16-bit field (sub_404352 reads only the word: 0x40436b mov ax, word [ebp+8]).
            edi = sub_404352(edi, ebx.field_0x18c, 0, 0x48d2ac);    // 0x43b56d: mov edi, eax
        }
        sub_43b297(ebx, edi);           // 0x43b56f..0x43b572: push edi; mov ecx, ebx; call sub_43b297
        // 0x43b577..0x43b583: push 0x18; call operator new; add esp, 4; test eax, eax; mov [ebp-0x4], eax
        let var_4: any = zeroInit(sub_46a378(0x18), 'CControl_Id19');    // decision X2 (ctor sub_43c340 = CControl_Id19)
        if (var_4) {                    // 0x43b586: je 0x43b59b
            // 0x43b588..0x43b593: push dword [ebx+0x18c]; push [ebp+8]; mov ecx, eax; call sub_43c340.
            // The dword push spans +0x18e; per decision X1 it is ported as the 16-bit field (sub_43c340
            // forwards it to sub_4049e0, which reads only the word).
            var_4 = sub_43c340(var_4, arg2, ebx.field_0x18c);   // 0x43b598: mov [ebp-0x4], eax
        }
        sub_43b297(ebx, var_4);         // 0x43b59b..0x43b5a0: push [ebp-0x4]; mov ecx, ebx; call sub_43b297
    }
    return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
}

// Port of sub_43b5b0 — PseudoC-result/sub_43b5b0.c; ghidra fcn.0043b5b0.c; disasm 0x43b5b0
// thiscall (this, s0, s1 (read as word)), ret 8 (0x43b5d5).
export function sub_43b5b0(arg1: any, arg2: any, arg3: any) {
    const edx = arg1;                   // 0x43b5b3: mov edx, ecx
    // 0x43b5b5..0x43b5bc: cmp dword [edx+0x182], 0; jne 0x43b5d4
    if (edx.field_0x182 === 0) {
        // 0x43b5be..0x43b5c7: mov eax, [edx+0x196]; cmp eax, [ebp+8]; jne 0x43b5d4
        if ((edx.field_0x196 | 0) === (arg2 | 0)) {
            edx.field_0x18a = lo16s(arg3);  // 0x43b5c9..0x43b5cd: mov ax, word [ebp+0xc]; mov word [edx+0x18a], ax
        }
    }
    return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
}

// Port of sub_43b5d8 — PseudoC-result/sub_43b5d8.c; ghidra fcn.0043b5d8.c; disasm 0x43b5d8
// thiscall (this), ret (0x43b625). No direct call site (_abi.json Q10: ecx taken as the param).
export function sub_43b5d8(arg1: any) {
    const ebx = arg1;                   // 0x43b5dd: mov ebx, ecx
    const esi = ro_i32(0x48d2bc);       // 0x43b5df: mov esi, [0x48d2bc] (read-only, 0xffffffff, _globals.md)
    // 0x43b5e5: push 0x1000 — stays on the stack across sub_43c184 (which pops nothing) and becomes
    // the s1 slot of sub_43b271 (stack sharing, _conventions.md §7a)
    const eax_1 = sub_43c184(ebx);      // 0x43b5ea..0x43b5ec: mov ecx, ebx; call sub_43c184
    // 0x43b5f1..0x43b5f4: push eax; mov ecx, ebx; call sub_43b271 (ret 8: pops eax and the 0x1000 of 0x43b5e5)
    sub_43b271(ebx, eax_1, 0x1000);
    // 0x43b5f9..0x43b602: push 0; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string table)
    const eax_2 = sub_467000(G.data_4a0cc0, 0x13, 0);
    // 0x43b607..0x43b60b: push eax; push esi; push 2; call sub_408a70 (cdecl; 3 slots popped by the
    // add esp, 0xc at 0x43b61f)
    sub_408a70(2, esi, eax_2);
    const eax_3 = sub_43c184(ebx);      // 0x43b610..0x43b612: mov ecx, ebx; call sub_43c184
    // 0x43b617..0x43b61a: push eax; mov ecx, ebx; call sub_43b711 (ret 4)
    return sub_43b711(ebx, eax_3);      // eax = sub_43b711's return (0x43b61f..0x43b625 leave it)
}

// Port of sub_43b626 — PseudoC-result/sub_43b626.c; ghidra fcn.0043b626.c; disasm 0x43b626
// thiscall (this, s0 = target object), ret 4 (0x43b674). Schedules a CCommand_Id42 for this object
// sub_416790() * 0x384 minutes from time 0 (code 1).
export function sub_43b626(arg1: any, arg2: any) {
    const var_8 = arg1;                 // 0x43b62d: mov [ebp-0x8], ecx
    const var_4 = zeroInit({}, 'CPtr'); // [ebp-0x4]: stack CPtr temporary (decision X2 / X3)
    // 0x43b630..0x43b63a: push 0x28; call operator new; add esp, 4; mov ebx, eax
    let ebx: any = zeroInit(sub_46a378(0x28), 'CCommand_Id42');  // decision X2 (ctor sub_429620 = CCommand_Id42)
    if (ebx) {                          // 0x43b63c..0x43b63e: test ebx, ebx; je 0x43b64f
        // 0x43b640..0x43b64d: push [ebp+8]; push [ebp-0x8]; mov ecx, ebx; call sub_429620; mov ebx, eax
        ebx = sub_429620(ebx, var_8, arg2);
    }
    // 0x43b64f..0x43b65a: call sub_416790; imul eax, eax, 0x384; push eax
    const eax_1 = Math.imul(sub_416790(), 0x384);
    const eax_2 = sub_402cb0(var_4, eax_1); // 0x43b65b..0x43b65e: lea ecx, [ebp-0x4]; call sub_402cb0
    // 0x43b663..0x43b66b: push dword [eax]; push 1; push ebx; mov ecx, [ebp-0x8]; call sub_43af10
    return sub_43af10(var_8, ebx, 1, eax_2.field_0x0);
}

// Port of sub_43b677 — PseudoC-result/sub_43b677.c; ghidra fcn.0043b677.c; disasm 0x43b677
// thiscall (this, s0 = object), ret 4 (0x43b70e). Notifies the callback (code 0x1000), prints the
// "object lost" message when +0x186 is set, then removes the object through sub_43b711.
export function sub_43b677(arg1: any, arg2: any) {
    const var_100 = new Int8Array(0x100);   // [ebp-0x100] stack char[0x100] (0x43b67a: sub esp, 0x100)
    const esi = arg1;                   // 0x43b683: mov esi, ecx
    const ebx = arg2;                   // 0x43b685: mov ebx, [ebp+8]
    const edi = ro_i32(0x48d2c0);       // 0x43b688: mov edi, [0x48d2c0] (_globals.json 0x48d2c0: read-only, init -1)
    sub_43b271(esi, ebx, 0x1000);       // 0x43b68e..0x43b696: push 0x1000; push ebx; mov ecx, esi; call sub_43b271 (ret 8)
    if (esi.field_0x186 !== 0) {        // 0x43b69b..0x43b6a2: cmp dword [esi+0x186], 0; je 0x43b700
        // 0x43b6a4..0x43b6ad: mov ecx, esi; call sub_43c184; cmp eax, ebx; jne 0x43b6cb
        if (sub_43c184(esi) === ebx) {
            // 0x43b6af..0x43b6b8: push 1; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/1)
            // 0x43b6bd..0x43b6c6: push eax; push edi; push 2; call sub_408a70; add esp, 0xc (3 slots)
            sub_408a70(2, edi, sub_467000(G.data_4a0cc0, 0x13, 1));
        } else {
            // 0x43b6cb..0x43b6cf: mov ecx, ebx; mov edx, [ebx]; call [edx+0x74]; 0x43b6d2: push eax
            const eax_name = ebx.vt74();
            // 0x43b6d3..0x43b6dc: push 2; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/2)
            const eax_fmt = sub_467000(G.data_4a0cc0, 0x13, 2);
            // 0x43b6e1..0x43b6e9: push eax; lea ecx, [ebp-0x100]; push ecx; call sub_46956c (sprintf).
            // Stack-sharing (_abi.md §8): the name pushed at 0x43b6d2 survived sub_467000 and is sprintf's 3rd slot.
            sub_46956c(var_100, eax_fmt, eax_name);
            // 0x43b6ee..0x43b6fd: lea ecx, [ebp-0x100]; push ecx; push edi; push 5; call sub_408a70;
            // add esp, 0x18 (sprintf's 3 + sub_408a70's 3 slots)
            sub_408a70(5, edi, var_100);
        }
    }
    // 0x43b700..0x43b703: push ebx; mov ecx, esi; call sub_43b711 (ret 4); eax not written afterwards
    return sub_43b711(esi, ebx);
}

// Port of sub_43b711 — PseudoC-result/sub_43b711.c; ghidra fcn.0043b711.c; disasm 0x43b711
// thiscall (this, s0 = object), ret 4 (0x43b825). Removes the object from the world; when +0x186 is set
// it then checks the remaining entries of list 2 (game-over tests, messages 0x13/3 and 0x13/4).
export function sub_43b711(arg1: any, arg2: any) {
    const var_18 = arg1;                // 0x43b71a: mov [ebp-0x18], ecx
    const var_14 = ro_i32(0x48d2c4);    // 0x43b71d..0x43b722: mov eax, [0x48d2c4]; mov [ebp-0x14], eax (read-only, init -1)
    const var_10 = zeroInit({}, 'CPtr');    // [ebp-0x10] stack CPtr temporary (decision X2 / X3)
    sub_43ab50(var_18, arg2);           // 0x43b725..0x43b72b: push dword [ebp+8]; mov ecx, [ebp-0x18]; call sub_43ab50 (ret 4)
    // 0x43b730..0x43b73a: mov eax, [ebp-0x18]; cmp dword [eax+0x186], 0; je 0x43b81f
    if (var_18.field_0x186 === 0) {
        return var_18;                  // 0x43b81f: eax = [ebp-0x18] (loaded at 0x43b730)
    }
    let si: any = 0;                         // 0x43b740: xor esi, esi (16-bit counter in si)
    // 0x43b742..0x43b749: push esi (0); push 4; push 2; mov ecx, eax; call sub_43aef0 (ret 4: pops only the 2).
    // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
    const edi = sub_43aef0(var_18, 2);  // 0x43b74e: mov edi, eax
    let ebx: any = edi.vt0(4, 0);   // 0x43b750..0x43b756: mov ecx, edi; mov edx, [edi]; call [edx]; mov ebx, eax
    if (ebx !== 0) {                    // 0x43b758..0x43b75a: test ebx, ebx; jne 0x43b828
        do {
            // 0x43b828..0x43b833: mov ecx, ebx; call [edx+0x54]; test eax, eax; je 0x43b835; inc si
            if (ebx.vt54() !== 0) {
                si = u16(si + 1);
            }
            ebx = edi.vt0(5, 0);   // 0x43b835..0x43b83f: push 0; push 5; mov ecx, edi; call [edx]; mov ebx, eax
        } while (ebx !== 0);            // 0x43b841..0x43b843: test ebx, ebx; jne 0x43b828; 0x43b845: jmp 0x43b760
    }
    // 0x43b760..0x43b764: cmp si, 2; jb 0x43b84a (unsigned)
    if (u16(si) < 2) {
        // 0x43b84a..0x43b85a: mov eax, [ebp-0x18]; mov ecx, [eax+0x162]; mov edx, [ecx]; call [edx+0x54];
        // test eax, eax; je 0x43b808
        if (var_18.field_0x162.vt54() !== 0) {
            // 0x43b85c..0x43b867: mov eax, [ebp-0x18]; mov ecx, [eax+0x162]; mov edx, [ecx]; call [edx+0x88]
            const eax_88 = var_18.field_0x162.vt88();
            // 0x43b86d..0x43b879: push eax; call sub_408ca0; add esp, 4; test ax, ax; je 0x43b8a3
            let print: any = 1;
            if (lo16u(sub_408ca0(eax_88)) !== 0) {
                // 0x43b87b..0x43b889: lea eax, [ebp-0x10]; push eax; mov ecx, [ebp-0x18]; call sub_43c150 (ret 4);
                // mov ecx, eax; call sub_403430; 0x43b88e: push eax
                const eax_t = sub_403430(sub_43c150(var_18, var_10));
                // 0x43b88f..0x43b894: call sub_416790; imul ecx, eax, 0x384
                const ecx_t = Math.imul(sub_416790(), 0x384);
                // 0x43b89a..0x43b89d: pop eax; cmp eax, ecx; je 0x43b808
                if ((eax_t | 0) === (ecx_t | 0)) {
                    print = 0;
                }
            }
            if (print) {
                // 0x43b8a3..0x43b8ac: push 3; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/3)
                // 0x43b8b1..0x43b8bc: push eax; push dword [ebp-0x14]; push 3; call sub_408a70; add esp, 0xc
                sub_408a70(3, var_14, sub_467000(G.data_4a0cc0, 0x13, 3));
            }                           // 0x43b8bf: jmp 0x43b808
        }
        // 0x43b808..0x43b815: mov eax, [ebp-0x18]; mov dword [eax+0x16e], 0; mov dword [eax+0x17a], 0
        var_18.field_0x16e = 0;
        var_18.field_0x17a = 0;
        return var_18;                  // eax = [ebp-0x18] (0x43b808)
    }
    // 0x43b76a..0x43b774: mov eax, [ebp-0x18]; cmp dword [eax+0x4ea], 0; je 0x43b81f
    if (var_18.field_0x4ea === 0) {
        return var_18;                  // eax = [ebp-0x18] (0x43b76a)
    }
    si = 0;                             // 0x43b77a: xor esi, esi
    let var_c: any = 0;                      // 0x43b77c: mov [ebp-0xc], esi
    let var_8: any = 1;                      // 0x43b77f: mov dword [ebp-0x8], 1
    let var_4: any = 0;                      // word [ebp-0x4]
    for (;;) {
        // 0x43b786
        var_4 = 0;                      // 0x43b786..0x43b788: xor ecx, ecx; mov word [ebp-0x4], cx
        ebx = edi.vt0(4, 0);   // 0x43b78c..0x43b795: push ecx (0); push 4; mov ecx, edi; call [edx]; mov ebx, eax
        if (ebx !== 0) {                // 0x43b797..0x43b799: test ebx, ebx; je 0x43b7b3
            // 0x43b79b..0x43b79e: test si, si; jg 0x43b8c4 (signed);
            // 0x43b7a4..0x43b7ad: mov ecx, ebx; call [edx+0x54]; test eax, eax; je 0x43b8c4
            if (i16(si) > 0 || ebx.vt54() === 0) {
                for (;;) {
                    var_4 = i16(var_4 + 1);         // 0x43b8c4: inc word [ebp-0x4]
                    ebx = edi.vt0(5, 0);   // 0x43b8c8..0x43b8d2: push 0; push 5; mov ecx, edi; call [edx]; mov ebx, eax
                    if (ebx === 0) {    // 0x43b8d4..0x43b8d6: test ebx, ebx; je 0x43b7b3
                        break;
                    }
                    // 0x43b8dc..0x43b8e3: mov cx, word [ebp-0x4]; cmp cx, si; jl 0x43b8c4 (signed)
                    if (var_4 < i16(si)) {
                        continue;
                    }
                    // 0x43b8e5..0x43b8ee: mov ecx, ebx; call [edx+0x54]; test eax, eax; je 0x43b8c4
                    if (ebx.vt54() === 0) {
                        continue;
                    }
                    break;              // 0x43b8f0: jmp 0x43b7b3
                }
            }
        }
        // 0x43b7b3..0x43b7b5: test ebx, ebx; jne 0x43b8f5
        if (ebx !== 0) {
            // 0x43b8f5..0x43b8ff: push 0; push 4; mov ecx, edi; call [edx]; mov esi, eax
            let esi: any = edi.vt0(4, 0);
            // 0x43b901..0x43b903: test esi, esi; je 0x43b7c2
            while (esi !== 0) {
                // 0x43b909..0x43b912: mov ecx, esi; call [edx+0x54]; test eax, eax; je 0x43b93f
                if (esi.vt54() !== 0) {
                    // 0x43b914..0x43b926: push ebx; mov ecx, esi; call [edx+0xe0]; mov ecx, 1; cmp eax, ecx; je 0x43b93c
                    if ((esi.vte0(ebx) | 0) === 1) {
                        var_c = 1;      // 0x43b93c: mov [ebp-0xc], ecx (1)
                    // 0x43b928..0x43b93a: push esi; mov ecx, ebx; call [edx+0xe0]; mov ecx, 1; cmp eax, ecx; jne 0x43b93f
                    } else if ((ebx.vte0(esi) | 0) === 1) {
                        var_c = 1;      // 0x43b93c: mov [ebp-0xc], ecx (1)
                    }
                }
                // 0x43b93f..0x43b949: push 0; push 5; mov ecx, edi; call [edx]; mov esi, eax
                esi = edi.vt0(5, 0);
                // 0x43b94b..0x43b953: test esi, esi; je 0x43b7c2; jmp 0x43b909
            }
            // esi = eax = 0 here; only si is reloaded at 0x43b7c2 (the upper half of esi is not used)
        } else {
            var_8 = 0;                  // 0x43b7bb: mov dword [ebp-0x8], 0
        }
        // 0x43b7c2..0x43b7c6: mov si, word [ebp-0x4]; inc si
        si = i16(var_4 + 1);
        // 0x43b7c8..0x43b7d2: cmp dword [ebp-0x8], 0; je 0x43b7d4; cmp dword [ebp-0xc], 0; je 0x43b786
        if (var_8 === 0 || var_c !== 0) {
            break;
        }
    }
    // 0x43b7d4..0x43b7d8: cmp dword [ebp-0xc], 0; jne 0x43b81f
    if (var_c !== 0) {
        // var_c is only set inside the 0x43b909 loop, which exits to 0x43b7c2 with eax = 0 (the list
        // call at 0x43b947 returned 0); 0x43b7c2..0x43b7d8 do not write eax.
        return 0;
    }
    // 0x43b7da..0x43b7ea: mov eax, [ebp-0x18]; mov ecx, [eax+0x162]; mov eax, [ecx]; call [eax+0x54];
    // test eax, eax; je 0x43b808
    if (var_18.field_0x162.vt54() !== 0) {
        // 0x43b7ec..0x43b7f5: push 4; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/4)
        // 0x43b7fa..0x43b805: push eax; push dword [ebp-0x14]; push 3; call sub_408a70; add esp, 0xc
        sub_408a70(3, var_14, sub_467000(G.data_4a0cc0, 0x13, 4));
    }
    // 0x43b808..0x43b815: mov eax, [ebp-0x18]; mov dword [eax+0x16e], 0; mov dword [eax+0x17a], 0
    var_18.field_0x16e = 0;
    var_18.field_0x17a = 0;
    return var_18;                      // eax = [ebp-0x18] (0x43b808)
}

// Port of sub_43b955 — PseudoC-result/sub_43b955.c; ghidra fcn.0043b955.c; disasm 0x43b955
// thiscall (this, s0 = object), ret 4 (0x43ba0e). Spiral search outward from the object's position
// (vt+0x60, packed x | y<<16) for a cell whose object answers vt+0x158 == 1 and vt+0x130 == 0.
// The loop has no other exit (the ring counters are int16 and wrap).
export function sub_43b955(arg1: any, arg2: any) {
    const esi = arg1;                   // 0x43b95e: mov esi, ecx
    // 0x43b960..0x43b968: mov ecx, [ebp+8]; mov eax, [ecx]; call [eax+0x60]; mov [ebp-0x18], eax
    const var_18 = arg2.getPosition();
    let var_10: any = 1;                     // 0x43b96b: mov word [ebp-0x10], 1
    let var_8: any = -1;                     // 0x43b971: mov word [ebp-0x8], 0xffff
    for (;;) {
        // 0x43b977..0x43b97f: mov ax, word [ebp-0x10]; cmp word [ebp-0x8], ax; jg 0x43ba27 (signed)
        if (!(var_8 > var_10)) {
            // 0x43b985..0x43b988: add eax, dword [ebp-0x16]; mov word [ebp-0xc], ax (low word: var_10 + y)
            const var_c = i16(var_10 + hi16s(var_18));
            // 0x43b98c..0x43b993: mov ax, word [ebp-0x8]; add eax, dword [ebp-0x18]; mov word [ebp-0xa], ax (var_8 + x)
            let var_a: any = i16(var_8 + lo16s(var_18));
            // 0x43b997..0x43b99e: mov ax, word [ebp-0x8]; add eax, dword [ebp-0x16]; mov word [ebp-0x6], ax (var_8 + y)
            const var_6 = i16(var_8 + hi16s(var_18));
            // 0x43b9a2..0x43b9a9: mov ax, word [ebp-0x10]; add eax, dword [ebp-0x18]; mov word [ebp-0x4], ax (var_10 + x)
            const var_4 = i16(var_10 + lo16s(var_18));
            do {
                // 0x43b9ad..0x43b9b5: mov ax, word [ebp-0x8]; cmp ax, word [ebp-0x10]; jg 0x43ba19 (signed)
                if (!(var_8 > var_10)) {
                    let di: any = var_6;     // 0x43b9b7: mov di, word [ebp-0x6]
                    do {
                        // 0x43b9bb..0x43b9c3: mov cx, word [ebp-0xa]; mov word [ebp-0x14], cx; mov word [ebp-0x12], di
                        const var_14 = pack16(var_a, di);
                        // 0x43b9c7..0x43b9d3: push dword [ebp-0x14]; mov ecx, esi; call sub_43bfb0; test eax, eax; je 0x43ba11
                        if (sub_43bfb0(esi, var_14) !== 0) {
                            // 0x43b9d5..0x43b9da: push dword [ebp-0x14]; mov ecx, esi; call sub_43ab00
                            // 0x43b9df..0x43b9e7: push eax; mov ecx, esi; mov edx, [esi]; call [edx+0x4]; mov ebx, eax
                            // (sub_43ab22 reads only the low word of the pushed id)
                            const ebx = esi.getObjectById(sub_43ab00(esi, var_14));
                            // 0x43b9e9..0x43b9f6: mov ecx, ebx; call [edx+0x158]; cmp eax, 1; jne 0x43ba11
                            // 0x43b9f8..0x43ba04: mov ecx, ebx; call [edx+0x130]; test eax, eax; jne 0x43ba11
                            // ebx is always a CRoad / CRoad_S when vt+0x130 runs, so no stack arg is involved: the grid
                            // (+0xe) is written only by sub_43a965 (WorldScheduler.md §B.2), with 0xea60 (0x43a91b) or the
                            // id of an object whose vt+0xc returns 1 (0x43a9f1..0x43aaaa) — only sub_402870 classes (every other
                            // world-object vt+0xc returns 0 or 2: sub_404ab0, sub_403350, sub_420970, sub_423fd0). Of those,
                            // only CRoad / CRoad_S return 1 from vt+0x158 (sub_420c40 @0x420c43; the others return 0, 2, 3, 4, 5),
                            // and every sub_402870 class has vt+0x130 = sub_402b60 (fastcall getter, plain `ret` @0x402b7c).
                            if ((ebx.getStructureKind() | 0) === 1 && ebx.getFirstOccupant() === 0) {
                                return ebx;     // 0x43ba06: mov eax, ebx
                            }
                        }
                        di = i16(di + 1);       // 0x43ba11: inc di
                    } while (di <= var_c);      // 0x43ba13..0x43ba17: cmp di, word [ebp-0xc]; jle 0x43b9bb (signed)
                }
                var_a = i16(var_a + 1);         // 0x43ba19: inc word [ebp-0xa]
                // 0x43ba1d..0x43ba25: mov ax, word [ebp-0x4]; cmp ax, word [ebp-0xa]; jge 0x43b9ad (signed)
            } while (var_4 >= var_a);
        }
        var_8 = i16(var_8 - 1);         // 0x43ba27: dec word [ebp-0x8]
        var_10 = i16(var_10 + 1);       // 0x43ba2b: inc word [ebp-0x10]; 0x43ba2f: jmp 0x43b977
    }
}

// Port of sub_43ba34 — PseudoC-result/sub_43ba34.c; ghidra fcn.0043ba34.c; disasm 0x43ba34
// thiscall (this, s0 = object), ret 4 (0x43bafb). Same spiral search as sub_43b955 with the extra
// condition vt+0x170 == 0.
export function sub_43ba34(arg1: any, arg2: any) {
    const esi = arg1;                   // 0x43ba3d: mov esi, ecx
    // 0x43ba3f..0x43ba47: mov ecx, [ebp+8]; mov eax, [ecx]; call [eax+0x60]; mov [ebp-0x18], eax
    const var_18 = arg2.getPosition();
    let var_10: any = 1;                     // 0x43ba4a: mov word [ebp-0x10], 1
    let var_8: any = -1;                     // 0x43ba50: mov word [ebp-0x8], 0xffff
    for (;;) {
        // 0x43ba56..0x43ba5e: mov ax, word [ebp-0x10]; cmp word [ebp-0x8], ax; jg 0x43bb18 (signed)
        if (!(var_8 > var_10)) {
            const var_c = i16(var_10 + hi16s(var_18));  // 0x43ba64..0x43ba67: add eax, dword [ebp-0x16]; mov word [ebp-0xc], ax
            let var_a: any = i16(var_8 + lo16s(var_18));     // 0x43ba6b..0x43ba72: add eax, dword [ebp-0x18]; mov word [ebp-0xa], ax
            const var_6 = i16(var_8 + hi16s(var_18));   // 0x43ba76..0x43ba7d: add eax, dword [ebp-0x16]; mov word [ebp-0x6], ax
            const var_4 = i16(var_10 + lo16s(var_18));  // 0x43ba81..0x43ba88: add eax, dword [ebp-0x18]; mov word [ebp-0x4], ax
            do {
                // 0x43ba8c..0x43ba94: mov ax, word [ebp-0x8]; cmp ax, word [ebp-0x10]; jg 0x43bb06 (signed)
                if (!(var_8 > var_10)) {
                    let di: any = var_6;     // 0x43ba96: mov di, word [ebp-0x6]
                    do {
                        // 0x43ba9a..0x43baa2: mov cx, word [ebp-0xa]; mov word [ebp-0x14], cx; mov word [ebp-0x12], di
                        const var_14 = pack16(var_a, di);
                        // 0x43baa6..0x43bab2: push dword [ebp-0x14]; mov ecx, esi; call sub_43bfb0; test eax, eax; je 0x43bafe
                        if (sub_43bfb0(esi, var_14) !== 0) {
                            // 0x43bab4..0x43bac6: push dword [ebp-0x14]; call sub_43ab00; push eax; call [edx+0x4]; mov ebx, eax
                            const ebx = esi.getObjectById(sub_43ab00(esi, var_14));
                            // 0x43bac8..0x43bad5: call [edx+0x158]; cmp eax, 1; jne 0x43bafe
                            // 0x43bad7..0x43bae3: call [edx+0x130]; test eax, eax; jne 0x43bafe
                            // 0x43bae5..0x43baf1: call [edx+0x170]; test eax, eax; jne 0x43bafe
                            // ebx is always a CRoad / CRoad_S when vt+0x130 runs, so no stack arg is involved: the grid
                            // (+0xe) is written only by sub_43a965 (WorldScheduler.md §B.2), with 0xea60 (0x43a91b) or the
                            // id of an object whose vt+0xc returns 1 (0x43a9f1..0x43aaaa) — only sub_402870 classes (every other
                            // world-object vt+0xc returns 0 or 2: sub_404ab0, sub_403350, sub_420970, sub_423fd0). Of those,
                            // only CRoad / CRoad_S return 1 from vt+0x158 (sub_420c40 @0x420c43; the others return 0, 2, 3, 4, 5),
                            // and every sub_402870 class has vt+0x130 = sub_402b60 (fastcall getter, plain `ret` @0x402b7c).
                            // vt+0x170 likewise runs only on CRoad (sub_420c50) / CRoad_S (sub_420c60), which take no
                            // stack arg (_abi.json stack_slots 0).
                            if ((ebx.getStructureKind() | 0) === 1 && ebx.getFirstOccupant() === 0 &&
                                ebx.isRestrictedRoad() === 0) {
                                return ebx;     // 0x43baf3: mov eax, ebx
                            }
                        }
                        di = i16(di + 1);       // 0x43bafe: inc di
                    } while (di <= var_c);      // 0x43bb00..0x43bb04: cmp di, word [ebp-0xc]; jle 0x43ba9a (signed)
                }
                var_a = i16(var_a + 1);         // 0x43bb06: inc word [ebp-0xa]
                // 0x43bb0a..0x43bb12: mov ax, word [ebp-0x4]; cmp ax, word [ebp-0xa]; jge 0x43ba8c (signed)
            } while (var_4 >= var_a);
        }
        var_8 = i16(var_8 - 1);         // 0x43bb18: dec word [ebp-0x8]
        var_10 = i16(var_10 + 1);       // 0x43bb1c: inc word [ebp-0x10]; 0x43bb20: jmp 0x43ba56
    }
}

// Port of sub_43bb25 — PseudoC-result/sub_43bb25.c; ghidra fcn.0043bb25.c; disasm 0x43bb25
// thiscall (this, s0 = object, s1), ret 8 (0x43bbe0). _abi.json q10_ecx_added (no direct call site).
// Spiral search like sub_43b955; the condition is vt+0x15c(s1) != 0 and vt+0x130 == 0.
export function sub_43bb25(arg1: any, arg2: any, arg3: any) {
    const esi = arg1;                   // 0x43bb2e: mov esi, ecx
    // 0x43bb30..0x43bb38: mov ecx, [ebp+8]; mov eax, [ecx]; call [eax+0x60]; mov [ebp-0x18], eax
    const var_18 = arg2.vt60();
    let var_10: any = 1;                     // 0x43bb3b: mov word [ebp-0x10], 1
    let var_8: any = -1;                     // 0x43bb41: mov word [ebp-0x8], 0xffff
    for (;;) {
        // 0x43bb47..0x43bb4f: mov ax, word [ebp-0x10]; cmp word [ebp-0x8], ax; jg 0x43bbf9 (signed)
        if (!(var_8 > var_10)) {
            const var_c = i16(var_10 + hi16s(var_18));  // 0x43bb55..0x43bb58: add eax, dword [ebp-0x16]; mov word [ebp-0xc], ax
            let var_a: any = i16(var_8 + lo16s(var_18));     // 0x43bb5c..0x43bb63: add eax, dword [ebp-0x18]; mov word [ebp-0xa], ax
            const var_6 = i16(var_8 + hi16s(var_18));   // 0x43bb67..0x43bb6e: add eax, dword [ebp-0x16]; mov word [ebp-0x6], ax
            const var_4 = i16(var_10 + lo16s(var_18));  // 0x43bb72..0x43bb79: add eax, dword [ebp-0x18]; mov word [ebp-0x4], ax
            do {
                // 0x43bb7d..0x43bb85: mov ax, word [ebp-0x8]; cmp ax, word [ebp-0x10]; jg 0x43bbeb (signed)
                if (!(var_8 > var_10)) {
                    let di: any = var_6;     // 0x43bb87: mov di, word [ebp-0x6]
                    do {
                        // 0x43bb8b..0x43bb93: mov cx, word [ebp-0xa]; mov word [ebp-0x14], cx; mov word [ebp-0x12], di
                        const var_14 = pack16(var_a, di);
                        // 0x43bb97..0x43bba3: push dword [ebp-0x14]; mov ecx, esi; call sub_43bfb0; test eax, eax; je 0x43bbe3
                        if (sub_43bfb0(esi, var_14) !== 0) {
                            // 0x43bba5..0x43bbad: push dword [ebp+0xc]; push dword [ebp-0x14]; mov ecx, esi; call sub_43ab00 (ret 4)
                            // 0x43bbb2..0x43bbba: push eax; mov ecx, esi; call [edx+0x4] (sub_43ab22, ret 4); mov ebx, eax
                            const ebx = esi.getObjectById(sub_43ab00(esi, var_14));
                            // 0x43bbbc..0x43bbc8: mov ecx, ebx; call [edx+0x15c]; test eax, eax; je 0x43bbe3.
                            // Stack-sharing (§7a): s1 pushed at 0x43bba5 survives sub_43ab00 and [edx+0x4] and is the
                            // stack arg of [edx+0x15c] (its targets in _vtables.json, e.g. sub_402c10, take (ecx, s0), ret 4).
                            // ebx is always a grid object, i.e. a sub_402870 class (see sub_43b955: the grid holds only ids of
                            // objects whose vt+0xc returns 1). Their +0x15c targets (sub_402c10, sub_42a143, sub_432e13,
                            // sub_432e80, sub_420c80, sub_422e57) all take one stack slot (ret 4), so s1 is consumed here;
                            // the 0-slot target sub_42b500 belongs to mobiles, which are never in the grid.
                            // 0x43bbca..0x43bbd6: mov ecx, ebx; call [edx+0x130]; test eax, eax; jne 0x43bbe3
                            if (ebx.vt15c(arg3) !== 0 && ebx.vt130() === 0) {
                                return ebx;     // 0x43bbd8: mov eax, ebx
                            }
                        }
                        di = i16(di + 1);       // 0x43bbe3: inc di
                    } while (di <= var_c);      // 0x43bbe5..0x43bbe9: cmp di, word [ebp-0xc]; jle 0x43bb8b (signed)
                }
                var_a = i16(var_a + 1);         // 0x43bbeb: inc word [ebp-0xa]
                // 0x43bbef..0x43bbf7: mov ax, word [ebp-0x4]; cmp ax, word [ebp-0xa]; jge 0x43bb7d (signed)
            } while (var_4 >= var_a);
        }
        var_8 = i16(var_8 - 1);         // 0x43bbf9: dec word [ebp-0x8]
        var_10 = i16(var_10 + 1);       // 0x43bbfd: inc word [ebp-0x10]; 0x43bc01: jmp 0x43bb47
    }
}

// Port of sub_43bc06 — PseudoC-result/sub_43bc06.c; ghidra fcn.0043bc06.c; disasm 0x43bc06
// thiscall (this, s0 = x (low word used), s1 = y (low word used)), ret 8 (0x43bcb4). Spiral search
// outward from (x, y) with the sub_43b955 condition (vt+0x158 == 1, vt+0x130 == 0).
export function sub_43bc06(arg1: any, arg2: any, arg3: any) {
    const esi = arg1;                   // 0x43bc0f: mov esi, ecx
    let var_10: any = 1;                     // 0x43bc11: mov word [ebp-0x10], 1
    let var_8: any = -1;                     // 0x43bc17: mov word [ebp-0x8], 0xffff
    for (;;) {
        // 0x43bc1d..0x43bc25: mov ax, word [ebp-0x10]; cmp word [ebp-0x8], ax; jg 0x43bccd (signed)
        if (!(var_8 > var_10)) {
            const var_c = i16(var_10 + lo16s(arg3));    // 0x43bc2b..0x43bc2e: add eax, dword [ebp+0xc]; mov word [ebp-0xc], ax
            let var_a: any = i16(var_8 + lo16s(arg2));       // 0x43bc32..0x43bc39: add eax, dword [ebp+0x8]; mov word [ebp-0xa], ax
            const var_6 = i16(var_8 + lo16s(arg3));     // 0x43bc3d..0x43bc44: add eax, dword [ebp+0xc]; mov word [ebp-0x6], ax
            const var_4 = i16(var_10 + lo16s(arg2));    // 0x43bc48..0x43bc4f: add eax, dword [ebp+0x8]; mov word [ebp-0x4], ax
            do {
                // 0x43bc53..0x43bc5b: mov ax, word [ebp-0x8]; cmp ax, word [ebp-0x10]; jg 0x43bcbf (signed)
                if (!(var_8 > var_10)) {
                    let di: any = var_6;     // 0x43bc5d: mov di, word [ebp-0x6]
                    do {
                        // 0x43bc61..0x43bc69: mov cx, word [ebp-0xa]; mov word [ebp-0x14], cx; mov word [ebp-0x12], di
                        const var_14 = pack16(var_a, di);
                        // 0x43bc6d..0x43bc79: push dword [ebp-0x14]; mov ecx, esi; call sub_43bfb0; test eax, eax; je 0x43bcb7
                        if (sub_43bfb0(esi, var_14) !== 0) {
                            // 0x43bc7b..0x43bc8d: push dword [ebp-0x14]; call sub_43ab00; push eax; call [edx+0x4]; mov ebx, eax
                            const ebx = esi.getObjectById(sub_43ab00(esi, var_14));
                            // 0x43bc8f..0x43bc9c: call [edx+0x158]; cmp eax, 1; jne 0x43bcb7
                            // 0x43bc9e..0x43bcaa: call [edx+0x130]; test eax, eax; jne 0x43bcb7
                            // ebx is always a CRoad / CRoad_S when vt+0x130 runs, so no stack arg is involved: the grid
                            // (+0xe) is written only by sub_43a965 (WorldScheduler.md §B.2), with 0xea60 (0x43a91b) or the
                            // id of an object whose vt+0xc returns 1 (0x43a9f1..0x43aaaa) — only sub_402870 classes (every other
                            // world-object vt+0xc returns 0 or 2: sub_404ab0, sub_403350, sub_420970, sub_423fd0). Of those,
                            // only CRoad / CRoad_S return 1 from vt+0x158 (sub_420c40 @0x420c43; the others return 0, 2, 3, 4, 5),
                            // and every sub_402870 class has vt+0x130 = sub_402b60 (fastcall getter, plain `ret` @0x402b7c).
                            if ((ebx.getStructureKind() | 0) === 1 && ebx.getFirstOccupant() === 0) {
                                return ebx;     // 0x43bcac: mov eax, ebx
                            }
                        }
                        di = i16(di + 1);       // 0x43bcb7: inc di
                    } while (di <= var_c);      // 0x43bcb9..0x43bcbd: cmp di, word [ebp-0xc]; jle 0x43bc61 (signed)
                }
                var_a = i16(var_a + 1);         // 0x43bcbf: inc word [ebp-0xa]
                // 0x43bcc3..0x43bccb: mov ax, word [ebp-0x4]; cmp ax, word [ebp-0xa]; jge 0x43bc53 (signed)
            } while (var_4 >= var_a);
        }
        var_8 = i16(var_8 - 1);         // 0x43bccd: dec word [ebp-0x8]
        var_10 = i16(var_10 + 1);       // 0x43bcd1: inc word [ebp-0x10]; 0x43bcd5: jmp 0x43bc1d
    }
}

// Port of sub_43bce0 — PseudoC-result/sub_43bce0.c; ghidra fcn.0043bce0.c; disasm 0x43bce0
// thiscall (this, s0 = object), ret 4 (0x43bd7d). Fills the object's square footprint (size vt+0x64,
// anchored at vt+0x60, extending to lower x/y) with new CEmptyLot objects, then removes the object.
export function sub_43bce0(arg1: any, arg2: any) {
    const var_c = arg1;                 // 0x43bce9: mov [ebp-0xc], ecx
    const ebx = arg2;                   // 0x43bcec: mov ebx, [ebp+8]
    let var_8: any = 0;                      // 0x43bcef..0x43bcf1: xor eax, eax; mov word [ebp-0x8], ax
    // 0x43bcf5..0x43bd01: mov ecx, ebx; call [edx+0x64]; xor ecx, ecx; cmp ax, cx; jle 0x43bd6e (signed)
    if (lo16s(ebx.getFootprintSize()) > 0) {
        do {
            let di: any = 0;                 // 0x43bd03: xor edi, edi
            // 0x43bd05..0x43bd0f: mov ecx, ebx; call [edx+0x64]; cmp ax, di; jle 0x43bd5d (signed)
            if (lo16s(ebx.getFootprintSize()) > di) {
                do {
                    // 0x43bd11..0x43bd18: mov ecx, ebx; call [edx+0x60]; mov [ebp-0x4], eax
                    let var_4: any = ebx.getPosition();
                    // 0x43bd1b..0x43bd1f: mov cx, word [ebp-0x8]; sub word [ebp-0x4], cx
                    var_4 = setLo16(var_4, lo16s(var_4) - var_8);
                    // 0x43bd23: sub word [ebp-0x2], di
                    var_4 = setHi16(var_4, hi16s(var_4) - di);
                    // 0x43bd27..0x43bd2e: push 0x44; call operator new; add esp, 4
                    let esi: any = sub_46a378(0x44);
                    if (esi) {          // 0x43bd31..0x43bd35: mov esi, eax; test esi, esi; je 0x43bd46
                        zeroInit(esi, 'CEmptyLot');     // decision X2 (ctor sub_420940 = CEmptyLot)
                        // 0x43bd37..0x43bd44: push dword [ebp-0x4]; push dword [ebp-0xc]; mov ecx, esi;
                        // call sub_420940 (ret 8); mov esi, eax
                        esi = sub_420940(esi, var_c, var_4);
                    }
                    // 0x43bd46..0x43bd4a: push esi; mov ecx, [ebp-0xc]; call sub_43a990 (ret 4)
                    sub_43a990(var_c, esi);
                    di = i16(di + 1);   // 0x43bd4f: inc di
                    // 0x43bd51..0x43bd5b: mov ecx, ebx; call [edx+0x64]; cmp ax, di; jg 0x43bd11 (signed)
                } while (lo16s(ebx.getFootprintSize()) > di);
            }
            var_8 = i16(var_8 + 1);     // 0x43bd5d: inc word [ebp-0x8]
            // 0x43bd61..0x43bd6c: mov ecx, ebx; call [eax+0x64]; cmp ax, word [ebp-0x8]; jg 0x43bd03 (signed)
        } while (lo16s(ebx.getFootprintSize()) > var_8);
    }
    // 0x43bd6e..0x43bd72: push ebx; mov ecx, [ebp-0xc]; call sub_43ab50 (ret 4); eax not written afterwards
    return sub_43ab50(var_c, ebx);
}

// Port of sub_43bd80 — PseudoC-result/sub_43bd80.c; ghidra fcn.0043bd80.c; disasm 0x43bd80
// thiscall (this, s0 = source of packed start positions, s1 = count (read as word)), ret 8 (0x43bdb4).
// Copies count dwords into +0x1a8 (no bound check against its 200 entries) and stores count in +0x4c8.
export function sub_43bd80(arg1: any, arg2: any, arg3: any) {
    const var_4 = arg1;                 // 0x43bd84: mov [ebp-0x4], ecx
    // 0x43bd87..0x43bd8e: movsx eax, word [ebp+0xc]; shl eax, 2; push eax
    const eax_n = i16(arg3) << 2;
    // 0x43bd8f..0x43bd9b: push dword [ebp+8]; mov eax, [ebp-0x4]; add eax, 0x1a8; push eax; call sub_469380
    // (memcpy, cdecl; its 0xc bytes are popped at 0x43bdae). &this->field_0x1a8 is the embedded array itself (§4).
    // UNVERIFIED: original can overflow field_0x1a8 here when count > 200 (decision X8).
    // The only caller (sub_403690 0x4036bd) passes elemPtr(CControl_Id01.field_0x754e, 0, 4), an array of 4-byte
    // {int16, int16} structs; field_0x1a8 is a Uint32Array per _layouts.json, so sub_469380 serializes the records
    // into its bytes (struct<->bytes, §12b).
    sub_469380(var_4.field_0x1a8, arg2, eax_n);
    const ax = lo16s(arg3);             // 0x43bda0: mov ax, word [ebp+0xc]
    var_4.field_0x4c8 = ax;             // 0x43bda4..0x43bda7: mov ecx, [ebp-0x4]; mov word [ecx+0x4c8], ax
    // eax = upper half of sub_469380's return (the dst pointer) | ax; the pointer half is not representable.
    // No caller uses the result (CControl_Id01 sub_403690 0x4036bd). Returns the ax value.
    return ax;
}

// Port of sub_43bdb7 — PseudoC-result/sub_43bdb7.c; ghidra fcn.0043bdb7.c; disasm 0x43bdb7
// thiscall (this, s0 = uint32* out (ref, §4)), ret 4 (0x43be80 / 0x43be98). Picks a start position
// whose cell object has vt+0x78 == 0 (random pick when +0x4ca != 0, else the first). Returns 1 and
// writes the packed position to *out, or returns 0 if every position is taken.
export function sub_43bdb7(arg1: any, arg2: any) {
    const ebx = arg1;                   // 0x43bdc0: mov ebx, ecx
    let var_14: any = 0;                     // 0x43bdc2..0x43bdc4: xor ecx, ecx; mov word [ebp-0x14], cx
    let si: any = 0;                         // 0x43bdc8: mov esi, ecx
    // 0x43bdca..0x43bdd1: cmp word [ebx+0x4c8], cx; jle 0x43be13 (signed)
    if (i16(ebx.field_0x4c8) > 0) {
        // 0x43bdd3..0x43bdd9: lea ecx, [ebx+0x4c8]; mov [ebp-0x10], ecx (register caching only)
        do {
            // 0x43bddc..0x43bde8: movsx ecx, si; push dword [ebx+4*ecx+0x1a8]; mov ecx, ebx; call sub_43ab00
            // 0x43bded..0x43bdf5: push eax; mov ecx, ebx; mov edx, [ebx]; call [edx+0x4]; mov edi, eax
            const edi = ebx.getObjectById(sub_43ab00(ebx, ebx.field_0x1a8[i16(si)] | 0));
            // 0x43bdf7..0x43be02: mov ecx, edi; call [edx+0x78]; test eax, eax; jne 0x43be06; inc word [ebp-0x14]
            if (edi.getOwner() === 0) {
                var_14 = i16(var_14 + 1);
            }
            si = i16(si + 1);           // 0x43be06: inc si
            // 0x43be08..0x43be11: mov ecx, [ebp-0x10]; mov cx, word [ecx]; cmp cx, si; jg 0x43bddc (signed)
        } while (i16(ebx.field_0x4c8) > si);
    }
    // 0x43be13..0x43be18: cmp word [ebp-0x14], 0; je 0x43be90
    if (var_14 === 0) {
        return 0;                       // 0x43be90: xor eax, eax
    }
    // 0x43be1a..0x43be22: cmp word [ebx+0x4ca], 0; jne 0x43be9b
    if (i16(ebx.field_0x4ca) !== 0) {
        let edi: any;
        do {
            // 0x43be9b..0x43bea7: lea eax, [ebx+0x4c8]; mov [ebp-0x4], eax; mov ecx, [ebp-0x4]; push dword [ecx]
            // (the dword push also covers +0x4ca; sub_43b187 reads only the low word — decision X1)
            // 0x43bea9..0x43beb0: mov ecx, ebx; call sub_43b187 (ret 4; ecx not read); mov esi, eax
            si = sub_43b187(ebx.field_0x4c8);
            // 0x43beb2..0x43beca: mov ecx, esi; movsx ecx, cx; push dword [ebx+4*ecx+0x1a8]; call sub_43ab00;
            // push eax; mov ecx, ebx; call [edx+0x4]; mov edi, eax
            edi = ebx.getObjectById(sub_43ab00(ebx, ebx.field_0x1a8[i16(si)] | 0));
            // 0x43becf..0x43bed8: mov ecx, edi; call [edx+0x78]; test eax, eax; jne 0x43bea4
        } while (edi.getOwner() !== 0);
        // 0x43beda: jmp 0x43be66
    } else {
        si = 0;                         // 0x43be24: xor esi, esi
        // 0x43be26..0x43be2d: cmp word [ebx+0x4c8], si; jle 0x43be90 (signed)
        if (!(i16(ebx.field_0x4c8) > 0)) {
            return 0;                   // 0x43be90: xor eax, eax
        }
        // 0x43be2f..0x43be3e: lea of +0x1a8 / +0x4c8 into [ebp-0xc] / [ebp-0x8] (register caching only)
        for (;;) {
            // 0x43be41..0x43be4c: movsx ecx, si; mov edx, [ebp-0xc]; push dword [edx+4*ecx]; mov ecx, ebx; call sub_43ab00
            // 0x43be51..0x43be59: push eax; mov ecx, ebx; call [edx+0x4]; mov edi, eax
            const edi = ebx.getObjectById(sub_43ab00(ebx, ebx.field_0x1a8[i16(si)] | 0));
            // 0x43be5b..0x43be64: mov ecx, edi; call [edx+0x78]; test eax, eax; jne 0x43be83
            if (edi.getOwner() === 0) {
                break;                  // -> 0x43be66
            }
            si = i16(si + 1);           // 0x43be83: inc si
            // 0x43be85..0x43be8e: mov ecx, [ebp-0x8]; mov cx, word [ecx]; cmp cx, si; jg 0x43be41 (signed)
            if (!(i16(ebx.field_0x4c8) > si)) {
                return 0;               // 0x43be90: xor eax, eax
            }
        }
    }
    // 0x43be66..0x43be73: movsx ecx, si; mov ecx, [ebx+4*ecx+0x1a8]; mov edx, [ebp+8]; mov [edx], ecx
    arg2.set(ebx.field_0x1a8[i16(si)]);
    return 1;                           // 0x43be75: mov eax, 1
}

// Port of sub_43bee0 — PseudoC-result/sub_43bee0.c; ghidra fcn.0043bee0.c; disasm 0x43bee0
// thiscall (this), ret (0x43bfac); _abi.json returns "none". Sets +0x16e = 1 and prints the end-of-game
// message (string 0x13/5 with the local player's name) at the local player's kind-9 object position.
export function sub_43bee0(arg1: any) {
    const var_104 = new Int8Array(0x100);   // [ebp-0x104] stack char buffer (0x43bee3: sub esp, 0x104)
    const edi = arg1;                   // 0x43beec: mov edi, ecx
    edi.field_0x16e = 1;                // 0x43beee: mov dword [edi+0x16e], 1
    // 0x43bef8..0x43befd: mov eax, [0x48d2cc]; mov [ebp-0x4], eax (_globals.json 0x48d2cc: read-only, init 0)
    let var_4: any = ro_i32(0x48d2cc);
    // 0x43bf00..0x43bf09: mov ecx, edi; call sub_43c184; test eax, eax; je 0x43bf61
    if (sub_43c184(edi) !== 0) {
        // 0x43bf0b..0x43bf13: push 0; push 4; push 0; mov ecx, edi; call sub_43aef0 (ret 4: pops only the 0).
        // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
        const esi = sub_43aef0(edi, 0);     // 0x43bf18: mov esi, eax
        let ebx: any = esi.seek(4, 0);   // 0x43bf1a..0x43bf20: mov ecx, esi; call [edx]; mov ebx, eax
        // 0x43bf22..0x43bf24: test ebx, ebx; je 0x43bf61
        while (ebx !== 0) {
            // 0x43bf26..0x43bf2f: mov ecx, ebx; mov edx, [ebx]; call [edx]; cmp eax, 9; jne 0x43bf51
            if ((ebx.getKind() | 0) === 9) {
                // 0x43bf31..0x43bf38: mov ecx, ebx; call [edx+0x78]; push eax
                const eax_78 = ebx.getOwner();
                // 0x43bf39..0x43bf45: mov ecx, edi; call sub_43c184; mov ecx, eax; pop eax; cmp eax, ecx; jne 0x43bf51
                if (eax_78 === sub_43c184(edi)) {
                    var_4 = ebx.getPosition();  // 0x43bf47..0x43bf4e: mov ecx, ebx; call [edx+0x60]; mov [ebp-0x4], eax
                }
            }
            // 0x43bf51..0x43bf5b: push 0; push 5; mov ecx, esi; call [edx]; mov ebx, eax
            ebx = esi.seek(5, 0);
            // 0x43bf5d..0x43bf5f: test ebx, ebx; jne 0x43bf26
        }
    }
    const ebx_p = sub_43c184(edi);      // 0x43bf61..0x43bf68: mov ecx, edi; call sub_43c184; mov ebx, eax
    // 0x43bf6a..0x43bf71: mov ecx, ebx; mov edx, [ebx]; call [edx+0x74]; push eax
    const eax_name = ebx_p.getName();
    // 0x43bf72: push 0x476950 (image cstr "«Чикаго, 1932: ..." in cp1251, reko 0x476950)
    // 0x43bf77..0x43bf80: push 5; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/5)
    const eax_fmt = sub_467000(G.data_4a0cc0, 0x13, 5);
    // 0x43bf85..0x43bf8d: push eax; lea ecx, [ebp-0x104]; push ecx; call sub_46956c (sprintf).
    // Stack-sharing (_abi.md §8): 0x476950 (0x43bf72) and the name (0x43bf71) survived sub_467000 and are
    // sprintf's 3rd and 4th slots.
    sub_46956c(var_104, eax_fmt, 0x476950, eax_name);
    // 0x43bf92..0x43bfa3: lea ecx, [ebp-0x104]; push ecx; push dword [ebp-0x4]; push 0; call sub_408a70;
    // add esp, 0x1c (sprintf's 4 + sub_408a70's 3 slots)
    sub_408a70(0, var_4, var_104);
    return; // eax not set: original returns caller's stale eax (sub_408a70 returns none)
}

// Port of sub_43bfb0 — PseudoC-result/sub_43bfb0.c; ghidra fcn.0043bfb0.c; disasm 0x43bfb0
// thiscall (this, s0 = packed x | y<<16), ret 4 (0x43bfee). InBounds: 0 <= x < W and 0 <= y < H.
export function sub_43bfb0(arg1: any, arg2: any) {
    let ax: any = lo16s(arg2);               // 0x43bfb8: mov ax, word [ebp+8]
    // 0x43bfbc..0x43bfc1: xor ecx, ecx; cmp ax, cx; js 0x43bfe1
    if (ax < 0) {
        return 0;                       // 0x43bfe1: xor eax, eax
    }
    const dx = hi16s(arg2);             // 0x43bfc3: mov dx, word [ebp+0xa]
    if (dx < 0) {                       // 0x43bfc7..0x43bfca: cmp dx, cx; js 0x43bfe1
        return 0;
    }
    const bx = i16(arg1.field_0x6);     // 0x43bfcc..0x43bfcf: mov ecx, [ebp-0x4]; mov bx, word [ecx+0x6]
    if (bx <= ax) {                     // 0x43bfd3..0x43bfd6: cmp bx, ax; jle 0x43bfe1 (signed)
        return 0;
    }
    ax = i16(arg1.field_0x8);           // 0x43bfd8: mov ax, word [ecx+0x8]
    if (ax > dx) {                      // 0x43bfdc..0x43bfdf: cmp ax, dx; jg 0x43bfe5 (signed)
        return 1;                       // 0x43bfe5: mov eax, 1
    }
    return 0;                           // 0x43bfe1: xor eax, eax
}

// Port of sub_43bff1 — PseudoC-result/sub_43bff1.c; ghidra fcn.0043bff1.c; disasm 0x43bff1
// thiscall (this, s0 = id (read as word)), ret 4 (0x43c023 / 0x43c03d). Returns the first object of
// list 2 whose vt+0x88 equals the id (16-bit compare), or 0.
export function sub_43bff1(arg1: any, arg2: any) {
    const var_4 = arg1;                 // 0x43bff8: mov [ebp-0x4], ecx
    const di = lo16u(arg2);             // 0x43bffb: mov di, word [ebp+8]
    // 0x43bfff..0x43c008: push 0; push 4; push 2; mov ecx, [ebp-0x4]; call sub_43aef0 (ret 4: pops only the 2).
    // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
    const esi = sub_43aef0(var_4, 2);   // 0x43c00d: mov esi, eax
    let ebx: any = esi.vt0(4, 0);   // 0x43c00f..0x43c015: mov ecx, esi; call [edx]; mov ebx, eax
    // 0x43c017..0x43c019: test ebx, ebx; jne 0x43c026
    while (ebx !== 0) {
        // 0x43c026..0x43c033: mov ecx, ebx; call [edx+0x88]; cmp ax, di; jne 0x43c040
        if (lo16u(ebx.vt88()) === di) {
            return ebx;                 // 0x43c035: mov eax, ebx
        }
        // 0x43c040..0x43c04a: push 0; push 5; mov ecx, esi; call [edx]; mov ebx, eax
        ebx = esi.vt0(5, 0);
        // 0x43c04c..0x43c050: test ebx, ebx; jne 0x43c026; jmp 0x43c01b
    }
    return 0;                           // 0x43c01b: xor eax, eax
}

// Port of sub_43c052 — PseudoC-result/sub_43c052.c; ghidra fcn.0043c052.c; disasm 0x43c052
// thiscall (this, s0 = id, s1 = flag (read as word)), ret 8 (0x43c110). Finds the list-2 object with
// that id; if it is alive, prints message 0x13/6 (flag != 0) or 0x13/7 and removes it (sub_43b711).
export function sub_43c052(arg1: any, arg2: any, arg3: any) {
    const var_200 = new Int8Array(0x100);   // [ebp-0x200] stack char[0x100]
    const var_100 = new Int8Array(0x100);   // [ebp-0x100] stack char[0x100] (0x43c055: sub esp, 0x204)
    const var_204 = arg1;               // 0x43c05d: mov [ebp-0x204], ecx
    // 0x43c063..0x43c071: push dword [ebp+8]; mov ecx, [ebp-0x204]; call sub_43bff1 (ret 4); mov ebx, eax
    const ebx = sub_43bff1(var_204, arg2);
    const esi = ro_i32(0x48d2d0);       // 0x43c073: mov esi, [0x48d2d0] (_globals.json 0x48d2d0: read-only, init -1)
    if (ebx === 0) {                    // 0x43c079..0x43c07b: test ebx, ebx; je 0x43c10b
        return ebx;                     // eax = ebx = 0 (0x43c071)
    }
    // 0x43c081..0x43c08a: mov ecx, ebx; mov edx, [ebx]; call [edx+0x54]; test eax, eax; je 0x43c10b
    const eax_54 = ebx.vt54();
    if (eax_54 === 0) {
        return eax_54;                  // eax = 0 (the vt+0x54 result)
    }
    // 0x43c08c..0x43c091: cmp word [ebp+0xc], 0; je 0x43c0ca
    if (lo16u(arg3) !== 0) {
        // 0x43c093..0x43c09a: mov ecx, ebx; call [edx+0x74]; push eax
        const eax_name = ebx.vt74();
        // 0x43c09b..0x43c0a4: push 6; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/6)
        const eax_fmt = sub_467000(G.data_4a0cc0, 0x13, 6);
        // 0x43c0a9..0x43c0b1: push eax; lea ecx, [ebp-0x200]; push ecx; call sub_46956c (sprintf).
        // Stack-sharing (_abi.md §8): the name pushed at 0x43c09a is sprintf's 3rd slot.
        sub_46956c(var_200, eax_fmt, eax_name);
        // 0x43c0b6..0x43c0c5: lea ecx, [ebp-0x200]; push ecx; push esi; push 1; call sub_408a70; add esp, 0x18
        sub_408a70(1, esi, var_200);
    } else {
        // 0x43c0ca..0x43c0d1: mov ecx, ebx; call [edx+0x74]; push eax
        const eax_name = ebx.vt74();
        // 0x43c0d2..0x43c0db: push 7; push 0x13; mov ecx, 0x4a0cc0; call sub_467000 (string 0x13/7)
        const eax_fmt = sub_467000(G.data_4a0cc0, 0x13, 7);
        // 0x43c0e0..0x43c0e8: push eax; lea ecx, [ebp-0x100]; push ecx; call sub_46956c (sprintf).
        // Stack-sharing (_abi.md §8): the name pushed at 0x43c0d1 is sprintf's 3rd slot.
        sub_46956c(var_100, eax_fmt, eax_name);
        // 0x43c0ed..0x43c0fc: lea ecx, [ebp-0x100]; push ecx; push esi; push 1; call sub_408a70; add esp, 0x18
        sub_408a70(1, esi, var_100);
    }
    // 0x43c0ff..0x43c106: push ebx; mov ecx, [ebp-0x204]; call sub_43b711 (ret 4); eax not written afterwards
    return sub_43b711(var_204, ebx);
}

// Port of sub_43c113 — PseudoC-result/sub_43c113.c; ghidra fcn.0043c113.c; disasm 0x43c113
// thiscall (this, s0 = index (full dword)), ret 4 (0x43c12b). Returns word +0x4f2[index] in ax.
export function sub_43c113(arg1: any, arg2: any) {
    const eax = arg2;                   // 0x43c11a: mov eax, [ebp+8]
    // 0x43c11d..0x43c120: mov ecx, [ebp-0x4]; mov ax, word [ecx+2*eax+0x4f2]
    // eax keeps the upper half of the index (callers use only ax).
    return ((eax & 0xffff0000) | lo16u(arg1.field_0x4f2[eax])) | 0;
}

// Port of sub_43c130 — PseudoC-result/sub_43c130.c; ghidra fcn.0043c130.c; disasm 0x43c130
// thiscall (this, s0 = index (full dword), s1 = value (read as word)), ret 8 (0x43c14c). ax-only return.
export function sub_43c130(arg1: any, arg2: any, arg3: any) {
    const ax = lo16s(arg3);             // 0x43c137: mov ax, word [ebp+0xc]
    const ecx = arg2;                   // 0x43c13b: mov ecx, [ebp+8]
    arg1.field_0x4f2[ecx] = ax;         // 0x43c13e..0x43c141: mov edx, [ebp-0x4]; mov word [edx+2*ecx+0x4f2], ax
    // ax-only return (_conventions.md §7a): upper eax bits are the caller's stale eax
    return lo16u(ax);
}

// Port of sub_43c150 — PseudoC-result/sub_43c150.c; ghidra fcn.0043c150.c; disasm 0x43c150
// thiscall (this, s0 = CPtr* out), ret 4 (0x43c16a). Copies the game time (+0x166) to *out; returns out.
export function sub_43c150(arg1: any, arg2: any) {
    // 0x43c157..0x43c15a: mov eax, [ebp-0x4]; mov eax, [eax+0x166]
    const eax = arg1.field_0x166.field_0x0;
    arg2.field_0x0 = eax;               // 0x43c160..0x43c163: mov ecx, [ebp+8]; mov [ecx], eax
    return arg2;                        // 0x43c165: mov eax, ecx
}

// Port of sub_43c170 — PseudoC-result/sub_43c170.c; ghidra fcn.0043c170.c; disasm 0x43c170
// thiscall (this), ret (0x43c183). Returns the game time value (+0x166).
export function sub_43c170(arg1: any) {
    return arg1.field_0x166.field_0x0;  // 0x43c177..0x43c17a: mov eax, [ebp-0x4]; mov eax, [eax+0x166]
}

// Port of sub_43c184 — PseudoC-result/sub_43c184.c; ghidra fcn.0043c184.c; disasm 0x43c184
// thiscall (this), ret (0x43c197). Returns the local player object (+0x162).
export function sub_43c184(arg1: any) {
    return arg1.field_0x162;            // 0x43c18b..0x43c18e: mov eax, [ebp-0x4]; mov eax, [eax+0x162]
}

// Port of sub_43c198 — PseudoC-result/sub_43c198.c; ghidra fcn.0043c198.c; disasm 0x43c198
// thiscall (this, s0 = object), ret 4 (0x43c1af). Inserts the object into list 0xe (sub_43ae61).
export function sub_43c198(arg1: any, arg2: any) {
    // 0x43c19f..0x43c1a7: push 0xe; push dword [ebp+8]; mov ecx, [ebp-0x4]; call sub_43ae61 (ret 8);
    // eax not written afterwards
    return sub_43ae61(arg1, arg2, 0xe);
}

// Port of sub_43c1b2 — PseudoC-result/sub_43c1b2.c; ghidra fcn.0043c1b2.c; disasm 0x43c1b2
// thiscall (this = CWorld in ecx, `mov edi, ecx` 0x43c1c2), plain `ret` (0x43c200 / 0x43c2b0).
// Walks object list 0xe (this+0x1a+0xe*0x14) with CObList slot 0 (op 4 = first, op 5 = next) until an
// object's slot 0 (called with the world) returns nonzero; then that object's slot +4 (called with the
// local player +0x162) selects SUCCESSTEXT (type 3) or FAILURETEXT (type 2) from the current episode file
// data_48d1f4[+0x50a], which is posted through sub_408a70. Finally +0x16e and +0x17a are cleared.
export function sub_43c1b2(ecx: any) {
    sub_46ca33();                                       // 0x43c1b5..0x43c1ba: mov eax, 0x200c; call sub_46ca33 (stack probe)
    const edi = ecx;                                    // 0x43c1c2: mov edi, ecx
    // 0x43c1c4..0x43c1cc: push 0; push 4; push 0xe; ecx = edi; call sub_43aef0 (ret 4: pops 0xe only)
    const esi = sub_43aef0(edi, 0xe);                   // 0x43c1d1: mov esi, eax (CObList this+0x1a+0xe*0x14)
    // 0x43c1d3..0x43c1d7: ecx = esi; call [vt+0x0] (CObList sub_4169b0, ret 8) — stack sharing (§7a,
    // _abi.md §8 proven): the `push 4` @0x43c1c6 and `push 0` @0x43c1c4 left by sub_43aef0 are its arguments.
    let ebx: any = esi.seek(4, 0);              // 0x43c1d9: mov ebx, eax
    if (ebx === 0) {                                    // 0x43c1db..0x43c1dd: test ebx, ebx; je 0x43c1fa
        return ebx;                                     // 0x43c1fa..0x43c200: eax = ebx = 0
    }
    for (;;) {
        // 0x43c1df..0x43c1e4: push edi; ecx = ebx; call [vt+0x0]
        // List 0xe is filled only by sub_43c198 (0x43c19f push 0xe; the only sub_43ae61 call with index 0xe, and no
        // other code inserts into this+0x132 = this+0x1a+0xe*0x14). Its callers (0x40456d, 0x4674c5..0x467cc5) insert only CNetMsg_49xxxx
        // objects (base 0x491370: 0x49137c 0x491394 0x4913ac 0x4913b8 0x4913c4 0x4913d0 0x4913dc 0x4913e8 0x491400
        // 0x49140c 0x491418 0x491424), whose slot +0x0 and slot +0x4 all pop exactly one slot (_abi.json stack_slots 1),
        // so the one pushed slot (edi) is the whole argument.
        const eax = ebx.isEpisodeEndMet(edi);
        if (eax !== 0) break;                           // 0x43c1e6..0x43c1e8: test eax, eax; jne 0x43c201
        // 0x43c1ea..0x43c1f2: push 0; push 5; ecx = esi; call [vt+0x0] (CObList sub_4169b0, ret 8)
        ebx = esi.seek(5, 0);               // 0x43c1f4: mov ebx, eax
        if (ebx === 0) {                                // 0x43c1f6..0x43c1f8: test ebx, ebx; jne 0x43c1df
            return ebx;                                 // 0x43c1fa..0x43c200: eax = ebx = 0
        }
    }
    const var_200c = ro_i32(0x48d2d4);                  // 0x43c201..0x43c207: mov ecx, [0x48d2d4]; mov [ebp-0x200c], ecx (read-only, init 0xffffffff)
    // 0x43c20d..0x43c217: push dword [edi+0x162]; ecx = ebx; call [vt+0x4]
    // Same CNetMsg_49xxxx classes as above: slot +0x4 pops exactly the one pushed slot.
    if (ebx.vt4(edi.field_0x162) !== 0) { // 0x43c21a..0x43c21c: test eax, eax; je 0x43c25b
        // [ebp-0x2008] char[0x1000] stack buffer (raw byte buffer, §12b/§12c).
        // UNVERIFIED: stack-uninitialised in the original. sub_468006 leaves it unwritten when the episode file
        // cannot be opened or has no SUCCESSTEXT token (returns 0 @0x468040 / 0x4680e4; result unchecked here), and
        // sub_408a70 then reads stack garbage; zero-filled here.
        const var_2008 = new Uint8Array(0x1000);
        // 0x43c22a..0x43c231: movsx ecx, word [edi+0x50a]; push dword [4*ecx+0x48d1f4] (episode file name ptr)
        const fileName = ro_u32((0x48d1f4 + i16(edi.field_0x50a) * 4) | 0);
        // 0x43c21e..0x43c23d: push 0x1000; push buf; push file; push 0x48d2d8 ("SUCCESSTEXT"); call sub_468006
        // (cdecl, no cleanup here: its 4 slots stay on the stack until 0x43c256)
        sub_468006(0x48d2d8, fileName, var_2008, 0x1000);
        // 0x43c242..0x43c251: push buf; push [ebp-0x200c]; push 3; call sub_408a70; 0x43c256: add esp, 0x1c
        // (7 slots: its 3 pushes plus sub_468006's 4 leftover slots 0x48d2d8/file/buf/0x1000 — stack-sharing, §7a)
        sub_408a70(3, var_200c, var_2008, 0x48d2d8, fileName, var_2008, 0x1000);
    } else {
        // [ebp-0x1004] char[0x1000] stack buffer (raw byte buffer, §12b/§12c).
        // UNVERIFIED: stack-uninitialised in the original. sub_468006 leaves it unwritten when the episode file
        // cannot be opened or has no FAILURETEXT token (returns 0 @0x468040 / 0x4680e4; result unchecked here), and
        // sub_408a70 then reads stack garbage; zero-filled here.
        const var_1004 = new Uint8Array(0x1000);
        // 0x43c267..0x43c26e: movsx ecx, word [edi+0x50a]; push dword [4*ecx+0x48d1f4] (episode file name ptr)
        const fileName = ro_u32((0x48d1f4 + i16(edi.field_0x50a) * 4) | 0);
        // 0x43c25b..0x43c27a: push 0x1000; push buf; push file; push 0x48d2e4 ("FAILURETEXT"); call sub_468006
        // (cdecl, no cleanup here: its 4 slots stay on the stack until 0x43c293)
        sub_468006(0x48d2e4, fileName, var_1004, 0x1000);
        // 0x43c27f..0x43c28e: push buf; push [ebp-0x200c]; push 2; call sub_408a70; 0x43c293: add esp, 0x1c
        // (7 slots: its 3 pushes plus sub_468006's 4 leftover slots 0x48d2e4/file/buf/0x1000 — stack-sharing, §7a)
        sub_408a70(2, var_200c, var_1004, 0x48d2e4, fileName, var_1004, 0x1000);
    }
    edi.field_0x16e = 0;                                // 0x43c296: mov dword [edi+0x16e], 0x0
    edi.field_0x17a = 0;                                // 0x43c2a0: mov dword [edi+0x17a], 0x0 (callback = NULL)
    return; // eax not set: original returns caller's stale eax (0x43c2b0; eax last set by sub_408a70's path / lea buf)
}

// Port of sub_43c300 — PseudoC-result/sub_43c300.c; ghidra fcn.0043c300.c; disasm 0x43c300
// thiscall; ecx = &CWorld+0x1a (the embedded CObList[0x10] array, WorldScheduler.md line 622; only call
// 0x43a864), i.e. the JS Array field_0x1a. Destroys the 16 elements with the deleting dtor sub_414c40.
export function sub_43c300(ecx: any) {
    const var_4 = ecx;                                  // 0x43c304: mov [ebp-0x4], ecx
    // 0x43c307..0x43c313: push 0x414c40; push 0x10; push 0x14; push [ebp-0x4]; call sub_46b7c4 (__vec_dtor)
    // -> (p, size 0x14, count 0x10, dtor 0x414c40)
    sub_46b7c4(var_4, 0x14, 0x10, 0x414c40);            // 0x43c318: add esp, 0x10
    return; // eax not set: original returns caller's stale eax (0x43c31e)
}
