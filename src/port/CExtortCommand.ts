// CExtortCommand — vtable 0x483d24, base CUnitOrderCommand 0x483a60, size 0x64, factory id 0x22
// (ControlsCommands.md §3.5). Own field: +0x60 int16 counter (sign undetermined; only equality /
// increment / pass-through). Parameters live in the CCommand heap buffers (§3.1.1, "as Id23", mode 2).
// <imports>
import { localRef } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32 } from "../runtime/x87.js";
import { CMovementCommand, CUnitOrderCommand, CPtr, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>
import type { CBusinessBuilding, CCharacter, CWorld } from "./classes.ts";

// vtable 0x483d24
export class CExtortCommand extends CUnitOrderCommand {
    // Original: sub_428c11 at 0x428c11
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x428cd4), no stack slots.
    // [ebp-4] = &this->actor (+0x28) (0x428c1a/0x428c21); the actor pointer is re-read through it at every use.
    finishCommand() {
      if (!this.actor.isAlive()) {
        return super.finishCommand();
      }
      const target = this.destination;
      if (!target) {
        return super.finishCommand();
      }
      // [ebp-0x10]: uninitialised float local, written by the callee (CCharacter slot +0x100 = sub_4387f6:
      // `fstp dword [eax]` with eax = [ebp+8] @0x438865..0x438868, returns that pointer).
      const distBuf = localRef(0);
      const distPtr = this.actor.getDistanceTo(distBuf, target);
      const st1 = fromDouble(distPtr.get());    // float32 value, exact; §12a
      const st0 = fromInt32(1);
      // compare ST0 = 1.0 with ST1 = value, pop both
      const sw = fcomSW(st0, st1);
      // CF = C0, set when 1.0 < value or unordered.
      if ((sw & 0x100) !== 0) {
        return super.finishCommand();
      }
      // The +0x60 push is an argument-widening read: CBusinessBuilding sub_422fb4 reads `word [ebp+0xc]`
      // (0x422fc5). CCharacter sub_42a8e1 is `ret 4` (0x42a9c8) and CCop sub_423e80 is plain `ret` (0x423e89):
      // for those the unconsumed slot(s) stay on the stack until `mov esp, ebp` (0x428cd1) and are never read.
      if (this.destination.attemptCapture(this.actor, this.attemptCount)) {
        return super.finishCommand();
      }
      this.attemptCount = ((this.attemptCount + 1) << 16) >> 16;
      this.actor.attack(this.destination);
      const alive = this.actor.isAlive();
      if (!alive) {
        return alive;
      }
      const nowPtr = new CPtr();     // [ebp-0xc] stack CPtr (decision X2 / X3)
      const wakePtr = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const now = this.world.copyGameTimeTo(nowPtr).getValue();
      // no inputs, returns 0x3c
      const wakeTime = (now + getBaseTimeInterval()) | 0;
      const wake = wakePtr.setValue(wakeTime).value;
      return this.world.scheduleEvent(this, 0x3ea, wake);
    }

    // Original: sub_428cd5 at 0x428cd5
    // fastcall (ecx = this), plain `ret` (0x428ced), no stack slots.
    cancelCommand() {
      this.world.unregisterObject(this);
      return super.finishCommand();
    }

    // Original: sub_429a50 at 0x429a50
    // vtable slot +0x50 (type id). No stack inputs; ecx is not read but is the first param (vtable-slot
    // target, _conventions.md §7a Q1). Returns al only.
    getFactoryId() {
      return 0x22;
    }

    // Original: sub_429a60 at 0x429a60
    // deleting dtor; thiscall (this, flags), ret 4 (0x429a96).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CExtortCommand);
        setClass(this, CUnitOrderCommand);
        setClass(this, CMovementCommand);              // CMovementCommand, inlined
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_429aa0 at 0x429aa0
    // vtable slot +0x94; fastcall (ecx = this), plain `ret` (0x429ab1). Returns ax only (word [this+0x60]);
    // the upper 16 bits of eax are the upper half of `this` (0x429aa7: eax = this) — a caller that uses
    // them would need an UNVERIFIED note there.
    /** Returns the failed-attempt counter (+0x60). */
    getAttemptCount() {
      return this.attemptCount;
    }

    // Original: sub_429ac0 at 0x429ac0
    // vtable slot +0x98; thiscall (this, value), ret 4 (0x429ad5).
    /** Sets the failed-attempt counter (+0x60). */
    setAttemptCount(count: any) {
      this.attemptCount = (count << 16) >> 16;
      // ax-only: ax = word s0; the upper 16 bits of eax are the caller's stale eax.
      return this.attemptCount;
    }

    // Original: sub_428bc8 at 0x428bc8
    // ctor: thiscall (this, world, target, actor), ret 0xc (0x428bf0).
    /** Constructor (CExtortCommand). */
    initExtortCommand(world: CWorld, target: CBusinessBuilding, actor: CCharacter): any {
      //                     call sub_4284b0 (CUnitOrderCommand ctor, ret 0x10) -> (world, target, actor, mode 2)
      this.initUnitOrderCommand(world, target, actor, 2);
      setClass(this, CExtortCommand);
      this.attemptCount = 0;
      return this;
    }

    // Original: sub_428bf3 at 0x428bf3
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x428c10).
    /** Default constructor (CExtortCommand). */
    initExtortCommandDefault(): any {
      this.initUnitOrderCommandDefault();                       // CUnitOrderCommand default ctor
      setClass(this, CExtortCommand);
      this.attemptCount = 0;
      return this;
    }


}
