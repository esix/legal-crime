// CObjectActionCommand — vtable 0x483af4, base CCommand 0x483830, size 0x28, factory id 0x18
// (ControlsCommands.md §3.12 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x18 int16[1] = target object id, +0x1c int32[1] = (int16) value sign-extended.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x483af4
export class CObjectActionCommand extends CCommand {
    // Original: sub_428793 at 0x428793
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x4287b5 / 0x4287e1). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any) {
      // int16 element, widened push; callee reads word
      const object = this.world.getObjectById(this.targetIds[0]);
      if (!object) {
        return 1;
      }
      const player = this.getIssuingPlayer();
      object.handleNotification(this.params[0], player);
      this.finishCommand();
      return 1;
    }

    // Original: sub_4287e4 at 0x4287e4
    // vtable slot +0x60; empty body (push ebp; mov ebp, esp; pop ebp; ret @0x4287e8). ecx (arg1) not read
    // (Q1: vtable-slot target takes ecx).
    onBeforeIssue() {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_429950 at 0x429950
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x18;
    }

    // Original: sub_429960 at 0x429960
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42998a).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CObjectActionCommand);
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_428752 at 0x428752
    // ctor: thiscall (this, world, target, value), ret 0xc (0x428790).
    /** Constructor (CObjectActionCommand). */
    initObjectActionCommand(world: any, target: any, notifyCode: any): any {
      this.initCommand(world);                 // CCommand ctor(world)
      setClass(this, CObjectActionCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);              // AllocBuffers n14=0, n18=1, n1c=1
      const id = target.getObjectId();      // GetId16, returns ax
      this.targetIds[0] = (id << 16) >> 16;
      this.params[0] = (notifyCode << 16) >> 16;
      return this;
    }

    // Original: sub_430340 at 0x430340
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430359).
    /** Default constructor (CObjectActionCommand). */
    initObjectActionCommandDefault(): any {
      this.initCommand(0);                    // CCommand ctor(world = 0)
      setClass(this, CObjectActionCommand);
      return this;
    }
}

