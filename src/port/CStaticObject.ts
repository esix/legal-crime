// CStaticObject — vtable 0x475920, base CMapObject, size 0x44.
// Part 1: ctors and the vtable slots owned by CStaticObject (plus their shared trivial stubs).
//
// Layout used: cellPos (+0x28) packed int16 pair {x = lo16, y = hi16} (G2),
// occupants (+0x2c) embedded CObList (its own `vtable` at +0x0 and its CList as `objectId (+0x4)`), parentBlock (+0x40) parent ptr.
// CObList vtable 0x475910: +0x0 sub_4169b0 (s0 key, s1 unused; ret 8),
// +0x4 sub_4169e4 (s0 key, s1 obj; ret 8), +0x8 sub_416a20 (s0 obj; ret 4).
//
// CStaticObject — vtable 0x475920, base CMapObject, size 0x44.
// Part 2: vtable slots +0x5c (sub_4393c6), +0x134 (sub_439550), +0x16c (sub_4395a0).
//
// Layout used: cellPos (+0x28) packed int16 pair {x = lo16, y = hi16} (G2/G3),
// occupants (+0x2c) embedded CObList (its own `vtable`; vt+0x0 = sub_4169b0 (s0 key, s1 unused; ret 8)),
// parentBlock (+0x40) parent ptr. Inherited: world (+0x8) (world ptr, CGameObject).
//
// CStaticObject — extra vtable methods (vtable 0x475920; slots shared by many derived vtables, see _vtables.json).
// Faithful port; see docs/specs/structs/_conventions.md.
// Neither method has a PseudoC sub_ file or a ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { G } from "../runtime/globals.js";
import { cbyte, fieldPtr, highInt16, int16, localRef, pack16 } from "../runtime/mem.js";
import { CMapObject, CObList, setClass } from "./classes.ts";
// </imports>
import type { CTileSet, CCharacter, CCityBlock, CWorld } from "./classes.ts";

// vtable 0x475920
export class CStaticObject extends CMapObject {
    // Original: sub_402910 at 0x402910
    // vtable slot +0x60: Get(+0x28). fastcall (this), ret (0x402920).
    getPosition() {
      return this.cellPos;
    }

    // Original: sub_402980 at 0x402980
    // vtable slot +0x88: returns &this->+0x2c (the embedded CObList). fastcall (this), ret (0x402990).
    getOccupantList() {
      return this.occupants;                // mov eax, this
    }

    // Original: sub_4029a0 at 0x4029a0
    // vtable slot +0x8c: Get(+0x40). fastcall (this), ret (0x4029b0).
    getParentBlock() {
      return this.parentBlock;
    }

    // Original: sub_402b60 at 0x402b60
    // vtable slot +0x130: first child of key 4. fastcall (this), ret (0x402b7c).
    /** Returns the first object in the child/occupant list, or 0. */
    getFirstOccupant() {
      // CObList vt+0, ret 8
      const list = this.occupants;
      return list.seek(4, 0);
    }

    // Original: sub_402b90 at 0x402b90
    // vtable slot +0x13c: Set(+0x40). thiscall (this, parent), ret 4 (0x402ba3).
    /** Stores the containing city block pointer (+0x40). */
    setParentBlock(block: CCityBlock | 0) {
      this.parentBlock = block;
      return block;
    }

    // Original: sub_402bb0 at 0x402bb0
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402bb6).
    /** Stub returning 0; never overridden or called. */
    unusedQuery140() {
      return 0;
    }

    // Original: sub_402bc0 at 0x402bc0
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402bc6).
    /** Stub returning 0; never overridden or called. */
    unusedQuery144() {
      return 0;
    }

    // Original: sub_402bd0 at 0x402bd0
    // Empty body; ecx not read (arg1 per Q1, §7a); ret 4 (0x402bd4) → one stack slot (unused).
    /** Empty stub taking one argument; never overridden or called. */
    unusedNotify148(value: any) {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_402be0 at 0x402be0
    // Empty body; ecx not read (arg1 per Q1, §7a); ret 4 (0x402be4) → one stack slot (unused).
    /** Empty stub taking one argument; never overridden or called. */
    unusedNotify14c(value: any) {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_402bf0 at 0x402bf0
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402bf6).
    /** Stub returning 0; never overridden or called. */
    unusedQuery150() {
      return 0;
    }

    // Original: sub_402c00 at 0x402c00
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402c06).
    /** Structure kind: 0 generic, 1 road, 2 residential, 3 hotel/HQ, 4 business, 5 police. */
    getStructureKind() {
      return 0;
    }

    // Original: sub_402c10 at 0x402c10
    // ecx not read (arg1 per Q1, §7a); ret 4 (0x402c16) → one stack slot (unused).
    /** Whether a mobile may be placed/enter this cell (roads: no blocking live occupant). */
    canBeEnteredBy(mobile: CCharacter) {
      return 0;
    }

    // Original: sub_402c20 at 0x402c20
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402c26).
    /** Repair cost unit: business price / max HP * 0.5 (0 for others). */
    getRepairCost() {
      return 0;
    }

    // Original: sub_402c30 at 0x402c30
    // ecx not read (arg1 per Q1, §7a); ret 8 (0x402c39) → two stack slots (unused).
    /** One capture attempt by a unit; returns 1 when done (captured or not capturable). */
    attemptCapture(attacker: any, attemptCount: any) {
      return 1;
    }

    // Original: sub_402c80 at 0x402c80
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402c86).
    /** Constant per-class code: 0 default, 4 residential, 2 hotel/HQ; no known callers. */
    getStructureClass() {
      return 0;
    }

    // Original: sub_402c90 at 0x402c90
    // ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack reads; ret (0x402c99).
    /** Whether the cell does not block line of sight (1 default, 0 for buildings). */
    isSeeThrough() {
      return 1;
    }

    // Original: sub_438bb1 at 0x438bb1
    // vtable slot +0xa8: thiscall (this, ctile, x, y), ret 0xc (0x438c1b).
    drawSprite(tileDrawer: any, x: any, y: any) {
      let result = this.isVisible();
      if (result === 0) {
        return result;
      }
      // CObList vt+0, ret 8
      const list = this.occupants;
      const occupant = list.seek(4, 0);
      // these stay on the stack as
      // args 4,3,2 of sub_437780: every CStaticObject-family vt+0x68 is `ret` with no stack args
      // (sub_438623, sub_4025f0, sub_403370, sub_415258, sub_420990, sub_420a80, sub_422158, sub_429d30,
      // sub_432df0, sub_43c490; mobiles sub_438623/sub_42d8d0/sub_424030/sub_445bb4).
      const spriteId = this.getSpriteId();
      result = tileDrawer.drawSprite(int16(spriteId), x, y, -1);
      if (occupant === 0) {
        return result;
      }
      result = occupant.isVisible();
      if (result === 0) {
        return result;
      }
      // left for sub_437780, as above
      const ax2 = occupant.getSpriteId();
      result = tileDrawer.drawSprite(int16(ax2), x, y, -1);
      return result;
    }

    // Original: sub_438c20 at 0x438c20
    // vtable slot +0xa4 (Draw): thiscall (this, ctile [ebp+8], x [ebp+0xc], y [ebp+0x10],
    // packedPos [ebp+0x14] (lo16 [ebp+0x14], hi16 [ebp+0x16]), s4 [ebp+0x18]), ret 0x14 (0x439285).
    // PseudoC's "arg2 @ edi" is phantom (edi saved at 0x438c28 then set to ecx at 0x438c29).
    draw(tileDrawer: CTileSet, x: number, y: number, blockSpriteArg: number, animate: number) {
      // Locals [ebp-0x38], [ebp-0x34], [ebp-0x30], [ebp-0x2c]: out-params of child vt+0x154.
      // UNVERIFIED: these stack slots are never initialised by this function; if a child's vt+0x154 does not
      // write them (CStaticObject's sub_439370 returns 0 without writing), the original compares stale stack
      // contents. 0 is used here as the initial value.
      const v38 = localRef(0);               // [ebp-0x38]
      const v34 = localRef(0);               // [ebp-0x34]
      const v30 = localRef(0);               // [ebp-0x30]
      const v2c = localRef(0);               // [ebp-0x2c]
      let v3c;                               // [ebp-0x3c] (dword = {lo16 [ebp-0x3c], hi16 [ebp-0x3a]})
      let result, occList, obj, idx, list;
      // CObList vt+0, ret 8
      list = this.occupants;
      let occupant = list.seek(8, 0);
      // Stack sharing: the parent is always a CCityBlock (vtable 0x47cf28), whose vt+0x174 is sub_420790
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
      const parent = this.parentBlock;
      result = parent.getCellSpriteIndex(blockSpriteArg);
      tileDrawer.drawSprite(int16(result), x, y, -1);
      result = this.getKind();
      if (result === 2) {
        result = this.isVisible();
        if (result === 0) {
          tileDrawer.drawSprite(0x49, x, y, -1);
        } else {
          // --- neighbour (x-1, y-1) → sprite 0x9c8 ---
          v3c = pack16(int16(blockSpriteArg) - 1, highInt16(blockSpriteArg) - 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9c8, x, y, -1);
            }
          }
          // --- neighbour (x, y-1) → sprite 0x9c9 ---
          v3c = pack16(int16(blockSpriteArg), highInt16(blockSpriteArg) - 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9c9, x, y, -1);
            }
          }
          // --- neighbour (x+1, y-1) → sprite 0x9ca ---
          v3c = pack16(int16(blockSpriteArg) + 1, highInt16(blockSpriteArg) - 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9ca, x, y, -1);
            }
          }
          // --- neighbour (x+1, y) → sprite 0x9cb ---
          v3c = pack16(int16(blockSpriteArg) + 1, highInt16(blockSpriteArg));
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cb, x, y, -1);
            }
          }
          // --- neighbour (x+1, y+1) → sprite 0x9cc ---
          v3c = pack16(int16(blockSpriteArg) + 1, highInt16(blockSpriteArg) + 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cc, x, y, -1);
            }
          }
          // --- neighbour (x, y+1) → sprite 0x9cd ---
          v3c = pack16(int16(blockSpriteArg), highInt16(blockSpriteArg) + 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cd, x, y, -1);
            }
          }
          // --- neighbour (x-1, y+1) → sprite 0x9ce ---
          v3c = pack16(int16(blockSpriteArg) - 1, highInt16(blockSpriteArg) + 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9ce, x, y, -1);
            }
          }
          // --- neighbour (x-1, y) → sprite 0x9cf ---
          v3c = pack16(int16(blockSpriteArg) - 1, highInt16(blockSpriteArg));
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cf, x, y, -1);
            }
          }
        }
      }
      // dead store, overwritten at 0x438fbb
      v3c = pack16(int16(this.cellPos), highInt16(this.cellPos));
      if (occupant !== 0) {
        // --- own key-8 children: draw those whose two vt+0x154 points coincide ---
        occList = this.occupants;
        do {
          occupant.getDrawOffset(v38, v34, 0);
          occupant.getDrawOffset(v30, v2c, 1);
          if (v38.get() === v30.get() && v34.get() === v2c.get()) {
            occupant.drawMobile(tileDrawer, x, y, animate);
          }
          // CObList vt+0
          result = occList.seek(6, 0);
          occupant = result;
        } while (occupant !== 0);
      }
      // --- neighbour cell (x-1, y): children whose v38 < v30 and v34 < v2c ---
      v3c = pack16(int16(this.cellPos) - 1, highInt16(this.cellPos));
      if (int16(v3c) >= 0) {
        // consumed by the CObList vt+0 call at 0x438ffa (stack sharing §7a:
        // sub_43ab00 ret 4, CWorld vt+4 sub_43ab22 ret 4, every vt+0x88 implementation is plain ret)
        idx = this.world.getCellObjectId(v3c);
        obj = this.world.getObjectById(idx);
        occList = obj.getOccupantList();
        result = occList.seek(8, 0);                    // args from 0x438fd2/0x438fd4
        occupant = result;
        if (occupant !== 0) {
          do {
            occupant.getDrawOffset(v38, v34, 0);
            occupant.getDrawOffset(v30, v2c, 1);
            if (v38.get() < v30.get() && v34.get() < v2c.get()) {
              occupant.drawMobile(tileDrawer, x, y, animate);
            }
            result = occList.seek(6, 0);
            occupant = result;
          } while (occupant !== 0);
        }
      }
      // --- neighbour cell (x, y-1): children whose v38 > v30 and v34 < v2c ---
      v3c = pack16(int16(this.cellPos), highInt16(this.cellPos) - 1);
      if (highInt16(v3c) >= 0) {
        // consumed by the CObList vt+0 call at 0x4390a3 (stack sharing)
        idx = this.world.getCellObjectId(v3c);
        obj = this.world.getObjectById(idx);
        occList = obj.getOccupantList();
        result = occList.seek(8, 0);
        occupant = result;
        if (occupant !== 0) {
          do {
            occupant.getDrawOffset(v38, v34, 0);
            occupant.getDrawOffset(v30, v2c, 1);
            if (v38.get() > v30.get() && v34.get() < v2c.get()) {
              occupant.drawMobile(tileDrawer, x, y, animate);
            }
            result = occList.seek(6, 0);
            occupant = result;
          } while (occupant !== 0);
        }
      }
      // --- neighbour cell (x+1, y): children whose v38 > v30 and v34 > v2c ---
      v3c = pack16(int16(this.cellPos) + 1, highInt16(this.cellPos));
      result = this.world.getMapWidth();
      if (int16(result) > int16(v3c)) {
        // consumed by the CObList vt+0 call at 0x43915e (stack sharing)
        idx = this.world.getCellObjectId(v3c);
        obj = this.world.getObjectById(idx);
        occList = obj.getOccupantList();
        result = occList.seek(8, 0);
        occupant = result;
        if (occupant !== 0) {
          do {
            occupant.getDrawOffset(v38, v34, 0);
            occupant.getDrawOffset(v30, v2c, 1);
            if (v38.get() > v30.get() && v34.get() > v2c.get()) {
              occupant.drawMobile(tileDrawer, x, y, animate);
            }
            result = occList.seek(6, 0);
            occupant = result;
          } while (occupant !== 0);
        }
      }
      // --- neighbour cell (x, y+1): children whose v38 < v30 and v34 > v2c ---
      v3c = pack16(int16(this.cellPos), highInt16(this.cellPos) + 1);
      result = this.world.getMapHeight();
      if (!(int16(result) > highInt16(v3c))) {
        // UNVERIFIED: eax at exit is sub_414cf0's ax; its upper 16 bits are the upper half of the CWorld
        // pointer (sub_414cf0 0x414cf7 mov eax,[ebp-4]) and cannot be reproduced. Draw callers ignore it.
        return result;
      }
      // consumed by the CObList vt+0 call at 0x439219 (stack sharing)
      idx = this.world.getCellObjectId(v3c);
      obj = this.world.getObjectById(idx);
      occList = obj.getOccupantList();
      result = occList.seek(8, 0);
      occupant = result;
      if (occupant !== 0) {
        do {
          occupant.getDrawOffset(v38, v34, 0);
          occupant.getDrawOffset(v30, v2c, 1);
          if (v38.get() < v30.get() && v34.get() > v2c.get()) {
            occupant.drawMobile(tileDrawer, x, y, animate);
          }
          result = occList.seek(6, 0);
          occupant = result;
        } while (occupant !== 0);
      }
      return result;
    }

    // Original: sub_4392f0 at 0x4392f0
    // vtable slot +0x80: remove child from the +0x2c list, then add it with key 4. thiscall (this, child), ret 4 (0x439316).
    addOccupant(occupant: CMapObject) {
      const list = this.occupants;
      list.removeAll(occupant);            // CObList remove, ret 4
      // CObList add, ret 8
      return list.insert(4, occupant);
    }

    // Original: sub_439320 at 0x439320
    // vtable slot +0x12c: remove child from the +0x2c list, then add it with key 8. thiscall (this, child), ret 4 (0x439346).
    /** Removes occupant from the child list and re-inserts it at the back (mode 8). */
    moveOccupantToBack(occupant: CCharacter) {
      const list = this.occupants;
      list.removeAll(occupant);
      return list.insert(8, occupant);
    }

    // Original: sub_439350 at 0x439350
    // vtable slot +0x84: remove child from the +0x2c list. thiscall (this, child), ret 4 (0x43936c).
    removeOccupant(occupant: CMapObject) {
      const list = this.occupants;
      return list.removeAll(occupant);
    }

    // Original: sub_439370 at 0x439370
    // vtable slot +0x154 (CStaticObject): ecx not read (arg1 per Q1, §7a); ret 4 (0x439376) → one stack slot (unused).
    // Note: callers push 3 args (sub_438c20 0x43928b..0x439299); the 2 extra slots are left on the caller's stack.
    /** Income of a business-table entry, scaled by condition, district and owner bonuses (0 default). */
    computeIncomeForType(businessType: any) {
      return 0;
    }

    // Original: sub_439380 at 0x439380
    // vtable slot +0xb4: selection marker draw. thiscall (this, ctile, x, y, s3 unused), ret 0x10 (0x4393c3).
    drawSelectionMarker(tileDrawer: CTileSet, x: number, y: number, unused: number) {
      if (this.selected === 0) {
        return; // eax not set: original returns caller's stale eax
      }
      tileDrawer.drawSprite(0xad2, x, y, this.selectionMarkerFrame);
      const lastFrame = (tileDrawer.getTileFrameCount(0xad2) - 1) | 0;
      if (lastFrame > this.selectionMarkerFrame) {
        this.selectionMarkerFrame = (this.selectionMarkerFrame + 1) | 0;
      }
      return lastFrame;
    }

    // Original: sub_4393c6 at 0x4393c6
    // vtable slot +0x5c. fastcall (this), plain ret (0x439549). Fills the 31*31 scratch grid 0x4a14b4 around this
    // object's cell via sub_447870, then for every marked world cell in the square calls vt+0xd8/+0xe0 on the cell
    // object and on its first child (vt+0x130).
    // Locals: var_30 = word [ebp-0x30] (radius from vt+0xe8), var_34 = word [ebp-0x34] (x), var_32 = word [ebp-0x32] (y),
    // var_2c / var_2a = words [ebp-0x2c] / [ebp-0x2a] (grid column / row). [ebp-0x18] / [ebp-0x20] = movsx var_30.
    scanSurroundings() {
      const visionRadius = this.getVisionRadius();
      const radius = int16(visionRadius);
      // 0x4a14b4 = uint8[31*31] scratch grid (_globals.md, mutable .bss).
      this.world.computeVisibilityArea(G.data_4a14b4, this.cellPos, visionRadius);
      const cellX = int16(this.cellPos);
      // only the low 16 bits
      let scanX = int16(cellX - radius);
      if ((cellX + radius) < scanX) {
        // eax at ret = [ebp-0x10] (loaded at 0x439400) = this+0x28 (interior pointer, §12b)
        return fieldPtr(this, 0x28);
      }
      let endX;
      do {
        const cellY = highInt16(this.cellPos);
        // low 16 bits only
        let scanY = int16(cellY - radius);
        if ((cellY + radius) >= scanY) {
          // pointers dereferenced locally only
          do {
            // only ax kept: G2 i32-trunc16
            const gridX = int16(scanX - this.cellPos + radius);
            // mov word [ebp-0x2a], ax. The dword at +0x2a straddles into +0x2c (G3); only ax is kept, so this is
            // hi16s(cellPos (+0x28)) arithmetic truncated to 16 bits.
            const gridY = int16(scanY - highInt16(this.cellPos) + radius);
            // packed: lo = var_34, hi = var_32
            // (= [this+8]); call sub_43bfb0 (ret 4); test eax, eax; je 0x439511
            if (this.world.isCellInMapBounds(pack16(scanX, scanY)) !== 0) {
              // imul (movsx var_2a) (low 32 bits)
              // The original does no bounds check on this index; cbyte throws if it falls outside the 964-byte grid
              // (adjacent .bss cannot be represented).
              const idx = ((2 * radius + 1) * gridY) + gridX;
              if (cbyte(G.data_4a14b4, idx) !== 0) {
                // CWorld slot +0x4, ret 4
                const w = this.world;
                const objectId = w.getCellObjectId(pack16(scanX, scanY));
                const w2 = this.world;
                const cellObj = w2.getObjectById(objectId);
                cellObj.markSeen();
                cellObj.updateRelation();
                const occupant = cellObj.getFirstOccupant();
                if (occupant !== 0) {
                  occupant.markSeen();
                  occupant.updateRelation();
                }
              }
            }
            scanY = int16(scanY + 1);
            // hi16 of +0x28
            // movsx ecx, var_32; cmp eax, ecx; jge 0x439477 (signed)
          } while ((highInt16(this.cellPos) + radius) >= scanY);
        }
        scanX = int16(scanX + 1);
        // movsx ecx, var_34; cmp eax, ecx; jge 0x439436 (signed)
        endX = int16(this.cellPos) + radius;
      } while (endX >= scanX);
      return endX;
    }

    // Original: sub_439550 at 0x439550
    // vtable slot +0x134: number of children (this+0x2c list, key 4 = first, key 5 = next) whose vt+0x54 is
    // nonzero. fastcall (this), plain ret (0x43957c). The counter is edi, incremented with `inc di` (16-bit).
    /** Counts occupants in the child list whose isAlive slot (vt54) is true. */
    countLiveOccupants() {
      let count = 0;
      // (CObList vt+0x0, ret 8)
      const list = this.occupants;
      let occupant = list.seek(4, count);
      if (occupant === 0) {
        return count;
      }
      const occupantList = this.occupants;
      do {
        if (occupant.isAlive() !== 0) {
          count = (count & 0xffff0000) | ((count + 1) & 0xffff);  // 16-bit; upper half of edi stays 0
        }
        // CObList vt+0x0, ret 8
        occupant = occupantList.seek(5, 0);
      } while (occupant !== 0);
      return count;                            // mov eax, edi; ret
    }

    // Original: sub_4395a0 at 0x4395a0
    // vtable slot +0x16c: forwards to the parent's slot +0x16c. fastcall (this), plain ret (0x4395b8).
    // The `push eax` at 0x4395a3 only reserves the local [ebp-4] (which then holds this); no argument is pushed for
    // the call, and every slot +0x16c target reads no stack slot (_abi.json: sub_4208d0/sub_4209c0/sub_42fa60/
    // sub_4395a0 params [ecx]).
    /** District class of the containing block (block table +8); statics forward to parent. */
    getDistrictClass() {
      const parent = this.parentBlock;
      return parent.getDistrictClass();
    }

    // Original: sub_402870 at 0x402870
    // Vtable slot +0xc (0x475920 and derived). No stack args (ret at 0x402879); ecx not read.
    // _abi.json: params [ecx].
    getPlacementKind() {
      return 1;
    }

    // Original: sub_4029c0 at 0x4029c0
    // Vtable slot +0x90 (0x475920 and derived). No stack args (ret at 0x4029c9); ecx not read.
    // _abi.json: params [ecx].
    isStaticObject() {
      return 1;
    }

    // Original: sub_4027e0 at 0x4027e0
    // CStaticObject ctor: thiscall (this, world, packedPos), ret 8 (0x402829). Returns this.
    /** Constructor (CStaticObject). */
    initStaticObject(world: CWorld, packedPos: number): any {
      this.initMapObject(world);                // CMapObject ctor
      this.cellPos = packedPos | 0;
      // CList init of the embedded CObList
      this.occupants.items.initList();
      setClass(this.occupants, CObList);    // embedded CObList vtable
      this.parentBlock = 0;
      setClass(this, CStaticObject);
      this.hitPoints = 1;
      this.lastSeenTime = -1000;
      return this;
    }

    // Original: sub_430220 at 0x430220
    // CStaticObject default (deserialisation) ctor: fastcall (this), ret (0x430253). Returns this.
    // Does not set +0x28 / +0x40 and leaves +0x20 = 0 from sub_4385a0 (GameObjectBase.md §4).
    /** Default constructor (CStaticObject). */
    initStaticObjectDefault(): any {
      this.initMapObjectDefault();                      // CMapObject default ctor
      // CList init
      this.occupants.field_0x4.initList();
      setClass(this.occupants, CObList);
      setClass(this, CStaticObject);
      this.lastSeenTime = -1000;
      return this;
    }






}

