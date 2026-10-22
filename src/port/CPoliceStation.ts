// CPoliceStation — vtable 0x47cc3c, base CStaticObject, size 0x48 (StaticBuildings.md "CPoliceStation").
//
// CPoliceStation — extra vtable method (vtable 0x47cc3c). Batch B_extra.
// No PseudoC sub_ file or ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { highInt16, int16, pack16, ugt, ult } from "../runtime/mem.js";
import { CCommandEx_480b1c, CCop, CPtr, CStaticObject, randomBelow, setClass } from "./classes.ts";
import { clearGameHudButton } from "./free_433b20.js";
// </imports>
import type { C437693, CWorld } from "./classes.ts";

// vtable 0x47cc3c
export class CPoliceStation extends CStaticObject {
    // Original: sub_420a10 at 0x420a10
    // vtable slot +0x0 (GetKind); Q1: vtable-slot target, takes ecx (unread).
    getKind() {
      return 0xb;
    }

    // Original: sub_420a20 at 0x420a20
    // vtable slot +0x14; Q1: vtable-slot target, takes ecx (unread).
    getDescription() {
      // CStringTable, bss
      return G.data_4a0cc0.getString(0x21, 0);
    }

    // Original: sub_420a40 at 0x420a40
    // vtable slot +0x64; Q1: vtable-slot target, takes ecx (unread).
    getFootprintSize() {
      return 1;
    }

    // Original: sub_420a60 at 0x420a60
    // vtable slot +0x168; Q1: vtable-slot target, takes ecx (unread).
    isSeeThrough() {
      return 0;
    }

    // Original: sub_429c40 at 0x429c40
    // vtable slot +0x24; fastcall (this).
    onAddedToWorld() {
      super.onAddedToWorld();
      return this.world.addToCategoryList(this, 0xd);
    }

    // Original: sub_429c60 at 0x429c60
    // vtable slot +0x2c; thiscall (this, int16 code), ret 4.
    onTimerEvent(eventCode: any) {
      if (int16(eventCode) !== 0x3ea) {
        // PseudoC drops this call
        return super.onTimerEvent(eventCode);
      }
      let cop1 = new CCop();     // operator new(0x48): new memory is zero-filled (ctor sub_423aa0 = CCop)
      const cell1 = this.world.findFreeRoadCellNearObject(this);
      cop1 = cop1.initCop(this.world, cell1, this);
      let cop2 = new CCop();     // operator new(0x48)
      const cell2 = this.world.findFreeRoadCellNearObject(this);       // 0x429caf..0x429cb4 (as above)
      cop2 = cop2.initCop(this.world, cell2, this);
      // push esi / push edi; call sub_43a990 (1 stack arg each;
      // PseudoC's "arg2 @ edi" is not an input — edi saved at 0x43a998 before use)
      this.world.registerObject(cop1);
      this.world.registerObject(cop2);
      this.issueCopOrders(cop1, 4, 0);
      this.issueCopOrders(cop2, 4, 0);
      return 1;
    }

    // Original: sub_429d13 at 0x429d13
    // vtable slot +0x74 (SetOwner override); thiscall, ret 4 (0x429d27) — its stack arg (arg2) is unused.
    setOwner(owner: any) {
      this.owner = 0;
      return this;
    }

    // Original: sub_429d30 at 0x429d30
    // vtable slot +0x68; plain `ret` (0x429d39): pops no stack args. Q1: vtable-slot target, takes ecx (unread).
    getSpriteId() {
      return 0xc18;
    }

    // Original: sub_429d40 at 0x429d40
    // vtable slot +0x18 (GetName); Q1: vtable-slot target, takes ecx (unread).
    getTypeName() {
      // CStringTable, bss
      return G.data_4a0cc0.getString(0x1a, 0);
    }

    // Original: sub_429d53 at 0x429d53
    // vtable slot +0x10; thiscall, ret 8 (0x429d91): 2 stack args, only [ebp+8] (arg2) is read; arg3 = [ebp+0xc] unused.
    drawInfoPanel(surface: any, shiftHeld: any) {
      // loop push ebx
      // sub_437760 does not read ecx (0x437766 loads ecx from [0x477994]); stack arg = i.
      for (let i = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      // vt+0x68 for CPoliceStation is sub_429d30, which pops nothing (plain ret), so these three
      // pushed dwords stay on the stack and become sub_437780's stack args 2..4 (sub_437780 ret 0x10).
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_429d94 at 0x429d94
    // vtable slot +0xbc; `ret 4` with no body (0x429d98): its stack arg (arg2) is unused.
    // Q1: vtable-slot target, takes ecx (unread).
    issueCommand(commandId: any) {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_429da0 at 0x429da0
    // vtable slot +0xa8; thiscall (this, arg2, arg3, arg4), ret 0xc (0x429dcf).
    drawSprite(tileDrawer: any, x: any, y: any) {
      const result = this.isVisible();
      if (!result) {
        return result;
      }
      // vt+0x68 = sub_429d30 pops nothing; the three dwords become sub_437780's stack args 2..4
      // (this function has no `mov esp, ebp`: 3 + 1 pushes are balanced by sub_437780's ret 0x10).
      const spriteId = this.getSpriteId();
      return tileDrawer.drawSprite(int16(spriteId), x, y, -1);
    }

    // Original: sub_429dd2 at 0x429dd2
    // vtable slot +0xa4 (Draw); thiscall, ret 0x14 (0x429dff): 5 stack args, [ebp+0x18] (arg6) is unused.
    draw(tileDrawer: C437693, x: number, y: number, blockSpriteArg: number, animate: number) {
      // PseudoC's trailing `arg1` argument is not pushed.
      const p = this.parentBlock;
      const spriteId = p.getCellSpriteIndex(blockSpriteArg, x, y, -1);
      // sub_437780's stack args 2..4 are the dwords that vt+0x174 leaves on the stack (stack sharing, §7a).
      // The parent +0x40 is always a CCityBlock: +0x40 is written only by the ctor (0, 0x40280a) and by slot +0x13c
      // sub_402b90 (0x402b9d), called at 0x4204ae (s0 = [ebp-0x30], the CCityBlock whose vtable 0x47cf28 is stored at
      // 0x42032f; sub_420312's only callers 0x403747 / 0x40378b use the object as is), at 0x43aad3 (sub_43a990: an
      // occupant's vt+0x8c parent, again a CCityBlock or 0) and at 0x402e93 (sub_402d80, dead code X6); see the same
      // proof at CCharacter_part4.js 0x42e2d8. The only live police-station ctor call is 0x42067b in sub_420312, whose
      // 0x4204ae then stores that CCityBlock (the other, 0x41fb23, is in dead sub_41f952, X6).
      // 0x47cf28+0x174 = sub_420790, `ret 4` at 0x4207c7 (pops arg5 only), so the
      // leftover dwords are (arg3, arg4, -1) as pushed at 0x429dde / 0x429ddb / 0x429dd9.
      return tileDrawer.drawSprite(int16(spriteId), x, y, -1);
    }

    // Original: sub_429e02 at 0x429e02
    // vtable slot +0x170; thiscall (this, obj=[ebp+8], int16 code=[ebp+0xc], val=[ebp+0x10]), ret 0xc.
    // PseudoC's "arg2 @ edi" is not an input (edi saved at 0x429e0a, written at 0x429e36 before use),
    // so it is dropped; the parameters keep PseudoC's names arg3/arg4/arg5.
    /** Handles a cop's report event and schedules a new patrol/pursuit order for it. */
    issueCopOrders(cop: any, eventCode: any, target_: any) {
      const code = int16(eventCode);
      // je / cmp dx,6
      if ((code === 4 || code === 6) && int16(this.isCancellingOrder) === 0) {
        // pointers dereferenced locally
        // var_2c = [ebp-0x2c] (word, x) and var_2a = [ebp-0x2a] (word, y); pushed together as one
        // dword at 0x429f16 / 0x429f28. Every jump-table case writes both before the push, and the `ja 0x429f16` skip
        // at 0x429e56 is never taken: ebx = movsx of sub_43b187(4) = rand() % 4, rand (0x46afd3: and eax, 0x7fff) is
        // non-negative, so ebx is 0..3. The original's uninitialised stack words are therefore never observed.
        let destX = 0;   // [ebp-0x2c]
        let destY = 0;   // [ebp-0x2a]
        let i;
        do {
          // sub_43b187 does not read ecx
          const ebx = int16(randomBelow(4));
          if (!ugt(ebx, 3)) {
            // table: 0x429e63, 0x429e7e, 0x429ebf, 0x429ed7
            const target = ro_u32(0x484010 + (ebx * 4));
            switch (target) {
              case 0x429e63:
                destX = int16(int16(this.cellPos) + -0x19);
                if (destX < 0) {
                  destX = 0;
                }
                // add eax, 0xffe7; mov [ebp-0x2a], ax. The dword at +0x2a straddles into +0x2c; only ax
                // is kept, so this equals hi16 arithmetic truncated to 16 bits (GameObjectBase.md G3).
                destY = int16(randomBelow(0x32) + highInt16(this.cellPos) + 0xffe7);
                break;
              case 0x429e7e:
                destX = int16(int16(this.cellPos) + 0x19);
                if (!(int16(this.world.getMapWidth()) > destX)) {
                  destX = int16(this.world.getMapWidth() + 0xffff);
                }
                // 0x429ea9..0x429eb9 (fallthrough), as in case 0x429e63 (GameObjectBase.md G3)
                destY = int16(randomBelow(0x32) + highInt16(this.cellPos) + 0xffe7);
                break;
              case 0x429ebf:
                destY = int16(highInt16(this.cellPos) + -0x19);
                if (destY < 0) {
                  destY = 0;
                }
                // dword read truncated to 16 bits, G2
                destX = int16(randomBelow(0x32) + this.cellPos + 0xffe7);
                break;
              case 0x429ed7:
                destY = int16(highInt16(this.cellPos) + 0x19);
                if (!(int16(this.world.getMapWidth()) > destY)) {
                  destY = int16(this.world.getMapWidth() + 0xffff);
                }
                // 0x429eff..0x429f12 (fallthrough), as in case 0x429ebf
                destX = int16(randomBelow(0x32) + this.cellPos + 0xffe7);
                break;
            }
          }
          // x = lo16, y = hi16
          // (callee reads word [ebp+8] and word [ebp+0xa], 0x43bfb8 / 0x43bfc3)
          i = this.world.isCellInMapBounds(pack16(destX, destY));
        } while (!i);
        const destId = this.world.getCellObjectId(pack16(destX, destY));   // one packed slot
        const world = this.world;
        const destObj = world.getObjectById(destId);
        let cmd1 = new CCommandEx_480b1c().initCommandEx480b1c(this.world, destObj, cop);             // operator new(0x5c) (ctor sub_423eb0 = CCommandEx_480b1c)
        const nowPtr1 = new CPtr();      // [ebp-0x28] stack CPtr (decision X2 / X3)
        const timePtr1 = new CPtr();      // [ebp-0x24] stack CPtr (decision X2 / X3)
        // sub_43c150(world, &var_28) -> sub_403430(ecx = result) -> sub_402cb0(&var_24, v)
        const when1 = timePtr1.setValue(this.world.copyGameTimeTo(nowPtr1).getValue()).field_0x0;
        this.world.scheduleEvent(cmd1, 1, when1);
        return;
      }
      if (code === 2) {
        this.isCancellingOrder = 1;
        // if (arg3->vt[0xa0]()) arg3->vt[0xa0]()->vt[0x7c]()
        if (cop.getCurrentCommand()) {
          const ebx = cop.getCurrentCommand();
          ebx.cancelCommand();
        }
        this.isCancellingOrder = 0;
        let cmd2 = new CCommandEx_480b1c().initCommandEx480b1c(this.world, target_, cop);             // operator new(0x5c)
        const nowPtr2 = new CPtr();      // [ebp-0x20] stack CPtr
        const timePtr2 = new CPtr();      // [ebp-0x1c] stack CPtr
        const when2 = timePtr2.setValue(this.world.copyGameTimeTo(nowPtr2).getValue()).field_0x0;
        this.world.scheduleEvent(cmd2, 1, when2);
        return;
      }
      // je / cmp dx,1
      if ((code === 3 || code === 1) && int16(this.isCancellingOrder) === 0) {
        let cmd3 = new CCommandEx_480b1c().initCommandEx480b1c(this.world, this, cop);             // operator new(0x5c)
        const nowPtr3 = new CPtr();      // [ebp-0x18] stack CPtr
        const timePtr3 = new CPtr();      // [ebp-0x14] stack CPtr
        const when3 = timePtr3.setValue(this.world.copyGameTimeTo(nowPtr3).getValue()).field_0x0;
        this.world.scheduleEvent(cmd3, 1, when3);
        return;
      }
      if (code === 5) {
        this.isCancellingOrder = 1;
        // if (arg3->vt[0xa0]()) arg3->vt[0xa0]()->vt[0x7c]()
        if (cop.getCurrentCommand()) {
          const ebx = cop.getCurrentCommand();
          ebx.cancelCommand();
        }
        this.isCancellingOrder = 0;
        let cmd4 = new CCommandEx_480b1c().initCommandEx480b1c(this.world, target_, cop);             // operator new(0x5c)
        const nowPtr4 = new CPtr();      // [ebp-0x10] stack CPtr
        const timePtr4 = new CPtr();       // [ebp-0xc] stack CPtr
        const when4 = timePtr4.setValue(this.world.copyGameTimeTo(nowPtr4).getValue()).field_0x0;
        this.world.scheduleEvent(cmd4, 1, when4);
      }
      // epilogue, ret 0xc
    }

    // Original: sub_42a143 at 0x42a143
    // vtable slot +0x15c; `ret 4` (0x42a149) — its stack arg (arg2) is unused. Q1: takes ecx (unread).
    canBeEnteredBy(mobile: any) {
      return 0;
    }

    // Original: sub_420a50 at 0x420a50
    // Vtable slot +0x158 of 0x47cc3c. No stack args (ret at 0x420a59); ecx not read.
    // _abi.json: params [ecx].
    getStructureKind() {
      return 5;
    }

    // Original: sub_420910 at 0x420910
    // ctor: thiscall (this, world, packedPos), ret 8 (0x420933).
    /** Constructor (CPoliceStation). */
    initPoliceStation(world: CWorld, packedPos: number): any {
      this.initStaticObject(world, packedPos);   // base CStaticObject ctor (ecx = this, push [ebp+8], [ebp+0xc])
      setClass(this, CPoliceStation);
      this.isCancellingOrder = 0;            // int16; PseudoC's dword store is wrong
      return this;
    }
}
