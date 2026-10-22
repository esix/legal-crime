// CCommandEx_480b1c — vtable 0x480b1c, base CCommandEx 0x480bac, size 0x5c (ControlsCommands.md §3.3).
// No own fields: +0x28 = actor, +0x2c = destination (CCommandEx fields). Slot +0x50 reports 0x1c.
// <imports>
import { CCommandEx, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x480b1c
export class CCommandEx_480b1c extends CCommandEx {
    // Original: sub_423ee0 at 0x423ee0
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x423f32 / 0x423f46).
    onTimerEvent(eventCode: any): any {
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
    finishCommand(): any {
      this.world.addToCategoryList(this, 0xf);
      return this.actor.setCurrentCommand(0);
    }

    // Original: sub_424270 at 0x424270
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x1c;
    }

    // Original: sub_424290 at 0x424290
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x4242c0).
    destroyCommand(flags: any): any {
      if (this) {
        setClass(this, CCommandEx_480b1c);
        setClass(this, CCommandEx);              // CCommandEx, inlined
        this.destructCommand();                     // CCommand dtor
        if (flags & 0x1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_423eb0 at 0x423eb0
    // ctor: thiscall (this, world, dest, actor), ret 0xc (0x423ed6).
    /** Constructor (CCommandEx_480b1c). */
    initCommandEx480b1c(world: any, dest: any, actor: any): any {
      this.initCommandEx(world);                 // CCommandEx ctor, ret 4
      setClass(this, CCommandEx_480b1c);
      this.actor = actor;
      this.destination = dest;
      return this;
    }
}
