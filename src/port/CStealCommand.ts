// CStealCommand — vtable 0x4855a8, base CUnitOrderCommand 0x483a60, size 0x60, factory id 0x28
// (ControlsCommands.md §3.9). No own fields (size 0x60 = CUnitOrderCommand). Execute (+0x2c) is the inherited
// sub_428500; its own slot +0x88 (sub_42f6e0) reads only +0x28 (actor) and +0x2c (target).
// sub_42f6e0 notes:
// dereferenced (actor (+0x28) = actor, destination (+0x2c) = target below). Locals: [ebp-0x314] float (distance out-param),
// [ebp-0x110], [ebp-0x210], [ebp-0x310] char[0x100] sprintf buffers.
// Virtual slot targets used (stack slots per _abi.json):
//   actor (CCharacter 0x485320 / CCadillac 0x48563c): +0x54 sub_4387a2 (0), +0x78 sub_402950 (0),
//     +0x100 sub_4387f6 (2, ret 8, returns its out-param), +0x18 sub_42fa00 / sub_42fd30 (0),
//     +0x1cc sub_42fb60 (0), +0x1d0 sub_42fb80 (1), +0x1d4 sub_42fba0 (0).
//   target: +0 type id (CBusinessBuilding 0, CHotelHQ 9), +0x60 sub_402910 / sub_424230 (0), +0x78 sub_402950 (0),
//     +0x184 CBusinessBuilding sub_422224 (0), +0x1a8 CBusinessBuilding sub_423861 (0).
//   player (CPlayer / CLocalPlayer / CAIPlayer): +0x60 sub_432b80 (0), +0x68 sub_430790 (1), +0x6c sub_430860 (1),
//     +0x74 sub_432ba0 (0). (CNetPlayerSlot 0x48df50 has different slot shapes — network deferred.)
// The `stack depth disagrees at 0x42f849` note in _abi.json: every path restores esp with `mov esp, ebp` (0x42f853).
// <imports>
import { G } from "../runtime/globals.js";
import { localRef } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32 } from "../runtime/x87.js";
import { playGameSound, postGameMessage } from "./app.js";
import { CMovementCommand, CUnitOrderCommand, setClass } from "./classes.ts";
import { crtOperatorDelete, sprintf } from "./crt.js";
import { formatNumberWithSpaces } from "./text.js";
// </imports>
import type { CCharacter, CRoad_S, CWorld } from "./classes.ts";

// vtable 0x4855a8
export class CStealCommand extends CUnitOrderCommand {
    // Original: sub_42f6e0 at 0x42f6e0
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x42f856), no stack slots.
    finishCommand() {
      end: {
        if (!this.actor.isAlive()) {
          break end;
        }
        const dest = this.destination;
        if (!dest) {
          break end;
        }
        // [ebp-0x314]: uninitialised float local, written by the callee (sub_4387f6: `fstp dword [eax]` with
        const distRef = localRef(0);
        const distPtr = this.actor.getDistanceTo(distRef, dest);
        const st1 = fromDouble(distPtr.get());  // float32 value, exact; §12a
        const st0 = fromInt32(1);
        // compare ST0 = 1.0 with ST1 = distance, pop both
        const sw = fcomSW(st0, st1);
        // CF = C0, set when 1.0 < distance or unordered.
        if ((sw & 0x100) !== 0) {
          break end;
        }
        l857: {
          if (this.destination.getOwner()) {
            const destOwner = this.destination.getOwner();   // target->vt[0x78]()
            const actorOwner = this.actor.getOwner();
            if (destOwner !== actorOwner) {
              break l857;
            }
          }
          const destOwner2 = this.destination.getOwner();     // target->vt[0x78]()
          const actorOwner2 = this.actor.getOwner();
          if (destOwner2 !== actorOwner2) {
            break end;
          }
          if (this.destination.getKind() !== 9) {
            if (this.destination.getKind()) {
              break end;
            }
            if (this.destination.getBusinessCategory() !== 3) {
              break end;
            }
          }
          const carried = this.actor.getCarriedMoney();
          // left on the stack by actor->vt[0x78] (plain `ret`) and consumed as the
          // stack argument of player->vt[0x68] (sub_430790, ret 4) @0x42f7d8 (stack sharing, §7a).
          const owner = this.actor.getOwner();
          owner.addIncome(carried);
          this.actor.clearCarriedMoney();
          const owner2 = this.actor.getOwner();     // actor->vt[0x78]()
          const localPlayer = this.world.getLocalPlayer();
          if (owner2 !== localPlayer) {
            break end;
          }
          if (carried <= 0) {
            break end;
          }
          // actor->vt[0x18] (plain `ret`) does not consume it; it stays on the stack as
          // sprintf's 4th argument (stack sharing, §7a). Format = string group 0x1d entry 0x16 ("%s ... $%ld").
          const typeName = this.actor.getTypeName();
          const fmtStr = G.data_4a0cc0.getString(0x1d, 0x16);
          const msgBuffer = new Int8Array(0x100);   // stack char [ebp-0x110..ebp-0x11]; written by sprintf below
          // sprintf, caller cleanup
          sprintf(msgBuffer, fmtStr, typeName, carried);
          const pos = this.destination.getPosition();
          // reads its 3 own slots
          postGameMessage(0, pos, msgBuffer);
          // esi, name, fmt, buf, buf, position, 0
          break end;
        }
        let amount = 0;
        if (!this.destination.getKind()) {
          // CBusinessBuilding sub_422224
          amount = this.destination.collectIncome();
        } else if (this.destination.getKind() === 9) {
          let victim = this.destination.getOwner();
          amount = victim.getCash();
          const zero = 0;
          if (amount > zero) {
            // left on the stack by target->vt[0x78] (plain `ret`) and consumed by
            // player->vt[0x6c] (sub_430860, ret 4) @0x42f8ab (stack sharing, §7a).
            victim = this.destination.getOwner();
            victim.spendMoney(amount);
          } else {
            amount = zero;
          }
        }
        if (!amount) {
          break end;
        }
        this.actor.addCarriedMoney(amount);
        const owner3 = this.actor.getOwner();       // actor->vt[0x78]()
        const localPlayer2 = this.world.getLocalPlayer();
        if (owner3 !== localPlayer2) {
          const destOwner3 = this.destination.getOwner();    // target->vt[0x78]()
          const localPlayer3 = this.world.getLocalPlayer();
          if (destOwner3 !== localPlayer3) {
            break end;
          }
          const amountStr = formatNumberWithSpaces(amount);
          // sprintf's 4th argument
          const owner4 = this.actor.getOwner();
          const ownerName = owner4.getName();
          const fmtStr2 = G.data_4a0cc0.getString(0x1d, 0x15);
          const msgBuffer2 = new Int8Array(0x100);   // stack char [ebp-0x210..ebp-0x111]; written by sprintf below
          // sprintf, caller cleanup
          sprintf(msgBuffer2, fmtStr2, ownerName, amountStr);
          playGameSound(0x35, 0);
          const pos2 = this.destination.getPosition();
          // reads its 3 own slots
          postGameMessage(1, pos2, msgBuffer2);
          // money string, name, fmt, buf, 0x35, 0, buf, position, 1
          break end;
        }
        const amountStr2 = formatNumberWithSpaces(amount);
        // sprintf's 4th argument
        const destOwner4 = this.destination.getOwner();
        const ownerName2 = destOwner4.getName();
        const fmtStr3 = G.data_4a0cc0.getString(0x1d, 0x14);
        const msgBuffer3 = new Int8Array(0x100);     // stack char [ebp-0x310..ebp-0x211]; written by sprintf below
        // sprintf, caller cleanup
        sprintf(msgBuffer3, fmtStr3, ownerName2, amountStr2);
        playGameSound(0x35, 0);
        const pos3 = this.destination.getPosition();
        // reads its 3 own slots
        postGameMessage(0, pos3, msgBuffer3);
      }
      return super.finishCommand();
    }

    // Original: sub_42fce0 at 0x42fce0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x28;
    }

    // Original: sub_42fcf0 at 0x42fcf0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42fd26).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CStealCommand);
        setClass(this, CUnitOrderCommand);
        setClass(this, CMovementCommand);               // CMovementCommand, inlined
        this.destructCommand();                      // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_42fc60 at 0x42fc60
    // ctor: thiscall (this, world, target, actor, s3), ret 0x10 (0x42fc82). The 4th stack slot (s3, [ebp+0x14])
    // is popped but never read (_abi.json: 4 slots; ghidra/PseudoC show 3).
    /** Constructor (CStealCommand). */
    initStealCommand(world: CWorld, target: CRoad_S, actor: CCharacter, arg5: number): any {
      // call sub_4284b0 (CUnitOrderCommand ctor, ret 0x10) -> mode 0
      this.initUnitOrderCommand(world, target, actor, 0);
      setClass(this, CStealCommand);
      return this;
    }

    // Original: sub_430470 at 0x430470
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430487).
    /** Default constructor (CStealCommand). */
    initStealCommandDefault(): any {
      this.initUnitOrderCommandDefault();                        // CUnitOrderCommand default ctor
      setClass(this, CStealCommand);
      return this;
    }
}

