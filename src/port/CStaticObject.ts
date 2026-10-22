// CStaticObject — vtable 0x475920, base CMapObject, size 0x44 (docs/specs/structs/GameObjectBase.md §4).
// Part 1: ctors and the vtable slots owned by CStaticObject (plus their shared trivial stubs).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CStaticObject"): field_0x28 packed int16 pair {x = lo16, y = hi16} (G2),
// field_0x2c embedded CObList (its own `vtable` at +0x0 and its CList as `field_0x4`), field_0x40 parent ptr.
// CObList vtable 0x475910 (_vtables.json): +0x0 sub_4169b0 (s0 key, s1 unused; ret 8),
// +0x4 sub_4169e4 (s0 key, s1 obj; ret 8), +0x8 sub_416a20 (s0 obj; ret 4).
// ABI: docs/specs/structs/_abi.json (_conventions.md §7a); vtable-slot targets take ecx first (Q1) even if unread.
//
// CStaticObject — vtable 0x475920, base CMapObject, size 0x44 (docs/specs/structs/GameObjectBase.md §4).
// Part 2: vtable slots +0x5c (sub_4393c6), +0x134 (sub_439550), +0x16c (sub_4395a0).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Layout used (_layouts.json "CStaticObject"): field_0x28 packed int16 pair {x = lo16, y = hi16} (G2/G3),
// field_0x2c embedded CObList (its own `vtable`; vt+0x0 = sub_4169b0 (s0 key, s1 unused; ret 8)),
// field_0x40 parent ptr. Inherited: field_0x8 (world ptr, CGameObject).
// ABI: docs/specs/structs/_abi.json (_conventions.md §7a); vtable-slot targets take ecx first (Q1).
//
// CStaticObject — extra vtable methods (vtable 0x475920; slots shared by many derived vtables, see _vtables.json).
// Batch B_extra. Faithful port; see docs/specs/structs/_conventions.md.
// Neither method has a PseudoC sub_ file or a ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { G } from "../runtime/globals.js";
import { cbyte, fieldPtr, hi16s, i16, lo16s, localRef, pack16 } from "../runtime/mem.js";
import { sub_437780, sub_437910 } from "./C437693.js";
import { sub_41f2b0 } from "./CList.js";
import { CMapObject, CObList, setClass } from "./classes.ts";
// </imports>

// vtable 0x475920
export class CStaticObject extends CMapObject {
    // Port of sub_402910 — PseudoC-result/sub_402910.c; ghidra fcn.00402910.c (absent); disasm 0x402910
    // vtable slot +0x60: Get(+0x28). fastcall (this), ret (0x402920).
    getPosition(): any {
      return this.field_0x28;                // 0x402917..0x40291a: mov eax, dword [eax+0x28]
    }

    // Port of sub_402980 — PseudoC-result/sub_402980.c; ghidra fcn.00402980.c (absent); disasm 0x402980
    // vtable slot +0x88: returns &this->+0x2c (the embedded CObList). fastcall (this), ret (0x402990).
    getOccupantList(): any {
      return this.field_0x2c;                // 0x402987..0x40298a: mov eax, this; add eax, 0x2c
    }

    // Port of sub_4029a0 — PseudoC-result/sub_4029a0.c; ghidra fcn.004029a0.c (absent); disasm 0x4029a0
    // vtable slot +0x8c: Get(+0x40). fastcall (this), ret (0x4029b0).
    getParentBlock(): any {
      return this.field_0x40;                // 0x4029a7..0x4029aa: mov eax, dword [eax+0x40]
    }

    // Port of sub_402b60 — PseudoC-result/sub_402b60.c; ghidra fcn.00402b60.c (absent); disasm 0x402b60
    // vtable slot +0x130: first child of key 4. fastcall (this), ret (0x402b7c).
    /** Returns the first object in the child/occupant list, or 0. */
    getFirstOccupant(): any {
      // 0x402b67..0x402b77: push 0; push 4; ecx = this+0x2c; eax = [this+0x2c]; call [eax] (CObList vt+0, ret 8)
      const ecx = this.field_0x2c;
      return ecx.seek(4, 0);
    }

    // Port of sub_402b90 — PseudoC-result/sub_402b90.c; ghidra fcn.00402b90.c (absent); disasm 0x402b90
    // vtable slot +0x13c: Set(+0x40). thiscall (this, parent), ret 4 (0x402ba3).
    /** Stores the containing city block pointer (+0x40). */
    setParentBlock(block: any): any {
      this.field_0x40 = block;                 // 0x402b9a..0x402b9d: mov dword [ecx+0x40], eax
      return block;                            // eax = arg at ret (0x402ba3)
    }

    // Port of sub_402bb0 — PseudoC-result/sub_402bb0.c; ghidra fcn.00402bb0.c (absent); disasm 0x402bb0
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402bb6).
    /** Stub returning 0; never overridden or called. */
    unusedQuery140(): any {
      return 0;                              // 0x402bb3: xor eax, eax
    }

    // Port of sub_402bc0 — PseudoC-result/sub_402bc0.c; ghidra fcn.00402bc0.c (absent); disasm 0x402bc0
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402bc6).
    /** Stub returning 0; never overridden or called. */
    unusedQuery144(): any {
      return 0;                              // 0x402bc3: xor eax, eax
    }

    // Port of sub_402bd0 — PseudoC-result/sub_402bd0.c; ghidra fcn.00402bd0.c (absent); disasm 0x402bd0
    // Empty body; ecx not read (arg1 per Q1, §7a); ret 4 (0x402bd4) → one stack slot (unused).
    /** Empty stub taking one argument; never overridden or called. */
    unusedNotify148(value: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_402be0 — PseudoC-result/sub_402be0.c; ghidra fcn.00402be0.c (absent); disasm 0x402be0
    // Empty body; ecx not read (arg1 per Q1, §7a); ret 4 (0x402be4) → one stack slot (unused).
    /** Empty stub taking one argument; never overridden or called. */
    unusedNotify14c(value: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_402bf0 — PseudoC-result/sub_402bf0.c; ghidra fcn.00402bf0.c (absent); disasm 0x402bf0
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402bf6).
    /** Stub returning 0; never overridden or called. */
    unusedQuery150(): any {
      return 0;                              // 0x402bf3: xor eax, eax
    }

    // Port of sub_402c00 — PseudoC-result/sub_402c00.c; ghidra fcn.00402c00.c (absent); disasm 0x402c00
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402c06).
    /** Structure kind: 0 generic, 1 road, 2 residential, 3 hotel/HQ, 4 business, 5 police. */
    getStructureKind(): any {
      return 0;                              // 0x402c03: xor eax, eax
    }

    // Port of sub_402c10 — PseudoC-result/sub_402c10.c; ghidra fcn.00402c10.c (absent); disasm 0x402c10
    // ecx not read (arg1 per Q1, §7a); ret 4 (0x402c16) → one stack slot (unused).
    /** Whether a mobile may be placed/enter this cell (roads: no blocking live occupant). */
    canBeEnteredBy(mobile: any): any {
      return 0;                              // 0x402c13: xor eax, eax
    }

    // Port of sub_402c20 — PseudoC-result/sub_402c20.c; ghidra fcn.00402c20.c (absent); disasm 0x402c20
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402c26).
    /** Repair cost unit: business price / max HP * 0.5 (0 for others). */
    getRepairCost(): any {
      return 0;                              // 0x402c23: xor eax, eax
    }

    // Port of sub_402c30 — PseudoC-result/sub_402c30.c; ghidra fcn.00402c30.c (absent); disasm 0x402c30
    // ecx not read (arg1 per Q1, §7a); ret 8 (0x402c39) → two stack slots (unused).
    /** One capture attempt by a unit; returns 1 when done (captured or not capturable). */
    attemptCapture(attacker: any, attemptCount: any): any {
      return 1;                              // 0x402c33: mov eax, 1
    }

    // Port of sub_402c80 — PseudoC-result/sub_402c80.c; ghidra fcn.00402c80.c (absent); disasm 0x402c80
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402c86).
    /** Constant per-class code: 0 default, 4 residential, 2 hotel/HQ; no known callers. */
    getStructureClass(): any {
      return 0;                              // 0x402c83: xor eax, eax
    }

    // Port of sub_402c90 — PseudoC-result/sub_402c90.c; ghidra fcn.00402c90.c (absent); disasm 0x402c90
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402c99).
    /** Whether the cell does not block line of sight (1 default, 0 for buildings). */
    isSeeThrough(): any {
      return 1;                              // 0x402c93: mov eax, 1
    }

    // Port of sub_438bb1 — PseudoC-result/sub_438bb1.c; ghidra fcn.00438bb1.c (absent); disasm 0x438bb1
    // vtable slot +0xa8: thiscall (this, ctile, x, y), ret 0xc (0x438c1b).
    drawSprite(tileDrawer: any, x: any, y: any): any {
      let eax: any = this.isVisible();     // 0x438bb8..0x438bbc: ecx = this; call [vt+0xdc]
      if (eax === 0) {                       // 0x438bc2..0x438bc4: test eax, eax; je 0x438c18
        return eax;
      }
      // 0x438bc6..0x438bd0: push 0; push 4; ecx = this+0x2c; call [[this+0x2c]] (CObList vt+0, ret 8)
      const list = this.field_0x2c;
      const esi = list.vt0(4, 0);
      // 0x438bd4..0x438bd9: push -1; push [ebp+0x10]; push [ebp+0xc] — these stay on the stack as
      // args 4,3,2 of sub_437780: every CStaticObject-family vt+0x68 is `ret` with no stack args
      // (sub_438623, sub_4025f0, sub_403370, sub_415258, sub_420990, sub_420a80, sub_422158, sub_429d30,
      // sub_432df0, sub_43c490; mobiles sub_438623/sub_42d8d0/sub_424030/sub_445bb4).
      const ax = this.getSpriteId();    // 0x438bdc..0x438be0: ecx = this; call [vt+0x68]
      // 0x438be3..0x438be8: cwde; push eax; ecx = [ebp+8]; call sub_437780 (ret 0x10)
      eax = sub_437780(tileDrawer, i16(ax), x, y, -1);
      if (esi === 0) {                       // 0x438bed..0x438bef: test esi, esi; je 0x438c18
        return eax;
      }
      eax = esi.isVisible();           // 0x438bf1..0x438bf5: ecx = esi; call [vt+0xdc]
      if (eax === 0) {                       // 0x438bfb..0x438bfd: test eax, eax; je 0x438c18
        return eax;
      }
      // 0x438bff..0x438c04: push -1; push [ebp+0x10]; push [ebp+0xc] (left for sub_437780, as above)
      const ax2 = esi.vt68();     // 0x438c07..0x438c0b: ecx = esi; call [vt+0x68]
      // 0x438c0e..0x438c13: cwde; push eax; ecx = [ebp+8]; call sub_437780
      eax = sub_437780(tileDrawer, i16(ax2), x, y, -1);
      return eax;                            // 0x438c18..0x438c1b
    }

    // Port of sub_438c20 — PseudoC-result/sub_438c20.c; ghidra fcn.00438c20.c (absent); disasm 0x438c20
    // vtable slot +0xa4 (Draw): thiscall (this, ctile [ebp+8], x [ebp+0xc], y [ebp+0x10],
    // packedPos [ebp+0x14] (lo16 [ebp+0x14], hi16 [ebp+0x16]), s4 [ebp+0x18]), ret 0x14 (0x439285).
    // PseudoC's "arg2 @ edi" is phantom (edi saved at 0x438c28 then set to ecx at 0x438c29).
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any {
      // Locals [ebp-0x38], [ebp-0x34], [ebp-0x30], [ebp-0x2c]: out-params of child vt+0x154.
      // UNVERIFIED: these stack slots are never initialised by this function; if a child's vt+0x154 does not
      // write them (CStaticObject's sub_439370 returns 0 without writing), the original compares stale stack
      // contents. 0 is used here as the initial value.
      const v38 = localRef(0);               // [ebp-0x38]
      const v34 = localRef(0);               // [ebp-0x34]
      const v30 = localRef(0);               // [ebp-0x30]
      const v2c = localRef(0);               // [ebp-0x2c]
      let v3c: any;                               // [ebp-0x3c] (dword = {lo16 [ebp-0x3c], hi16 [ebp-0x3a]})
      let eax: any, esi: any, obj: any, idx: any, list: any;
      // 0x438c2b..0x438c35: push 0; push 8; ecx = this+0x2c; call [[this+0x2c]] (CObList vt+0, ret 8)
      list = this.field_0x2c;
      let ebx: any = list.seek(8, 0);
      // 0x438c39..0x438c41: push -1; push [ebp+0x10]; push [ebp+0xc]; push [ebp+0x14]
      // 0x438c44..0x438c49: ecx = [this+0x40]; call [vt+0x174]
      // Stack sharing (§7a): the parent is always a CCityBlock (vtable 0x47cf28), whose vt+0x174 is sub_420790
      // (ret 4 @0x4207c7). It pops 1 slot ([ebp+0x14]) and leaves (-1, [ebp+0x10], [ebp+0xc]) as args 4,3,2 of
      // sub_437780. Proof that +0x40 of an object whose Draw (vt+0xa4) is sub_438c20 holds only a CCityBlock or 0:
      //  - The only stores to [reg+0x40] in these classes are the ctor sub_4027e0 (0 @0x40280a) and the setter
      //    sub_402b90 (@0x402b9d). sub_402b90 sits only in vtable slot +0x13c and has no direct call or jmp.
      //  - There are 4 `call [vt+0x13c]` sites. 0x461f7e is CAIPlayer sub_461f24 (ecx is a CAIPlayer, not a static
      //    object). 0x402e93 is the CFootprintObject ctor sub_402d80, which has no caller and no stored address
      //    (dead, _open_questions.md X6). 0x4204ae is the CCityBlock ctor sub_420312, which pushes [ebp-0x30] = this
      //    (0x42031b), and that this already has vtable 0x47cf28 (stored @0x42032f). No vtable has base 0x47cf28.
      //    0x43aad3 is CWorld AddObject sub_43a990, which pushes esi. esi is 0 (0x43a9f7), or vt+0x8c = sub_4029a0
      //    (returns [this+0x40]) of a grid-cell occupant. Grid cells are written only by sub_43a965, from 0x43a91b
      //    (0xea60 = empty) and 0x43aaaa (in sub_43a990, only for objects whose vt+0xc returns 1 = the classes with
      //    sub_402870, all with vt+0x8c = sub_4029a0). So an occupant's +0x40 is again a CCityBlock or 0.
      // The parent therefore cannot be a CResidentialBuilding (sub_4025b8 ret 8), a CFootprintObject (sub_403290
      // ret 8) or a CBusinessBuilding (sub_421c80 plain ret). A NULL parent (esi = 0 at 0x43aad3) faults in the
      // original at 0x438c47 (mov edx, [ecx] with ecx = 0). Here it throws a TypeError at the same point.
      const parent = this.field_0x40;
      eax = parent.getCellSpriteIndex(blockSpriteArg);
      sub_437780(tileDrawer, i16(eax), x, y, -1); // 0x438c4f..0x438c54: cwde; push eax; ecx = [ebp+8]; call sub_437780
      eax = this.getKind();          // 0x438c59..0x438c5d: ecx = this; call [vt+0] (GetKind)
      if (eax === 2) {                       // 0x438c5f..0x438c62: cmp eax, 2; jne 0x438f9d
        eax = this.isVisible();       // 0x438c68..0x438c6c: call [vt+0xdc]
        if (eax === 0) {                     // 0x438c72..0x438c74: test eax, eax; jne 0x438c8d
          // 0x438c76..0x438c83: push -1; push [ebp+0x10]; push [ebp+0xc]; push 0x49; ecx = [ebp+8]; call sub_437780
          sub_437780(tileDrawer, 0x49, x, y, -1);
          // 0x438c88: jmp 0x438f9d
        } else {
          // --- neighbour (x-1, y-1) → sprite 0x9c8 ---
          // 0x438c8d..0x438c9d: cx = word [ebp+0x14]; dec cx; [ebp-0x3c] = cx; cx = word [ebp+0x16]; dec cx; [ebp-0x3a] = cx
          v3c = pack16(lo16s(blockSpriteArg) - 1, hi16s(blockSpriteArg) - 1);
          // 0x438ca1..0x438cac: push [ebp-0x3c]; ecx = [this+8]; call sub_43bfb0 (ret 4)
          if (this.field_0x8.isCellInMapBounds(v3c)) {           // 0x438cb1..0x438cb3: test eax, eax; je 0x438cf0
            idx = this.field_0x8.getCellObjectId(v3c);         // 0x438cb5..0x438cbd: push [ebp-0x3c]; ecx = [this+8]; call sub_43ab00
            obj = this.field_0x8.getObjectById(idx); // 0x438cc2..0x438cca: push eax; ecx = [this+8]; call [vt+4]
            if (obj.isVisible() === 0) {             // 0x438ccd..0x438cd9: call [vt+0xdc]; test; jne 0x438cf0
              sub_437780(tileDrawer, 0x9c8, x, y, -1);     // 0x438cdb..0x438ceb: push -1/[ebp+0x10]/[ebp+0xc]/0x9c8
            }
          }
          // --- neighbour (x, y-1) → sprite 0x9c9 ---
          v3c = pack16(lo16s(blockSpriteArg), hi16s(blockSpriteArg) - 1);      // 0x438cf0..0x438cfe
          if (this.field_0x8.isCellInMapBounds(v3c)) {           // 0x438d02..0x438d14
            idx = this.field_0x8.getCellObjectId(v3c);         // 0x438d16..0x438d1e
            obj = this.field_0x8.getObjectById(idx); // 0x438d23..0x438d2b
            if (obj.isVisible() === 0) {             // 0x438d2e..0x438d3a
              sub_437780(tileDrawer, 0x9c9, x, y, -1);     // 0x438d3c..0x438d4c
            }
          }
          // --- neighbour (x+1, y-1) → sprite 0x9ca ---
          v3c = pack16(lo16s(blockSpriteArg) + 1, hi16s(blockSpriteArg) - 1);  // 0x438d51..0x438d61
          if (this.field_0x8.isCellInMapBounds(v3c)) {           // 0x438d65..0x438d77
            idx = this.field_0x8.getCellObjectId(v3c);         // 0x438d79..0x438d81
            obj = this.field_0x8.getObjectById(idx); // 0x438d86..0x438d8e
            if (obj.isVisible() === 0) {             // 0x438d91..0x438d9d
              sub_437780(tileDrawer, 0x9ca, x, y, -1);     // 0x438d9f..0x438daf
            }
          }
          // --- neighbour (x+1, y) → sprite 0x9cb ---
          v3c = pack16(lo16s(blockSpriteArg) + 1, hi16s(blockSpriteArg));      // 0x438db4..0x438dc2
          if (this.field_0x8.isCellInMapBounds(v3c)) {           // 0x438dc6..0x438dd8
            idx = this.field_0x8.getCellObjectId(v3c);         // 0x438dda..0x438de2
            obj = this.field_0x8.getObjectById(idx); // 0x438de7..0x438def
            if (obj.isVisible() === 0) {             // 0x438df2..0x438dfe
              sub_437780(tileDrawer, 0x9cb, x, y, -1);     // 0x438e00..0x438e10
            }
          }
          // --- neighbour (x+1, y+1) → sprite 0x9cc ---
          v3c = pack16(lo16s(blockSpriteArg) + 1, hi16s(blockSpriteArg) + 1);  // 0x438e15..0x438e25
          if (this.field_0x8.isCellInMapBounds(v3c)) {           // 0x438e29..0x438e3b
            idx = this.field_0x8.getCellObjectId(v3c);         // 0x438e3d..0x438e45
            obj = this.field_0x8.getObjectById(idx); // 0x438e4a..0x438e52
            if (obj.isVisible() === 0) {             // 0x438e55..0x438e61
              sub_437780(tileDrawer, 0x9cc, x, y, -1);     // 0x438e63..0x438e73
            }
          }
          // --- neighbour (x, y+1) → sprite 0x9cd ---
          v3c = pack16(lo16s(blockSpriteArg), hi16s(blockSpriteArg) + 1);      // 0x438e78..0x438e86
          if (this.field_0x8.isCellInMapBounds(v3c)) {           // 0x438e8a..0x438e9c
            idx = this.field_0x8.getCellObjectId(v3c);         // 0x438e9e..0x438ea6
            obj = this.field_0x8.getObjectById(idx); // 0x438eab..0x438eb3
            if (obj.isVisible() === 0) {             // 0x438eb6..0x438ec2
              sub_437780(tileDrawer, 0x9cd, x, y, -1);     // 0x438ec4..0x438ed4
            }
          }
          // --- neighbour (x-1, y+1) → sprite 0x9ce ---
          v3c = pack16(lo16s(blockSpriteArg) - 1, hi16s(blockSpriteArg) + 1);  // 0x438ed9..0x438ee9
          if (this.field_0x8.isCellInMapBounds(v3c)) {           // 0x438eed..0x438eff
            idx = this.field_0x8.getCellObjectId(v3c);         // 0x438f01..0x438f09
            obj = this.field_0x8.getObjectById(idx); // 0x438f0e..0x438f16
            if (obj.isVisible() === 0) {             // 0x438f19..0x438f25
              sub_437780(tileDrawer, 0x9ce, x, y, -1);     // 0x438f27..0x438f37
            }
          }
          // --- neighbour (x-1, y) → sprite 0x9cf ---
          v3c = pack16(lo16s(blockSpriteArg) - 1, hi16s(blockSpriteArg));      // 0x438f3c..0x438f4a
          if (this.field_0x8.isCellInMapBounds(v3c)) {           // 0x438f4e..0x438f60
            idx = this.field_0x8.getCellObjectId(v3c);         // 0x438f62..0x438f6a
            obj = this.field_0x8.getObjectById(idx); // 0x438f6f..0x438f77
            if (obj.isVisible() === 0) {             // 0x438f7a..0x438f86
              sub_437780(tileDrawer, 0x9cf, x, y, -1);     // 0x438f88..0x438f98
            }
          }
        }
      }
      // 0x438f9d..0x438fa9: [ebp-0x3c] = word [this+0x28]; [ebp-0x3a] = word [this+0x2a] (dead store, overwritten at 0x438fbb)
      v3c = pack16(lo16s(this.field_0x28), hi16s(this.field_0x28));
      if (ebx !== 0) {                       // 0x438fad..0x438faf: test ebx, ebx; jne 0x439288
        // --- own key-8 children: draw those whose two vt+0x154 points coincide ---
        esi = this.field_0x2c;               // 0x439288: lea esi, [edi+0x2c]
        do {
          // 0x43928b..0x439299: push 0; push &[ebp-0x34]; push &[ebp-0x38]; ecx = ebx; call [vt+0x154]
          ebx.getDrawOffset(v38, v34, 0);
          // 0x43929f..0x4392ad: push 1; push &[ebp-0x2c]; push &[ebp-0x30]; ecx = ebx; call [vt+0x154]
          ebx.getDrawOffset(v30, v2c, 1);
          // 0x4392b3..0x4392c1: cmp [ebp-0x38], [ebp-0x30]; jne; cmp [ebp-0x34], [ebp-0x2c]; jne 0x4392d9
          if (v38.get() === v30.get() && v34.get() === v2c.get()) {
            // 0x4392c3..0x4392d3: push [ebp+0x18]; push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; call [vt+0x148]
            ebx.drawMobile(tileDrawer, x, y, animate);
          }
          // 0x4392d9..0x4392e1: push 0; push 6; ecx = esi; call [[esi]] (CObList vt+0)
          eax = esi.seek(6, 0);
          ebx = eax;                         // 0x4392e3: mov ebx, eax
        } while (ebx !== 0);                 // 0x4392e5..0x4392e7: test ebx, ebx; jne 0x43928b
        // 0x4392e9: jmp 0x438fb5
      }
      // --- neighbour cell (x-1, y): children whose v38 < v30 and v34 < v2c ---
      // 0x438fb5..0x438fc3: ax = word [this+0x28]; dec ax; [ebp-0x3c] = ax; [ebp-0x3a] = word [this+0x2a]
      v3c = pack16(lo16s(this.field_0x28) - 1, hi16s(this.field_0x28));
      if (lo16s(v3c) >= 0) {                 // 0x438fc7..0x438fcc: cmp word [ebp-0x3c], 0; js 0x439060
        // 0x438fd2..0x438fd4: push 0; push 8 — consumed by the CObList vt+0 call at 0x438ffa (stack sharing §7a:
        // sub_43ab00 ret 4, CWorld vt+4 sub_43ab22 ret 4, every vt+0x88 implementation is plain ret)
        idx = this.field_0x8.getCellObjectId(v3c);               // 0x438fd6..0x438fdc: push [ebp-0x3c]; ecx = [this+8]
        obj = this.field_0x8.getObjectById(idx); // 0x438fe1..0x438fe7: push eax; ecx = [this+8]; call [vt+4]
        esi = obj.getOccupantList();                         // 0x438fea..0x438ff4: ecx = eax; call [vt+0x88]; esi = eax
        eax = esi.seek(8, 0);                    // 0x438ff6..0x438ffa: ecx = esi; call [[esi]] (args from 0x438fd2/0x438fd4)
        ebx = eax;                                           // 0x438ffc: mov ebx, eax
        if (ebx !== 0) {                                     // 0x438ffe..0x439000: test ebx, ebx; je 0x439060
          do {
            ebx.getDrawOffset(v38, v34, 0);             // 0x439002..0x439010
            ebx.getDrawOffset(v30, v2c, 1);             // 0x439016..0x439024
            // 0x43902a..0x439038: cmp [ebp-0x38], [ebp-0x30]; jge; cmp [ebp-0x34], [ebp-0x2c]; jge 0x439050
            if (v38.get() < v30.get() && v34.get() < v2c.get()) {
              ebx.drawMobile(tileDrawer, x, y, animate); // 0x43903a..0x43904a
            }
            eax = esi.seek(6, 0);                // 0x439050..0x439058: push 0; push 6; call [[esi]]
            ebx = eax;                                       // 0x43905a
          } while (ebx !== 0);                               // 0x43905c..0x43905e: jne 0x439002
        }
      }
      // --- neighbour cell (x, y-1): children whose v38 > v30 and v34 < v2c ---
      // 0x439060..0x43906e: [ebp-0x3c] = word [this+0x28]; ax = word [this+0x2a]; dec ax; [ebp-0x3a] = ax
      v3c = pack16(lo16s(this.field_0x28), hi16s(this.field_0x28) - 1);
      if (hi16s(v3c) >= 0) {                 // 0x439072..0x439075: test ax, ax; js 0x439109
        // 0x43907b..0x43907d: push 0; push 8 — consumed by the CObList vt+0 call at 0x4390a3 (stack sharing)
        idx = this.field_0x8.getCellObjectId(v3c);               // 0x43907f..0x439085
        obj = this.field_0x8.getObjectById(idx); // 0x43908a..0x439090
        esi = obj.getOccupantList();                         // 0x439093..0x43909d
        eax = esi.seek(8, 0);                    // 0x43909f..0x4390a3
        ebx = eax;                                           // 0x4390a5
        if (ebx !== 0) {                                     // 0x4390a7..0x4390a9: je 0x439109
          do {
            ebx.getDrawOffset(v38, v34, 0);             // 0x4390ab..0x4390b9
            ebx.getDrawOffset(v30, v2c, 1);             // 0x4390bf..0x4390cd
            // 0x4390d3..0x4390e1: cmp [ebp-0x38], [ebp-0x30]; jle; cmp [ebp-0x34], [ebp-0x2c]; jge 0x4390f9
            if (v38.get() > v30.get() && v34.get() < v2c.get()) {
              ebx.drawMobile(tileDrawer, x, y, animate); // 0x4390e3..0x4390f3
            }
            eax = esi.seek(6, 0);                // 0x4390f9..0x439101
            ebx = eax;                                       // 0x439103
          } while (ebx !== 0);                               // 0x439105..0x439107: jne 0x4390ab
        }
      }
      // --- neighbour cell (x+1, y): children whose v38 > v30 and v34 > v2c ---
      // 0x439109..0x439117: ax = word [this+0x28]; inc ax; [ebp-0x3c] = ax; [ebp-0x3a] = word [this+0x2a]
      v3c = pack16(lo16s(this.field_0x28) + 1, hi16s(this.field_0x28));
      // 0x43911b..0x439123: lea eax,[edi+8]; ecx = [eax]; [ebp-8] = eax; call sub_414cd0 (returns ax)
      eax = this.field_0x8.getMapWidth();
      if (i16(eax) > lo16s(v3c)) {           // 0x439128..0x43912c: cmp ax, word [ebp-0x3c]; jle 0x4391c4 (signed 16)
        // 0x439132..0x439134: push 0; push 8 — consumed by the CObList vt+0 call at 0x43915e (stack sharing)
        idx = this.field_0x8.getCellObjectId(v3c);               // 0x439136..0x43913e
        obj = this.field_0x8.getObjectById(idx); // 0x439143..0x43914b
        esi = obj.getOccupantList();                         // 0x43914e..0x439158
        eax = esi.seek(8, 0);                    // 0x43915a..0x43915e
        ebx = eax;                                           // 0x439160
        if (ebx !== 0) {                                     // 0x439162..0x439164: je 0x4391c4
          do {
            ebx.getDrawOffset(v38, v34, 0);             // 0x439166..0x439174
            ebx.getDrawOffset(v30, v2c, 1);             // 0x43917a..0x439188
            // 0x43918e..0x43919c: cmp [ebp-0x38], [ebp-0x30]; jle; cmp [ebp-0x34], [ebp-0x2c]; jle 0x4391b4
            if (v38.get() > v30.get() && v34.get() > v2c.get()) {
              ebx.drawMobile(tileDrawer, x, y, animate); // 0x43919e..0x4391ae
            }
            eax = esi.seek(6, 0);                // 0x4391b4..0x4391bc
            ebx = eax;                                       // 0x4391be
          } while (ebx !== 0);                               // 0x4391c0..0x4391c2: jne 0x439166
        }
      }
      // --- neighbour cell (x, y+1): children whose v38 < v30 and v34 > v2c ---
      // 0x4391c4..0x4391d2: [ebp-0x3c] = word [this+0x28]; ax = word [this+0x2a]; inc ax; [ebp-0x3a] = ax
      v3c = pack16(lo16s(this.field_0x28), hi16s(this.field_0x28) + 1);
      // 0x4391d6..0x4391de: lea ecx,[edi+8]; [ebp-4] = ecx; ecx = [ecx]; call sub_414cf0 (returns ax)
      eax = this.field_0x8.getMapHeight();
      if (!(i16(eax) > hi16s(v3c))) {        // 0x4391e3..0x4391e7: cmp ax, word [ebp-0x3a]; jle 0x43927f (signed 16)
        // UNVERIFIED: eax at exit is sub_414cf0's ax; its upper 16 bits are the upper half of the CWorld
        // pointer (sub_414cf0 0x414cf7 mov eax,[ebp-4]) and cannot be reproduced. Draw callers ignore it.
        return eax;                          // 0x43927f..0x439285: ret 0x14
      }
      // 0x4391ed..0x4391ef: push 0; push 8 — consumed by the CObList vt+0 call at 0x439219 (stack sharing)
      idx = this.field_0x8.getCellObjectId(v3c);                 // 0x4391f1..0x4391f9
      obj = this.field_0x8.getObjectById(idx); // 0x4391fe..0x439206
      esi = obj.getOccupantList();                           // 0x439209..0x439213
      eax = esi.seek(8, 0);                      // 0x439215..0x439219
      ebx = eax;                                             // 0x43921b
      if (ebx !== 0) {                                       // 0x43921d..0x43921f: je 0x43927f
        do {
          ebx.getDrawOffset(v38, v34, 0);               // 0x439221..0x43922f
          ebx.getDrawOffset(v30, v2c, 1);               // 0x439235..0x439243
          // 0x439249..0x439257: cmp [ebp-0x38], [ebp-0x30]; jge; cmp [ebp-0x34], [ebp-0x2c]; jle 0x43926f
          if (v38.get() < v30.get() && v34.get() > v2c.get()) {
            ebx.drawMobile(tileDrawer, x, y, animate);  // 0x439259..0x439269
          }
          eax = esi.seek(6, 0);                  // 0x43926f..0x439277
          ebx = eax;                                         // 0x439279
        } while (ebx !== 0);                                 // 0x43927b..0x43927d: jne 0x439221
      }
      return eax;                            // 0x43927f..0x439285: eax = 0 here; ret 0x14
    }

    // Port of sub_4392f0 — PseudoC-result/sub_4392f0.c; ghidra fcn.004392f0.c; disasm 0x4392f0
    // vtable slot +0x80: remove child from the +0x2c list, then add it with key 4. thiscall (this, child), ret 4 (0x439316).
    addOccupant(occupant: any): any {
      const ecx = this.field_0x2c;           // 0x4392fa..0x4392ff: lea ecx,[ebx+0x2c]; [ebp-4] = ecx
      ecx.removeAll(occupant);            // 0x4392f7, 0x439302: push [ebp+8]; call [vt+8] (CObList remove, ret 4)
      // 0x439305..0x43930f: push [ebp+8]; push 4; ecx = [ebp-4]; call [vt+4] (CObList add, ret 8)
      return ecx.insert(4, occupant);
    }

    // Port of sub_439320 — PseudoC-result/sub_439320.c; ghidra fcn.00439320.c (absent); disasm 0x439320
    // vtable slot +0x12c: remove child from the +0x2c list, then add it with key 8. thiscall (this, child), ret 4 (0x439346).
    /** Removes occupant from the child list and re-inserts it at the back (mode 8). */
    moveOccupantToBack(occupant: any): any {
      const ecx = this.field_0x2c;           // 0x43932a..0x43932f: lea ecx,[ebx+0x2c]; [ebp-4] = ecx
      ecx.removeAll(occupant);            // 0x439327, 0x439332: push [ebp+8]; call [vt+8]
      // 0x439335..0x43933f: push [ebp+8]; push 8; ecx = [ebp-4]; call [vt+4]
      return ecx.insert(8, occupant);
    }

    // Port of sub_439350 — PseudoC-result/sub_439350.c; ghidra fcn.00439350.c (absent); disasm 0x439350
    // vtable slot +0x84: remove child from the +0x2c list. thiscall (this, child), ret 4 (0x43936c).
    removeOccupant(occupant: any): any {
      // 0x439357..0x439366: push [ebp+8]; ecx = this+0x2c; eax = [this+0x2c]; call [eax+8]
      const ecx = this.field_0x2c;
      return ecx.removeAll(occupant);
    }

    // Port of sub_439370 — PseudoC-result/sub_439370.c; ghidra fcn.00439370.c (absent); disasm 0x439370
    // vtable slot +0x154 (CStaticObject): ecx not read (arg1 per Q1, §7a); ret 4 (0x439376) → one stack slot (unused).
    // Note: callers push 3 args (sub_438c20 0x43928b..0x439299); the 2 extra slots are left on the caller's stack.
    /** Income of a business-table entry, scaled by condition, district and owner bonuses (0 default). */
    computeIncomeForType(businessType: any): any {
      return 0;                              // 0x439373: xor eax, eax
    }

    // Port of sub_439380 — PseudoC-result/sub_439380.c; ghidra fcn.00439380.c (absent); disasm 0x439380
    // vtable slot +0xb4: selection marker draw. thiscall (this, ctile, x, y, s3 unused), ret 0x10 (0x4393c3).
    drawSelectionMarker(tileDrawer: any, x: any, y: any, unused: any): any {
      if (this.field_0x10 === 0) {           // 0x439387..0x43938b: cmp dword [ebx+0x10], 0; je 0x4393bf
        return; // eax not set: original returns caller's stale eax
      }
      // 0x43938d..0x4393a3: lea eax,[ebx+0x24]; push [eax]; push [ebp+0x10]; push [ebp+0xc]; push 0xad2;
      //                     ecx = [ebp+8]; call sub_437780
      sub_437780(tileDrawer, 0xad2, x, y, this.field_0x24);
      // 0x4393a8..0x4393b5: push 0xad2; ecx = [ebp+8]; call sub_437910 (ret 4); dec eax
      const eax = (sub_437910(tileDrawer, 0xad2) - 1) | 0;
      if (eax > this.field_0x24) {           // 0x4393b6..0x4393bb: cmp eax, dword [ecx]; jle 0x4393bf (signed)
        this.field_0x24 = (this.field_0x24 + 1) | 0; // 0x4393bd: inc dword [ecx]
      }
      return eax;                            // 0x4393bf..0x4393c3: eax = frameCount - 1
    }

    // Port of sub_4393c6 — PseudoC-result/sub_4393c6.c; ghidra fcn.004393c6.c; disasm 0x4393c6
    // vtable slot +0x5c. fastcall (this), plain ret (0x439549). Fills the 31*31 scratch grid 0x4a14b4 around this
    // object's cell via sub_447870, then for every marked world cell in the square calls vt+0xd8/+0xe0 on the cell
    // object and on its first child (vt+0x130).
    // Locals: var_30 = word [ebp-0x30] (radius from vt+0xe8), var_34 = word [ebp-0x34] (x), var_32 = word [ebp-0x32] (y),
    // var_2c / var_2a = words [ebp-0x2c] / [ebp-0x2a] (grid column / row). [ebp-0x18] / [ebp-0x20] = movsx var_30.
    scanSurroundings(): any {
      // 0x4393cf..0x4393d7: ecx = this; eax = [ecx]; call [eax+0xe8]
      const eax_1 = this.getVisionRadius();
      const var_30 = lo16s(eax_1);           // 0x4393dd: mov word [ebp-0x30], ax
      // 0x4393e1..0x4393fd: push eax (full eax_1); ecx = this+0x28; push dword [ecx]; push 0x4a14b4;
      // push dword [this+0x8]; [ebp-0x10] = this+0x28; call sub_447870; add esp, 0x10 (cdecl, 4 slots).
      // 0x4a14b4 = uint8[31*31] scratch grid (_globals.md, mutable .bss).
      this.field_0x8.computeVisibilityArea(G.data_4a14b4, this.field_0x28, eax_1);
      // 0x439400..0x439409: eax = [ebp-0x10] (= this+0x28); mov cx, word [eax]; [ebp-0xc] = ecx; movsx ecx, cx
      const ecx_3 = lo16s(this.field_0x28);
      const edx_1 = var_30;                  // 0x43940c: movsx edx, word [ebp-0x30]; 0x439430: [ebp-0x18] = edx
      // 0x439412..0x439418: ebx = [ebp-0xc] - dword [ebp-0x30]; mov word [ebp-0x34], bx (only the low 16 bits)
      let var_34: any = i16(ecx_3 - var_30);
      // 0x439410: add ecx, edx; 0x43941c..0x439421: movsx ebx, bx; cmp ecx, ebx; jl 0x439543 (signed 32-bit)
      if ((ecx_3 + edx_1) < var_34) {
        // eax at ret = [ebp-0x10] (loaded at 0x439400) = this+0x28 (interior pointer, §12b)
        return fieldPtr(this, 0x28);
      }
      let eax_end: any;
      do {
        // 0x439436..0x439440: eax = [ebp-0x1c] (= this+0x2a); mov ax, word [eax]; [ebp-4] = eax; cwde;
        // add eax, [ebp-0x18]
        const eax_7 = hi16s(this.field_0x28);
        // 0x439443..0x439449: ecx = [ebp-4] - dword [ebp-0x30]; mov word [ebp-0x32], cx (low 16 bits only)
        let var_32: any = i16(eax_7 - var_30);
        // 0x43944d..0x439452: movsx ecx, cx; cmp eax, ecx; jl 0x43952a (signed 32-bit)
        if ((eax_7 + edx_1) >= var_32) {
          // 0x439458..0x439474: [ebp-0x28] = this+0x28; [ebp-0x24] = this+0x2a; edi = this+0x8;
          // [ebp-0x20] = movsx word [ebp-0x30] (pointers dereferenced locally only)
          const var_20 = var_30;
          do {
            // 0x439477..0x439483: mov ax, word [ebp-0x34]; sub eax, dword [this+0x28]; add eax, dword [ebp-0x30];
            // mov word [ebp-0x2c], ax (only ax kept: G2 i32-trunc16)
            const var_2c = i16(var_34 - this.field_0x28 + var_30);
            // 0x439487..0x439493: mov ax, word [ebp-0x32]; sub eax, dword [this+0x2a]; add eax, dword [ebp-0x30];
            // mov word [ebp-0x2a], ax. The dword at +0x2a straddles into +0x2c (G3); only ax is kept, so this is
            // hi16s(field_0x28) arithmetic truncated to 16 bits.
            const var_2a = i16(var_32 - hi16s(this.field_0x28) + var_30);
            // 0x439497..0x4394a3: push dword [ebp-0x34] (packed: lo = var_34, hi = var_32); ecx = [edi]
            // (= [this+8]); call sub_43bfb0 (ret 4); test eax, eax; je 0x439511
            if (this.field_0x8.isCellInMapBounds(pack16(var_34, var_32)) !== 0) {
              // 0x4394a5..0x4394c3: eax = 2*movsx(var_30) + 1; imul (movsx var_2a) (low 32 bits); add eax, 0x4a14b4;
              // ecx = movsx var_2c; cmp byte [eax+ecx], 0x0; je 0x439511
              // The original does no bounds check on this index; cbyte throws if it falls outside the 964-byte grid
              // (adjacent .bss cannot be represented).
              const idx = (Math.imul((2 * var_30 + 1) | 0, var_2a) + var_2c) | 0;
              if (cbyte(G.data_4a14b4, idx) !== 0) {
                // 0x4394c5..0x4394d4: push dword [ebp-0x34]; ecx = [edi]; call sub_43ab00 (ret 4); push eax;
                // ecx = [edi]; edx = [ecx]; call [edx+0x4] (CWorld slot +0x4, ret 4)
                const w = this.field_0x8;
                const eax_20 = w.getCellObjectId(pack16(var_34, var_32));
                const w2 = this.field_0x8;
                const ebx = w2.getObjectById(eax_20);         // 0x4394d7: mov ebx, eax
                ebx.markSeen();                          // 0x4394d9..0x4394dd: call [edx+0xd8]
                ebx.updateRelation();                          // 0x4394e3..0x4394e7: call [edx+0xe0]
                const esi = ebx.getFirstOccupant();             // 0x4394ed..0x4394f7: call [edx+0x130]; mov esi, eax
                if (esi !== 0) {                                // 0x4394f9..0x4394fb: test esi, esi; je 0x439511
                  esi.markSeen();                        // 0x4394fd..0x439501: call [edx+0xd8]
                  esi.updateRelation();                        // 0x439507..0x43950b: call [edx+0xe0]
                }
              }
            }
            var_32 = i16(var_32 + 1);                           // 0x439511: inc word [ebp-0x32]
            // 0x439515..0x439524: eax = [ebp-0x24]; movsx eax, word [eax] (hi16 of +0x28); add eax, [ebp-0x20];
            // movsx ecx, var_32; cmp eax, ecx; jge 0x439477 (signed)
          } while ((hi16s(this.field_0x28) + var_20) >= var_32);
        }
        var_34 = i16(var_34 + 1);                               // 0x43952a: inc word [ebp-0x34]
        // 0x43952e..0x43953d: eax = [ebp-0x14] (= this+0x28); movsx eax, word [eax]; add eax, [ebp-0x18];
        // movsx ecx, var_34; cmp eax, ecx; jge 0x439436 (signed)
        eax_end = (lo16s(this.field_0x28) + edx_1) | 0;
      } while (eax_end >= var_34);
      return eax_end;                        // 0x439543..0x439549: eax = movsx(lo16 +0x28) + [ebp-0x18] at ret
    }

    // Port of sub_439550 — PseudoC-result/sub_439550.c; ghidra fcn.00439550.c (absent); disasm 0x439550
    // vtable slot +0x134: number of children (this+0x2c list, key 4 = first, key 5 = next) whose vt+0x54 is
    // nonzero. fastcall (this), plain ret (0x43957c). The counter is edi, incremented with `inc di` (16-bit).
    /** Counts occupants in the child list whose isAlive slot (vt54) is true. */
    countLiveOccupants(): any {
      let edi: any = 0;                           // 0x43955c: xor edi, edi
      // 0x43955e..0x43956c: push edi (0); push 0x4; ecx = this+0x2c; [ebp-4] = ecx; edx = [ecx]; call [edx]
      // (CObList vt+0x0, ret 8)
      const ecx = this.field_0x2c;
      let ebx: any = ecx.seek(4, edi);
      if (ebx === 0) {                       // 0x43956e..0x439572: mov ebx, eax; test ebx, ebx; jne 0x43957d
        return edi;                          // 0x439574..0x43957c: mov eax, edi; ret
      }
      const esi = this.field_0x2c;           // 0x43957d: mov esi, dword [ebp-0x4] (= this+0x2c)
      do {
        // 0x439580..0x439589: ecx = ebx; edx = [ebx]; call [edx+0x54]; test eax, eax; je 0x43958d
        if (ebx.isAlive() !== 0) {
          edi = (edi & 0xffff0000) | ((edi + 1) & 0xffff);  // 0x43958b: inc di (16-bit; upper half of edi stays 0)
        }
        // 0x43958d..0x439597: push 0x0; push 0x5; ecx = esi; edx = [esi]; call [edx] (CObList vt+0x0, ret 8);
        // mov ebx, eax
        ebx = esi.seek(5, 0);
      } while (ebx !== 0);                   // 0x439599..0x43959b: test ebx, ebx; jne 0x439580
      return edi;                            // 0x43959d: jmp 0x439574 (mov eax, edi; ret)
    }

    // Port of sub_4395a0 — PseudoC-result/sub_4395a0.c; ghidra fcn.004395a0.c (absent); disasm 0x4395a0
    // vtable slot +0x16c: forwards to the parent's slot +0x16c. fastcall (this), plain ret (0x4395b8).
    // The `push eax` at 0x4395a3 only reserves the local [ebp-4] (which then holds this); no argument is pushed for
    // the call, and every slot +0x16c target reads no stack slot (_abi.json: sub_4208d0/sub_4209c0/sub_42fa60/
    // sub_4395a0 params [ecx]).
    /** District class of the containing block (block table +8); statics forward to parent. */
    getDistrictClass(): any {
      // 0x4395a4..0x4395af: [ebp-4] = ecx; ecx = [this+0x40]; eax = [ecx]; call [eax+0x16c]
      const ecx = this.field_0x40;
      return ecx.getDistrictClass();         // eax = callee's result at ret (0x4395b5..0x4395b8)
    }

    // Port of sub_402870 — PseudoC-result/sub_402870.c (absent); ghidra fcn.00402870.c (absent); disasm 0x402870
    // Vtable slot +0xc (0x475920 and derived). No stack args (ret at 0x402879); ecx not read.
    // _abi.json: params [ecx] (Q1).
    getPlacementKind(): any {
      return 1; // 0x402873: mov eax, 0x1; 0x402879: ret
    }

    // Port of sub_4029c0 — PseudoC-result/sub_4029c0.c (absent); ghidra fcn.004029c0.c (absent); disasm 0x4029c0
    // Vtable slot +0x90 (0x475920 and derived). No stack args (ret at 0x4029c9); ecx not read.
    // _abi.json: params [ecx] (Q1).
    isStaticObject(): any {
      return 1; // 0x4029c3: mov eax, 0x1; 0x4029c9: ret
    }

    // Port of sub_4027e0 — PseudoC-result/sub_4027e0.c; ghidra fcn.004027e0.c; disasm 0x4027e0
    // CStaticObject ctor: thiscall (this, world, packedPos), ret 8 (0x402829). Returns this.
    /** Constructor (CStaticObject). */
    initStaticObject(world: any, packedPos: any): any {
      this.initMapObject(world);                // 0x4027e7..0x4027ec: push [ebp+8]; ecx = this; call sub_438560 (CMapObject ctor)
      this.field_0x28 = packedPos | 0;            // 0x4027f1..0x4027f4: mov ecx,[ebp+0xc]; mov dword [ebx+0x28], ecx
      // 0x4027f7..0x4027ff: lea esi,[ebx+0x2c]; ecx = esi + 4; call sub_41f2b0 (CList init of the embedded CObList)
      sub_41f2b0(this.field_0x2c.field_0x4);
      setClass(this.field_0x2c, CObList);    // 0x402804: mov dword [esi], 0x475910 (embedded CObList vtable)
      this.field_0x40 = 0;                   // 0x40280a: mov dword [ebx+0x40], 0
      setClass(this, CStaticObject);               // 0x402811: mov dword [ebx], 0x475920
      this.field_0x20 = 1;                   // 0x402817: mov word [ebx+0x20], 1 (u16)
      this.field_0x1c = -1000;               // 0x40281d: mov dword [ebx+0x1c], 0xfffffc18
      return this;                           // 0x402824: mov eax, ebx
    }

    // Port of sub_430220 — PseudoC-result/sub_430220.c; ghidra fcn.00430220.c; disasm 0x430220
    // CStaticObject default (deserialisation) ctor: fastcall (this), ret (0x430253). Returns this.
    // Does not set +0x28 / +0x40 and leaves +0x20 = 0 from sub_4385a0 (GameObjectBase.md §4).
    /** Default constructor (CStaticObject). */
    initStaticObjectDefault(): any {
      this.initMapObjectDefault();                      // 0x430225..0x430229: ecx = this; call sub_4385a0 (CMapObject default ctor)
      // 0x43022e..0x430236: lea esi,[ebx+0x2c]; ecx = esi + 4; call sub_41f2b0 (CList init)
      sub_41f2b0(this.field_0x2c.field_0x4);
      setClass(this.field_0x2c, CObList);    // 0x43023b: mov dword [esi], 0x475910
      setClass(this, CStaticObject);               // 0x430241: mov dword [ebx], 0x475920
      this.field_0x1c = -1000;               // 0x430247: mov dword [ebx+0x1c], 0xfffffc18
      return this;                           // 0x43024e: mov eax, ebx
    }

    vt130(...args: any[]): any { return (this as any).getFirstOccupant(...args); }   // call sites not yet resolved

    vt134(...args: any[]): any { return (this as any).countLiveOccupants(...args); }   // call sites not yet resolved

    vt154(...args: any[]): any { return (this as any).computeIncomeForType(...args); }   // call sites not yet resolved

    vt158(...args: any[]): any { return (this as any).getStructureKind(...args); }   // call sites not yet resolved

    vt15c(...args: any[]): any { return (this as any).canBeEnteredBy(...args); }   // call sites not yet resolved

    vt16c(...args: any[]): any { return (this as any).getDistrictClass(...args); }   // call sites not yet resolved
}

