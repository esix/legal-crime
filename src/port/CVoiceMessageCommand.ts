// CVoiceMessageCommand — vtable 0x485a64, base CCommand 0x483830, size 0x28, factory id 0x24
// (ControlsCommands.md §0 row 36 / §3.1.1). No own fields; parameter in the CCommand heap buffer
// +0x1c int32[1] = s2 (index 0..7 into the sound jump table of Execute).
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { playGameSound } from "./free_407e51.js";
// </imports>

// vtable 0x485a64
export class CVoiceMessageCommand extends CCommand {
    // Original: sub_430520 at 0x430520
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x24;
    }

    // Original: sub_430530 at 0x430530
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x43055a).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CVoiceMessageCommand);
        this.destructCommand();                      // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_447962
    // ghidra fcn.00447962.c (absent); disasm 0x447962
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x4479f5). s0 is never read.
    onTimerEvent(eventCode: any) {
      const soundIndex = this.params[0];
      if (!((soundIndex >>> 0) > 7)) {
        // jmp dword [4*ebx + 0x48db54]. Table (image 0x48db54, 8 dwords):
        switch (ro_u32(0x48db54 + 4 * soundIndex)) {
          case 0x44797e:
            playGameSound(0xb, 0);
            break;
          case 0x44798c:
            playGameSound(0xc, 0);
            break;
          case 0x44799a:
            playGameSound(0xd, 0);
            break;
          case 0x4479a8:
            playGameSound(0xe, 0);
            break;
          case 0x4479b6:
            playGameSound(0xf, 0);
            break;
          case 0x4479c4:
            playGameSound(0x10, 0);
            break;
          case 0x4479d2:
            playGameSound(0xa, 0);
            break;
          case 0x4479e0:
            playGameSound(0x16, 0);
            break;                            // falls through to 0x4479ec
          default:
            // not reachable: the image table at 0x48db54 holds only the eight targets above
            throw new Error('sub_447962: unexpected jump target in table 0x48db54');
        }
      }
      return 1;
    }

    // Original: sub_4303f0 at 0x4303f0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430409).
    /** Default constructor (CVoiceMessageCommand). */
    initVoiceMessageCommandDefault(): any {
      this.initCommand(0);                     // CCommand ctor(world = 0)
      setClass(this, CVoiceMessageCommand);
      return this;
    }

    // Original: sub_447930 at 0x447930
    // ctor: thiscall (this, world, value), ret 8 (0x44795f).
    /** Constructor (CVoiceMessageCommand). */
    initVoiceMessageCommand(world: any, soundIndex: any): any {
      this.initCommand(world);                  // CCommand ctor(world)
      setClass(this, CVoiceMessageCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 0, 1);               // n14=0, n18=0, n1c=1
      this.params[0] = soundIndex | 0;
      return this;
    }
}

