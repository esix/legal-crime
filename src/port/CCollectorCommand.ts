// CCollectorCommand — vtable 0x483dc0, base CUnitOrderCommand 0x483a60 (→ CMovementCommand 0x480bac → CCommand 0x483830),
// size 0x70, not created by the factory; slot +0x50 reports 0x17 (ControlsCommands.md §3.6).
// Own fields: +0x60 ptr (search area, a CBlockBase-derived block), +0x64 int16 scan index, +0x68 embedded CPtr
// (timestamp), +0x6c int16 state. Inherited CMovementCommand +0x28 actor, +0x2c current target.
// <imports>
import { ro_f32, ro_i32 } from "../runtime/image.js";
import { highInt16, idiv32, int16, irem32, localRef, pack16 } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32, toFloat32 } from "../runtime/x87.js";
import { CMovementCommand, CUnitOrderCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { getMinutesPerWeek } from "./free_402000.js";
import { addGameTime } from "./free_402d20.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { isUnsignedGreater } from "./free_427c28.js";
// </imports>
import type { CCharacter, CWorld } from "./classes.ts";

// vtable 0x483dc0
export class CCollectorCommand extends CUnitOrderCommand {
    // Original: sub_428d62 at 0x428d62
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` at every exit, no stack slots. Returns the eax of the
    // last call on each path. Control flow follows the asm block addresses (pc = next block).
    // [ebp-0x14] / [ebp-0x10] / [ebp-4] / [ebp-8] = &this->actor (+0x28) / &this->destination (+0x2c) (re-read at each use).
    finishCommand() {
      this.resetPositionHistory();
      let pc;
      if (!this.actor.isAlive()) {
        pc = 0x428fcc;
      } else if (this.destination === 0) {
        pc = 0x428f20;
      } else {
        // [ebp-0x60]: uninitialised float local, written by the callee (CCharacter slot +0x100 = sub_4387f6
        // stores `fstp dword [eax]` with eax = [ebp+8] and returns that pointer).
        const distBuf = localRef(0);
        const distPtr = this.actor.getDistanceTo(distBuf, this.destination);
        const st1 = fromDouble(distPtr.get());  // float32 value, exact; §12a
        const st0 = fromInt32(1);
        // compare ST0 = 1.0 with ST1 = value, pop both
        const sw = fcomSW(st0, st1);
        if ((sw & 0x100) !== 0) {             // CF = C0: 1.0 < value, or unordered
          pc = 0x428f20;
        } else if (this.destination.getKind() === 9) {
          pc = 0x428fe6;
        } else if (this.destination.getKind() === 0 &&
                   this.destination.getBusinessCategory() === 3) {
          pc = 0x428fe6;
        } else if (this.destination.getKind() !== 0) {
          pc = 0x428ec2;
        } else {
          const targetOwner = this.destination.getOwner();
          const actorOwner = this.actor.getOwner();
          if (targetOwner !== actorOwner) {
            pc = 0x428ec2;
          } else {
            // no stack slot pushed
            const income = this.destination.collectIncome();
            this.actor.addCarriedMoney(income);
            if (this.isCollectorStarted === 0) {
              this.isCollectorStarted = 1;
              this.collectionBlock.onCollectorStarted(this.actor);
            }
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination === 0) {
              this.destination = this.findNearestCashDepot();
            }
            // sub_424120 returns the mobile's +0x28 host @0x42412a and pops nothing, plain `ret` @0x424130);
            // call [vt+0x84] (detach). The actor push @0x428e71 survives GetHost and is
            // the stack arg of vt+0x84 (stack sharing, §7a; same push/GetHost/detach sequence as CCadillac 0x42eec1 and
            // CWorld 0x43aba6). The actor is the CCharacter built by sub_41fc15 / sub_41ff60 (ctor sub_428cf0 @0x428d35);
            // its host is a map object, whose +0x84 is sub_439350 (static objects, `ret 4` @0x43936c) or sub_424060
            // (mobiles, `ret 4` @0x424064); both pop the actor.
            const actor_4 = this.actor;
            const host = actor_4.getHostObject();
            host.removeOccupant(actor_4);
            const nowPtr1 = new CPtr();   // [ebp-0x2c] stack CPtr
            const wakePtr1 = new CPtr();   // [ebp-0x28] stack CPtr
            const now1 = this.world.copyGameTimeTo(nowPtr1).getValue();
            const interval1 = getBaseTimeInterval();
            const wakeTime1 = (now1 + interval1) | 0;
            return this.world.scheduleEvent(this, 0x3ea, wakePtr1.setValue(wakeTime1).value);
          }
        }
      }
      for (;;) {
        switch (pc) {
          case 0x428ec2: {
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination === 0) {
              this.blockScanIndex = 0;
              this.destination = this.findNextIncomeBusinessInBlock();
              if (this.destination === 0) {
                pc = 0x428f42;
                continue;
              }
            }
            const nowPtr2 = new CPtr();   // [ebp-0x24] stack CPtr
            const wakePtr2 = new CPtr();   // [ebp-0x20] stack CPtr
            const now2 = this.world.copyGameTimeTo(nowPtr2).getValue();
            const interval2 = getBaseTimeInterval();
            const wakeTime2 = (now2 + interval2) | 0;
            return this.world.scheduleEvent(this, 0x3ea, wakePtr2.setValue(wakeTime2).value);
          }
          case 0x428f20:
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination !== 0) {
              pc = 0x428f90;
              continue;
            }
            this.blockScanIndex = 0;
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination !== 0) {
              pc = 0x428f90;
              continue;
            }
            pc = 0x428f42;                    // falls through to 0x428f42
            continue;
          case 0x428f42: {
            const owner = this.actor.getOwner();
            this.collectionBlock.removeCollectorEntry(owner);
            super.finishCommand();
            this.actor.markForRemoval();
            this.world.addToCategoryList(this.actor, 0xf);
            return this.world.unregisterObject(this.actor);
          }
          case 0x428f90: {
            const nowPtr3 = new CPtr();   // [ebp-0x1c] stack CPtr
            const wakePtr3 = new CPtr();   // [ebp-0x18] stack CPtr
            const now3 = this.world.copyGameTimeTo(nowPtr3).getValue();
            const interval3 = getBaseTimeInterval();
            const wakeTime3 = (now3 + interval3) | 0;
            return this.world.scheduleEvent(this, 0x3ea, wakePtr3.setValue(wakeTime3).field_0x0);
          }
          case 0x428fcc:
            this.collectionBlock.onCollectorLost(this.actor);
            return super.finishCommand();
          case 0x428fe6: {
            const money = this.actor.getCarriedMoney();
            // GetPlayer, no stack slot
            const player = this.actor.getOwner();
            player.addIncome(money);   // takes the 0x428ff6 push
            this.actor.clearCarriedMoney();
            const maxHp = this.actor.getMaxHitPoints();
            this.actor.setCurrentHp(maxHp);
            this.blockScanIndex = 0;
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination === 0) {
              pc = 0x428f42;
              continue;
            }
            const nextRound = new CPtr();   // [ebp-0x5c] stack CPtr
            nextRound.clearValue();
            // actor; [ebp-8] = &this->actor (+0x28) @0x428fe6/0x428fed
            // GetHost, CCharacter sub_424120, no stack slot
            // call [vt+0x84] (detach). As at 0x428e80: the actor push @0x429055 is the stack arg of the host's +0x84
            // (sub_439350 / sub_424060, both `ret 4`).
            const actor_15 = this.actor;
            const host2 = actor_15.getHostObject();
            host2.removeOccupant(actor_15);
            const nowPtr4 = new CPtr();   // [ebp-0x54] stack CPtr
            const quarterPtr = new CPtr();   // [ebp-0x58] stack CPtr
            const roundEndPtr = new CPtr();   // [ebp-0x50] stack CPtr
            // stays on the stack; _abi.md §8 stack sharing: 2nd arg of sub_429b50)
            const now_1 = this.world.copyGameTimeTo(nowPtr4).value;
            const quarterWeek = getMinutesPerWeek() >>> 2;
            const q_1 = quarterPtr.setValue(quarterWeek).value;
            // CPtr value
            const roundEnd = addGameTime(this.collectionRoundTime.value, q_1);
            // args: the 0x42909f push, then the 0x429076 push
            if (isUnsignedGreater(roundEndPtr.setValue(roundEnd).value, now_1) === 0) {
              const interval4 = getBaseTimeInterval();
              const intervalPtr = new CPtr();   // [ebp-0x3c] stack CPtr
              const nowPtr5 = new CPtr();   // [ebp-0x40] stack CPtr
              const nextPtr = new CPtr();   // [ebp-0x38] stack CPtr
              const copyPtr2 = new CPtr();   // [ebp-0x34] stack CPtr
              const p_1 = intervalPtr.setValue(interval4).value;
              const p_2 = this.world.copyGameTimeTo(nowPtr5).value;
              const nextTime = addGameTime(p_2, p_1);
              nextRound.setValueAndCopyTo(copyPtr2, nextPtr.setValue(nextTime).value);
            } else {
              const quarterWeek2 = getMinutesPerWeek() >>> 2;
              const quarterPtr2 = new CPtr();   // [ebp-0x4c] stack CPtr
              const roundEndPtr2 = new CPtr();   // [ebp-0x48] stack CPtr
              const copyPtr3 = new CPtr();   // [ebp-0x44] stack CPtr
              const q_2 = quarterPtr2.setValue(quarterWeek2).value;
              const roundEnd2 = addGameTime(this.collectionRoundTime.value, q_2);
              nextRound.setValueAndCopyTo(copyPtr3, roundEndPtr2.setValue(roundEnd2).value);
            }
            const copyPtr = new CPtr();   // [ebp-0x30] stack CPtr
            this.collectionRoundTime.setValueAndCopyTo(copyPtr, nextRound.value);
            return this.world.scheduleEvent(this, 0x3ea, nextRound.value);
          }
          default:
            throw new Error('sub_428d62: bad pc 0x' + pc.toString(16));
        }
      }
    }

    // Original: sub_429b00 at 0x429b00
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x17;
    }

    // Original: sub_429b10 at 0x429b10
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429b46).
    // The inlined dtor chain stores the CCollectorCommand, CUnitOrderCommand and CMovementCommand vtables in turn.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CCollectorCommand);
        setClass(this, CUnitOrderCommand);
        setClass(this, CMovementCommand);
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_429146 at 0x429146
    // non-virtual thiscall (ecx = this), plain `ret`, no stack slots. Scans the area's cells starting at
    // this->blockScanIndex (+0x64) for an object whose kind (vt+0) is 0, owned by the actor's owner (vt+0x78), and whose
    // vt+0x194 row of the table at 0x4817f4 (stride 0x30) is non-zero. Returns that object or 0.
    /** Scans block cells from the scan index for the next owned business with income; returns it or 0. */
    findNextIncomeBusinessInBlock() {
      // The area's slot +0x170 (CBlockBase sub_4209d0) returns an 8-byte rect in edx:eax (_abi.json returns: edx:eax,
      // §7a → [eax, edx]): eax = [+0x44] (x0 lo16, x1 hi16) @0x4209dd, edx = [+0x48] (y0 lo16, y1 hi16) @0x4209da.
      const [rectX, rectY] = this.collectionBlock.getBlockRect();
      // The area's +0x170 is always sub_4209d0. Proof: sub_429146 is called only from sub_428d62
      // (0x428e58 .. 0x429038), slot +0x88 of 0x483dc0 only (no derived class). +0x60 is written only by the ctor
      // sub_428cf0 (@0x428d2c, s1), whose only callers 0x41fcfb (sub_41fc15: s1 = ebx = this @0x41fc1e/0x41fcf3) and
      // 0x4200be (sub_41ff60: s1 = edi = this @0x41ff69/0x4200b8) are slots +0x178 / +0x2c of 0x47caa8 (CBlockBase) and
      // 0x47cf28 (CCityBlock) only; both vtables have +0x170 = sub_4209d0 and nothing derives from CCityBlock.
      // only bx is used below
      const widthRaw = (((highInt16(rectX) - rectX) | 0) + 1) | 0;
      const width = int16(widthRaw);
      const height = int16((((highInt16(rectY) - rectY) | 0) + 1) | 0);
      const cellCount = width * height;
      // blockScanIndex (+0x64)
      const rowLen = int16(widthRaw);
      for (;;) {
        if (!(this.blockScanIndex < cellCount)) {
          return 0;
        }
        const index = this.blockScanIndex;
        const cellX = (irem32(index, rowLen, 0x4291ab) + rectX) | 0;
        const cellY = (idiv32(index, rowLen, 0x4291b9) + rectY) | 0;
        const cellPos = pack16(cellX, cellY);        // [ebp-0x10] dword = x (lo16) | y (hi16 at [ebp-0xe])
        const objId = this.world.getCellObjectId(cellPos);
        // world object lookup; reads the low word
        const obj = this.world.getObjectById(objId);
        this.blockScanIndex = ((this.blockScanIndex + 1) << 16) >> 16;
        if (obj.getKind()) {
          continue;
        }
        const objOwner = obj.getOwner();
        const actorOwner = this.actor.getOwner();
        if (objOwner !== actorOwner) {
          continue;
        }
        const bizType = obj.getBusinessType();
        if (ro_i32(0x4817f4 + Math.imul(bizType, 0x30)) === 0) {
          continue;
        }
        return obj;
      }
    }

    // Original: sub_429221 at 0x429221
    // non-virtual thiscall (ecx = this), plain `ret`, no stack slots. Iterates world list 0 and returns the object
    // nearest to the actor (distance from actor vt+0x100) among those owned by the actor's owner whose kind is 9,
    // or kind 0 with vt+0x1a8 == 3. Returns 0 if none is nearer than the float at 0x483820 (10000.0).
    /** Returns the owner's HQ or category-3 business nearest the actor (under 10000), or 0. */
    findNearestCashDepot() {
      // read-only float32 10000.0, _globals.md B.1
      let bestDist = toFloat32(fromDouble(ro_f32(0x483820)));
      let best = 0;
      // (ret 4: pops only the last 0; _abi.md §8: the 4 and 0 stay as the stack args of the list call [edx] @0x429250)
      const list = this.world.getCategoryList(0);
      let obj = list.seek(4, 0);
      if (!obj) {
        return best;
      }
      // actor (+0x28), re-read at each use
      do {
        const objOwner = obj.getOwner();
        const actorOwner = this.actor.getOwner();
        if (objOwner === actorOwner) {
          let match = false;
          if (obj.getKind() === 9) {
            match = true;
          } else if (obj.getKind() === 0) {
            if (obj.getBusinessCategory() === 3) {
              match = true;
            }
          }
          if (match) {
            // [ebp-4]: uninitialised float local, written by the callee (CCharacter slot +0x100 = sub_4387f6).
            const distRef = localRef(0);
            const distPtr = this.actor.getDistanceTo(distRef, obj);
            const st0 = fromDouble(distPtr.get());
            const dist = toFloat32(st0);
            const sw = fcomSW(st0, fromDouble(bestDist));
            // CF = C0 clear; PF = C2 set: unordered
            if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
              bestDist = toFloat32(fromDouble(dist));
              best = obj;
            }
          }
        }
        obj = list.seek(5, 0);
      } while (obj);
      return best;
    }

    // Original: sub_428cf0 at 0x428cf0
    // ctor: thiscall (this, world, area, actor), ret 0xc (0x428d5f).
    /** Constructor (CCollectorCommand). */
    initCollectorCommand(world: CWorld, area: any, actor: CCharacter): any {
      // (CCharacter sub_424120, plain `ret` 0x424130: no stack slot; _abi.md §8: the 0 and esi pushes are
      // stack args 4 and 3 of sub_4284b0)
      const host = actor.getHostObject();
      this.initUnitOrderCommand(world, host, actor, 0);
      this.collectionRoundTime.clearValue();             // CPtr init
      setClass(this, CCollectorCommand);
      this.blockScanIndex = 0;
      this.collectionBlock = area;
      this.world = world;
      this.actor = actor;
      const nowPtr = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const copyPtr = new CPtr();     // [ebp-0x4] stack CPtr
      this.collectionRoundTime.setValueAndCopyTo(copyPtr, this.world.copyGameTimeTo(nowPtr).value);
      this.isCollectorStarted = 0;
      return this;
    }
}

