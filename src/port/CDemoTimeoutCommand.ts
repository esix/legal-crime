// CDemoTimeoutCommand — vtable 0x483f74, base CCommand 0x483830, size 0x28, factory id 0x2a
// (ControlsCommands.md §3.12 / §3.1.1). No own fields; parameter lives in the CCommand heap buffer:
// +0x18 int16[1] = target object id.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete, sprintf } from "./crt.js";
import { postGameMessage } from "./free_407e51.js";
// </imports>

// vtable 0x483f74
export class CDemoTimeoutCommand extends CCommand {
    // Original: sub_429658 at 0x429658
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x429775). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any) {
      // int16 element, widened push; callee reads word
      const loser = this.world.getObjectById(this.targetIds[0]);
      if (loser) {
        const msgPos = ro_u32(0x48382c);
        this.world.invokeNotifyCallback(loser, 0x1000);
        if (this.world.getLocalPlayer() === loser) {
          postGameMessage(2, msgPos, G.data_4a0cc0.getString(0x19, 5));
          postGameMessage(2, msgPos, G.data_4a0cc0.getString(0x19, 6));   // same with string 6
          postGameMessage(2, msgPos, G.data_4a0cc0.getString(0x19, 7));   // same with string 7
        } else {
          // no stack slot consumed: add esp at 0x429754 = 12 dwords
          const name1 = loser.getName();
          const fmt1 = G.data_4a0cc0.getString(0x19, 8);
          // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x104] here (X8, unbounded sprintf).
          const msgBuffer = new Int8Array(0x100);                     // stack char[0x100] at [ebp-0x104..ebp-0x5]
          sprintf(msgBuffer, fmt1, name1);
          postGameMessage(5, msgPos, msgBuffer);
          const name2 = loser.getName();
          const fmt2 = G.data_4a0cc0.getString(0x19, 9);
          // sprintf, same buffer
          // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x104] here (X8, unbounded sprintf).
          sprintf(msgBuffer, fmt2, name2);
          postGameMessage(5, msgPos, msgBuffer);
        }
        this.world.removePlayerAndCheckVictory(loser);
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_429c00 at 0x429c00
    // vtable slot +0x50 (type id). ecx not read (taken first per §7a Q1); no stack inputs. Returns al only.
    getFactoryId() {
      return 0x2a;
    }

    // Original: sub_429c10 at 0x429c10
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429c3a).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CDemoTimeoutCommand);
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_429620 at 0x429620
    // ctor: thiscall (this, world, targetObj), ret 8 (0x429655).
    /** Constructor (CDemoTimeoutCommand). */
    initDemoTimeoutCommand(world: any, targetObj: any): any {
      this.initCommand(world);                 // CCommand ctor(world)
      setClass(this, CDemoTimeoutCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 0);              // AllocBuffers n14=0, n18=1, n1c=0
      const targetId = targetObj.getObjectId();      // GetId16, returns ax
      this.targetIds[0] = (targetId << 16) >> 16;
      return this;
    }

    // Original: sub_4304b0 at 0x4304b0
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x4304c9).
    /** Default constructor (CDemoTimeoutCommand). */
    initDemoTimeoutCommandDefault(): any {
      this.initCommand(0);                    // CCommand ctor(world = 0)
      setClass(this, CDemoTimeoutCommand);
      return this;
    }
}

