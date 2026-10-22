// CPoliceStation — vtable 0x47cc3c, base CStaticObject, size 0x48 (StaticBuildings.md "CPoliceStation").
//
// CPoliceStation — extra vtable method (vtable 0x47cc3c). Batch B_extra.
// No PseudoC sub_ file or ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { hi16s, i16, lo16s, pack16, ugt, ult } from "../runtime/mem.js";
import { CCommandEx_480b1c, CCop, CPtr, CStaticObject, randomBelow, setClass } from "./classes.ts";
import { clearGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x47cc3c
export class CPoliceStation extends CStaticObject {
    // Original: sub_420a10 at 0x420a10
    // vtable slot +0x0 (GetKind); Q1: vtable-slot target, takes ecx (unread).
    getKind(): any {
      return 0xb;                     // 0x420a13: mov eax, 0xb
    }

    // Original: sub_420a20 at 0x420a20
    // vtable slot +0x14; Q1: vtable-slot target, takes ecx (unread).
    getDescription(): any {
      // 0x420a23..0x420a2c: push 0; push 0x21; ecx = 0x4a0cc0 (CStringTable, bss); call sub_467000
      return G.data_4a0cc0.getString(0x21, 0);
    }

    // Original: sub_420a40 at 0x420a40
    // vtable slot +0x64; Q1: vtable-slot target, takes ecx (unread).
    getFootprintSize(): any {
      return 1;                       // 0x420a43: mov eax, 0x1
    }

    // Original: sub_420a60 at 0x420a60
    // vtable slot +0x168; Q1: vtable-slot target, takes ecx (unread).
    isSeeThrough(): any {
      return 0;                       // 0x420a63: xor eax, eax
    }

    // Original: sub_429c40 at 0x429c40
    // vtable slot +0x24; fastcall (this).
    onAddedToWorld(): any {
      super.onAddedToWorld();                               // 0x429c48: ecx = this
      return this.world.addToCategoryList(this, 0xd);   // 0x429c4d..0x429c53: push 0xd; push this; ecx = [this+8]
    }

    // Original: sub_429c60 at 0x429c60
    // vtable slot +0x2c; thiscall (this, int16 code), ret 4.
    onTimerEvent(eventCode: any): any {
      // 0x429c68: movsx eax, word [ebp+8]; cmp eax, 0x3ea; je
      if (i16(eventCode) !== 0x3ea) {
        // 0x429d02..0x429d07: push dword [ebp+8]; ecx = this; call sub_414f40 (PseudoC drops this call)
        return super.onTimerEvent(eventCode);
      }
      let cop1: any = new CCop();     // 0x429c78: operator new(0x48): new memory is zero-filled (ctor sub_423aa0 = CCop)
      const cell1 = this.world.findFreeRoadCellNearObject(this);
      cop1 = cop1.initCop(this.world, cell1, this);   // 0x429c92..0x429c98: push eax; push [ebx+8]; ecx = esi
      let cop2: any = new CCop();     // 0x429c9f: operator new(0x48)
      const cell2 = this.world.findFreeRoadCellNearObject(this);       // 0x429caf..0x429cb4 (as above)
      cop2 = cop2.initCop(this.world, cell2, this);   // 0x429cb9..0x429cbf
      // 0x429cc6..0x429cd3: push esi / push edi; ecx = [ebx+8]; call sub_43a990 (1 stack arg each;
      // PseudoC's "arg2 @ edi" is not an input — edi saved at 0x43a998 before use)
      this.world.registerObject(cop1);
      this.world.registerObject(cop2);
      this.issueCopOrders(cop1, 4, 0);   // 0x429cd8..0x429ce1: push 0; push 4; push esi; ecx = this; call [vt+0x170]
      this.issueCopOrders(cop2, 4, 0);   // 0x429ce7..0x429cf0
      return 1;                              // 0x429cf6: mov eax, 1
    }

    // Original: sub_429d13 at 0x429d13
    // vtable slot +0x74 (SetOwner override); thiscall, ret 4 (0x429d27) — its stack arg (arg2) is unused.
    setOwner(owner: any): any {
      this.owner = 0;            // 0x429d1d: mov dword [eax+0x14], 0
      return this;                    // eax = [ebp-4] = this at return (0x429d1a)
    }

    // Original: sub_429d30 at 0x429d30
    // vtable slot +0x68; plain `ret` (0x429d39): pops no stack args. Q1: vtable-slot target, takes ecx (unread).
    getSpriteId(): any {
      return 0xc18;                   // 0x429d33: mov eax, 0xc18
    }

    // Original: sub_429d40 at 0x429d40
    // vtable slot +0x18 (GetName); Q1: vtable-slot target, takes ecx (unread).
    getTypeName(): any {
      // 0x429d43..0x429d4c: push 0; push 0x1a; ecx = 0x4a0cc0 (CStringTable, bss); call sub_467000
      return G.data_4a0cc0.getString(0x1a, 0);
    }

    // Original: sub_429d53 at 0x429d53
    // vtable slot +0x10; thiscall, ret 8 (0x429d91): 2 stack args, only [ebp+8] (arg2) is read; arg3 = [ebp+0xc] unused.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      // 0x429d5f..0x429d6d: xor ebx, ebx; loop push ebx; ecx = arg2; call sub_437760; inc ebx; cmp ebx, 6; jb
      // sub_437760 does not read ecx (0x437766 loads ecx from [0x477994]); stack arg = i.
      for (let i: any = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      // 0x429d6f..0x429d80: push -1; push 0x1e8; push 0x113; ecx = this; call [vt+0x68].
      // vt+0x68 for CPoliceStation is sub_429d30, which pops nothing (plain ret), so these three
      // pushed dwords stay on the stack and become sub_437780's stack args 2..4 (sub_437780 ret 0x10).
      const spriteId = this.getSpriteId();
      // 0x429d83..0x429d87: cwde; push eax; ecx = arg2; call sub_437780
      return surface.drawSprite(i16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_429d94 at 0x429d94
    // vtable slot +0xbc; `ret 4` with no body (0x429d98): its stack arg (arg2) is unused.
    // Q1: vtable-slot target, takes ecx (unread).
    issueCommand(commandId: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_429da0 at 0x429da0
    // vtable slot +0xa8; thiscall (this, arg2, arg3, arg4), ret 0xc (0x429dcf).
    drawSprite(tileDrawer: any, x: any, y: any): any {
      const result = this.isVisible();   // 0x429da6..0x429daa: ecx = this; call [vt+0xdc]
      if (!result) {                            // 0x429db0: test eax, eax; je 0x429dcd
        return result;
      }
      // 0x429db4..0x429dc0: push -1; push [ebp+0x10]; push [ebp+0xc]; ecx = this; call [vt+0x68].
      // vt+0x68 = sub_429d30 pops nothing; the three dwords become sub_437780's stack args 2..4
      // (this function has no `mov esp, ebp`: 3 + 1 pushes are balanced by sub_437780's ret 0x10).
      const spriteId = this.getSpriteId();
      // 0x429dc3..0x429dc8: cwde; push eax; ecx = [ebp+8]; call sub_437780
      return tileDrawer.drawSprite(i16(spriteId), x, y, -1);
    }

    // Original: sub_429dd2 at 0x429dd2
    // vtable slot +0xa4 (Draw); thiscall, ret 0x14 (0x429dff): 5 stack args, [ebp+0x18] (arg6) is unused.
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any {
      // 0x429dd9..0x429dec: push -1; push [ebp+0x10]; push [ebp+0xc]; push [ebp+0x14];
      // ecx = [this+0x40]; call [vt+0x174]. (PseudoC's trailing `arg1` argument is not pushed.)
      const p = this.parentBlock;
      const spriteId = p.getCellSpriteIndex(blockSpriteArg, x, y, -1);
      // 0x429df2..0x429df7: cwde; push eax; ecx = [ebp+8]; call sub_437780 (ret 0x10).
      // sub_437780's stack args 2..4 are the dwords that vt+0x174 leaves on the stack (stack sharing, §7a).
      // The parent +0x40 is always a CCityBlock: +0x40 is written only by the ctor (0, 0x40280a) and by slot +0x13c
      // sub_402b90 (0x402b9d), called at 0x4204ae (s0 = [ebp-0x30], the CCityBlock whose vtable 0x47cf28 is stored at
      // 0x42032f; sub_420312's only callers 0x403747 / 0x40378b use the object as is), at 0x43aad3 (sub_43a990: an
      // occupant's vt+0x8c parent, again a CCityBlock or 0) and at 0x402e93 (sub_402d80, dead code X6); see the same
      // proof at CCharacter_part4.js 0x42e2d8. The only live police-station ctor call is 0x42067b in sub_420312, whose
      // 0x4204ae then stores that CCityBlock (the other, 0x41fb23, is in dead sub_41f952, X6).
      // 0x47cf28+0x174 = sub_420790, `ret 4` at 0x4207c7 (pops arg5 only), so the
      // leftover dwords are (arg3, arg4, -1) as pushed at 0x429dde / 0x429ddb / 0x429dd9.
      return tileDrawer.drawSprite(i16(spriteId), x, y, -1);
    }

    // Original: sub_429e02 at 0x429e02
    // vtable slot +0x170; thiscall (this, obj=[ebp+8], int16 code=[ebp+0xc], val=[ebp+0x10]), ret 0xc.
    // PseudoC's "arg2 @ edi" is not an input (edi saved at 0x429e0a, written at 0x429e36 before use),
    // so it is dropped; the parameters keep PseudoC's names arg3/arg4/arg5.
    /** Handles a cop's report event and schedules a new patrol/pursuit order for it. */
    issueCopOrders(cop: any, eventCode: any, target_: any): any {
      const code = i16(eventCode);                       // 0x429e0e: mov dx, word [ebp+0xc]
      // 0x429e12..0x429e2a: cmp dx,4; je / cmp dx,6; jne 0x429f9c; cmp word [this+0x44],0; jne 0x429f9c
      if ((code === 4 || code === 6) && i16(this.isCancellingOrder) === 0) {
        // 0x429e30..0x429e42: esi = this+8, edi = this+0x2a, [ebp-8] = this+0x28 (pointers dereferenced locally)
        // var_2c = [ebp-0x2c] (word, x) and var_2a = [ebp-0x2a] (word, y); pushed together as one
        // dword at 0x429f16 / 0x429f28. Every jump-table case writes both before the push, and the `ja 0x429f16` skip
        // at 0x429e56 is never taken: ebx = movsx of sub_43b187(4) = rand() % 4, rand (0x46afd3: and eax, 0x7fff) is
        // non-negative, so ebx is 0..3. The original's uninitialised stack words are therefore never observed.
        let destX: any = 0;   // [ebp-0x2c]
        let destY: any = 0;   // [ebp-0x2a]
        let i: any;
        do {
          // 0x429e45..0x429e49: push 4; ecx = [this+8]; call sub_43b187 (sub_43b187 does not read ecx)
          const ebx = i16(randomBelow(4));         // 0x429e4e..0x429e50: mov ebx, eax; movsx ebx, bx
          if (!ugt(ebx, 3)) {                     // 0x429e53..0x429e56: cmp ebx, 3; ja 0x429f16 (unsigned)
            // 0x429e5c: jmp dword [4*ebx + 0x484010] (table: 0x429e63, 0x429e7e, 0x429ebf, 0x429ed7)
            const target = ro_u32(0x484010 + Math.imul(ebx, 4));
            switch (target) {
              case 0x429e63:
                // 0x429e63..0x429e6d: mov cx, word [this+0x28]; add cx, -0x19; mov [ebp-0x2c], cx
                destX = i16(lo16s(this.cellPos) + -0x19);
                if (destX < 0) {                 // 0x429e71..0x429e76: cmp cx, 0; jns
                  destX = 0;                     // 0x429e78: mov [ebp-0x2c], dx (dx = 0)
                }
                // 0x429e7c: jmp 0x429ea9
                // 0x429ea9..0x429eb9: push 0x32; ecx = [this+8]; call sub_43b187; add eax, dword [this+0x2a];
                // add eax, 0xffe7; mov [ebp-0x2a], ax. The dword at +0x2a straddles into +0x2c; only ax
                // is kept, so this equals hi16 arithmetic truncated to 16 bits (GameObjectBase.md G3).
                destY = i16(randomBelow(0x32) + hi16s(this.cellPos) + 0xffe7);
                break;
              case 0x429e7e:
                // 0x429e7e..0x429e88: mov cx, word [this+0x28]; add cx, 0x19; mov [ebp-0x2c], cx
                destX = i16(lo16s(this.cellPos) + 0x19);
                // 0x429e8c..0x429e97: ecx = [this+8]; call sub_414cd0; cmp ax, [ebp-0x2c]; jg 0x429ea9 (signed 16)
                if (!(i16(this.world.getMapWidth()) > destX)) {
                  // 0x429e99..0x429ea5: call sub_414cd0 again; add eax, 0xffff; mov [ebp-0x2c], ax
                  destX = i16(this.world.getMapWidth() + 0xffff);
                }
                // 0x429ea9..0x429eb9 (fallthrough), as in case 0x429e63 (GameObjectBase.md G3)
                destY = i16(randomBelow(0x32) + hi16s(this.cellPos) + 0xffe7);
                break;
              case 0x429ebf:
                // 0x429ebf..0x429ec6: mov cx, word [this+0x2a]; add cx, -0x19; mov [ebp-0x2a], cx
                destY = i16(hi16s(this.cellPos) + -0x19);
                if (destY < 0) {                 // 0x429eca..0x429ecf: cmp cx, 0; jns
                  destY = 0;                     // 0x429ed1: mov [ebp-0x2a], dx (dx = 0)
                }
                // 0x429ed5: jmp 0x429eff
                // 0x429eff..0x429f12: push 0x32; ecx = [this+8]; call sub_43b187; add eax, dword [this+0x28];
                // add eax, 0xffe7; mov [ebp-0x2c], ax (dword read truncated to 16 bits, G2)
                destX = i16(randomBelow(0x32) + this.cellPos + 0xffe7);
                break;
              case 0x429ed7:
                // 0x429ed7..0x429ede: mov cx, word [this+0x2a]; add cx, 0x19; mov [ebp-0x2a], cx
                destY = i16(hi16s(this.cellPos) + 0x19);
                // 0x429ee2..0x429eed: ecx = [this+8]; call sub_414cd0; cmp ax, [ebp-0x2a]; jg 0x429eff (signed 16)
                if (!(i16(this.world.getMapWidth()) > destY)) {
                  // 0x429eef..0x429efb: call sub_414cd0 again; add eax, 0xffff; mov [ebp-0x2a], ax
                  destY = i16(this.world.getMapWidth() + 0xffff);
                }
                // 0x429eff..0x429f12 (fallthrough), as in case 0x429ebf
                destX = i16(randomBelow(0x32) + this.cellPos + 0xffe7);
                break;
            }
          }
          // 0x429f16..0x429f1b: push dword [ebp-0x2c] (x = lo16, y = hi16); ecx = [this+8]; call sub_43bfb0
          // (callee reads word [ebp+8] and word [ebp+0xa], 0x43bfb8 / 0x43bfc3)
          i = this.world.isCellInMapBounds(pack16(destX, destY));
        } while (!i);                             // 0x429f20..0x429f22: test eax, eax; je 0x429e45
        // 0x429f28..0x429f36: push dword [ebp-0x2c]; [ebp-4] = this+8; ecx = [this+8]; call sub_43ab00
        const destId = this.world.getCellObjectId(pack16(destX, destY));   // one packed slot
        // 0x429f3b..0x429f43: push eax; ecx = world; call [world.vt+4]
        const world = this.world;
        const destObj = world.getObjectById(destId);
        let cmd1: any = new CCommandEx_480b1c().initCommandEx480b1c(this.world, destObj, cop);             // 0x429f48: operator new(0x5c) (ctor sub_423eb0 = CCommandEx_480b1c)
        const nowPtr1 = new CPtr();      // [ebp-0x28] stack CPtr (decision X2 / X3)
        const timePtr1 = new CPtr();      // [ebp-0x24] stack CPtr (decision X2 / X3)
        // 0x429f6a..0x429f88: sub_43c150(world, &var_28) -> sub_403430(ecx = result) -> sub_402cb0(&var_24, v); push dword [eax]
        const when1 = timePtr1.setValue(this.world.copyGameTimeTo(nowPtr1).getValue()).field_0x0;
        this.world.scheduleEvent(cmd1, 1, when1);   // 0x429f8a..0x429f92: push 1; push ebx; ecx = [this+8]
        return;                                   // 0x429f97: jmp 0x42a053
      }
      // 0x429f9c
      if (code === 2) {                             // 0x429f9c..0x429fa0: cmp dx, 2; je 0x42a05c
        this.isCancellingOrder = 1;                      // 0x42a05f: mov word [this+0x44], 1
        // 0x42a065..0x42a085: if (arg3->vt[0xa0]()) arg3->vt[0xa0]()->vt[0x7c]()
        if (cop.getCurrentCommand()) {
          const ebx = cop.getCurrentCommand();
          ebx.cancelCommand();
        }
        this.isCancellingOrder = 0;                      // 0x42a08b: mov word [this+0x44], 0
        let cmd2: any = new CCommandEx_480b1c().initCommandEx480b1c(this.world, target_, cop);             // 0x42a091: operator new(0x5c)
        const nowPtr2 = new CPtr();      // [ebp-0x20] stack CPtr
        const timePtr2 = new CPtr();      // [ebp-0x1c] stack CPtr
        // 0x42a0b6..0x42a0d5
        const when2 = timePtr2.setValue(this.world.copyGameTimeTo(nowPtr2).getValue()).field_0x0;
        this.world.scheduleEvent(cmd2, 1, when2);  // 0x42a0d7..0x42a0e0
        return;                                   // 0x42a0e5: jmp 0x42a053
      }
      // 0x429fa6..0x429fba: cmp dx,3; je / cmp dx,1; jne 0x429fc0; cmp word [this+0x44],0; je 0x42a0ea
      if ((code === 3 || code === 1) && i16(this.isCancellingOrder) === 0) {
        let cmd3: any = new CCommandEx_480b1c().initCommandEx480b1c(this.world, this, cop);             // 0x42a0ea: operator new(0x5c)
        const nowPtr3 = new CPtr();      // [ebp-0x18] stack CPtr
        const timePtr3 = new CPtr();      // [ebp-0x14] stack CPtr
        // 0x42a10f..0x42a12e
        const when3 = timePtr3.setValue(this.world.copyGameTimeTo(nowPtr3).getValue()).field_0x0;
        this.world.scheduleEvent(cmd3, 1, when3);  // 0x42a130..0x42a139
        return;                                   // 0x42a13e: jmp 0x42a053
      }
      // 0x429fc0: cmp dx, 5; jne 0x42a053
      if (code === 5) {
        this.isCancellingOrder = 1;                      // 0x429fcd: mov word [this+0x44], 1
        // 0x429fd3..0x429ff3: if (arg3->vt[0xa0]()) arg3->vt[0xa0]()->vt[0x7c]()
        if (cop.getCurrentCommand()) {
          const ebx = cop.getCurrentCommand();
          ebx.cancelCommand();
        }
        this.isCancellingOrder = 0;                      // 0x429ff9: mov word [this+0x44], 0
        let cmd4: any = new CCommandEx_480b1c().initCommandEx480b1c(this.world, target_, cop);             // 0x429fff: operator new(0x5c)
        const nowPtr4 = new CPtr();      // [ebp-0x10] stack CPtr
        const timePtr4 = new CPtr();       // [ebp-0xc] stack CPtr
        // 0x42a024..0x42a043
        const when4 = timePtr4.setValue(this.world.copyGameTimeTo(nowPtr4).getValue()).field_0x0;
        this.world.scheduleEvent(cmd4, 1, when4);  // 0x42a045..0x42a04e
      }
      // 0x42a053: epilogue, ret 0xc
    }

    // Original: sub_42a143 at 0x42a143
    // vtable slot +0x15c; `ret 4` (0x42a149) — its stack arg (arg2) is unused. Q1: takes ecx (unread).
    canBeEnteredBy(mobile: any): any {
      return 0;                       // 0x42a146: xor eax, eax
    }

    // Original: sub_420a50 at 0x420a50
    // Vtable slot +0x158 of 0x47cc3c. No stack args (ret at 0x420a59); ecx not read.
    // _abi.json: params [ecx].
    getStructureKind(): any {
      return 5; // 0x420a53: mov eax, 0x5; 0x420a59: ret
    }

    // Original: sub_420910 at 0x420910
    // ctor: thiscall (this, world, packedPos), ret 8 (0x420933).
    /** Constructor (CPoliceStation). */
    initPoliceStation(world: any, packedPos: any): any {
      this.initStaticObject(world, packedPos);   // 0x42091e: base CStaticObject ctor (ecx = this, push [ebp+8], [ebp+0xc])
      setClass(this, CPoliceStation);        // 0x420923: mov dword [ebx], 0x47cc3c
      this.isCancellingOrder = 0;            // 0x420929: mov word [ebx+0x44], 0 (int16; PseudoC's dword store is wrong)
      return this;                    // 0x42092f: mov eax, ebx
    }
}
