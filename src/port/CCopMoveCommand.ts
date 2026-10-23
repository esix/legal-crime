// CCopMoveCommand — vtable 0x480b1c, base CMovementCommand 0x480bac, size 0x5c (ControlsCommands.md §3.3).
// No own fields: +0x28 = actor, +0x2c = destination (CMovementCommand fields). Slot +0x50 reports 0x1c.
// <imports>
import { CMovementCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x480b1c
export class CCopMoveCommand extends CMovementCommand {
    // Original: sub_423ee0 at 0x423ee0
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x423f32 / 0x423f46).
    onTimerEvent(eventCode: any) {
      if (((eventCode << 16) >> 16) === 1) {
        // get assigned command, no stack args
        if (this.actor.getCurrentCommand()) {
          const cmd = this.actor.getCurrentCommand();
          // no argument pushed; the object is a command
          // (Mobiles.md +0xa8 / CCop +0x3c), whose slot +0x7c (sub_428470 / sub_426f24 / ...) is plain `ret`.
          cmd.cancelCommand();
        }
        // assign this command
        this.actor.setCurrentCommand(this);
      }
      if (this.destination.isAlive()) {
        return super.onTimerEvent(eventCode);
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_423f50 at 0x423f50
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x423f70).
    finishCommand() {
      this.world.addToCategoryList(this, 0xf);
      return this.actor.setCurrentCommand(0);
    }

    // Original: sub_424270 at 0x424270
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x1c;
    }

    // Original: sub_424290 at 0x424290
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x4242c0).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CCopMoveCommand);
        setClass(this, CMovementCommand);              // CMovementCommand, inlined
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_423eb0 at 0x423eb0
    // ctor: thiscall (this, world, dest, actor), ret 0xc (0x423ed6).
    /** Constructor (CCopMoveCommand). */
    initCopMoveCommand(world: any, dest: any, actor: any): any {
      this.initMovementCommand(world);                 // CMovementCommand ctor, ret 4
      setClass(this, CCopMoveCommand);
      this.actor = actor;
      this.destination = dest;
      return this;
    }
}
