// CGiveMoneyCommand — vtable 0x483ee8, base CCommand 0x483830, size 0x28, factory id 0x29
// (ControlsCommands.md §3.12 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x18 int16[1] = target object id, +0x1c int32[1] = amount.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { playGameSound, postGameMessage } from "./app.js";
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete, sprintf } from "./crt.js";
import { formatNumberWithSpaces } from "./text.js";
// </imports>

// vtable 0x483ee8
export class CGiveMoneyCommand extends CCommand {
    // Original: sub_4294b0 at 0x4294b0
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x42951b / 0x4295bd). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: any) {
      const payer = this.getIssuingPlayer();                                    // GetPlayer (slot +0x78)
      // int16 element, widened push; callee reads word
      const payee = this.world.getObjectById(this.targetIds[0]);
      const amount = this.params[0] | 0;
      // if (!ebx || !edi || !ebx->vt[0x54]() || !edi->vt[0x54]() || !ebx->vt[0x70](amt)) return 1
      if (!payer) {
        return 1;
      }
      if (!payee) {
        return 1;
      }
      if (!payer.isAlive()) {
        return 1;
      }
      if (!payee.isAlive()) {
        return 1;
      }
      if (!payer.canAfford(amount)) {
        return 1;
      }
      payer.spendMoney(amount);
      payee.addIncome(amount);
      if (this.world.getLocalPlayer() === payer) {
        const msgPos = ro_u32(0x483824);
        const s_408ad0 = formatNumberWithSpaces(amount);
        // sub_408ad0 result stays on the stack as sprintf arg 4
        // CPlayer sub_432ba0: plain `ret`, consumes no stack slot
        const s_name = payee.getName();
        const fmt = G.data_4a0cc0.getString(0x19, 3);
        // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x208] here (X8, unbounded sprintf).
        const msgBuffer = new Int8Array(0x100);                                 // stack char[0x100] at [ebp-0x208..ebp-0x109]
        sprintf(msgBuffer, fmt, s_name, s_408ad0);
        postGameMessage(0, msgPos, msgBuffer);
        playGameSound(4, 0);
      } else {
        if (this.world.getLocalPlayer() === payee) {
          const msgPos2 = ro_u32(0x483828);
          const s_408ad0 = formatNumberWithSpaces(amount);
          // sub_408ad0 result stays on the stack as sprintf arg 4
          // CPlayer sub_432ba0: plain `ret`, consumes no stack slot
          const s_name = payer.getName();
          const fmt = G.data_4a0cc0.getString(0x19, 4);
          // UNVERIFIED: original can overflow the 0x100-byte stack buffer [ebp-0x104] here (X8, unbounded sprintf).
          const msgBuffer2 = new Int8Array(0x100);                               // stack char[0x100] at [ebp-0x104..ebp-0x5]
          sprintf(msgBuffer2, fmt, s_name, s_408ad0);
          postGameMessage(0, msgPos2, msgBuffer2);
          playGameSound(4, 0);
        }
      }
      this.finishCommand();
      return 1;
    }

    // Original: sub_429bc0 at 0x429bc0
    // vtable slot +0x50 (type id). No register/stack inputs; ecx (arg1) not read (Q1: vtable-slot target
    // takes ecx). Returns al only.
    getFactoryId() {
      return 0x29;
    }

    // Original: sub_429bd0 at 0x429bd0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429bfa).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CGiveMoneyCommand);
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_429470 at 0x429470
    // ctor: thiscall (this, world, targetObj, amount), ret 0xc (0x4294ad).
    /** Constructor (CGiveMoneyCommand). */
    initGiveMoneyCommand(world: any, targetObj: any, amount: any): any {
      this.initCommand(world);                 // CCommand ctor(world)
      setClass(this, CGiveMoneyCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);              // AllocBuffers n14=0, n18=1, n1c=1
      const targetId = targetObj.getObjectId();      // GetId16, returns ax
      this.targetIds[0] = (targetId << 16) >> 16;
      this.params[0] = amount | 0;
      return this;
    }

    // Original: sub_430490 at 0x430490
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x4304a9).
    /** Default constructor (CGiveMoneyCommand). */
    initGiveMoneyCommandDefault(): any {
      this.initCommand(0);                    // CCommand ctor(world = 0)
      setClass(this, CGiveMoneyCommand);
      return this;
    }
}

