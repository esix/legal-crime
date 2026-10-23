// CBribeAllocationCommand — vtable 0x483b80, base CCommand 0x483830, size 0x28, factory id 0x1a
// (ControlsCommands.md §3.12 / §3.1.1). No own fields; parameters live in the CCommand heap buffers:
// +0x1c int32[5] = __ftol(float[i] * 1000.0f), read back as fild / 1000.0f.
// <imports>
import { ro_f32 } from "../runtime/image.js";
import { div, fromDouble, fromInt32, mul, toFloat32 } from "../runtime/x87.js";
import { CCommand, setClass } from "./classes.ts";
import { crtFtol, crtOperatorDelete } from "./crt.js";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x483b80
export class CBribeAllocationCommand extends CCommand {
    // Original: sub_428851 at 0x428851
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x428874 / 0x4288bd). s0 is never read.
    // PseudoC renders it as fastcall with no stack argument; the asm `ret 0x4` gives one stack slot.
    onTimerEvent(eventCode: number) {
      const player = this.getIssuingPlayer();
      if (!player) {
        return 1;
      }
      let i = 0;                            // upper 16 bits stay 0; bx = loop index
      // re-read through [edi] each iteration
      do {
        const idx = (i << 16) >> 16;
        const st0 = div(fromInt32(this.params[idx]), fromDouble(ro_f32(0x48381c)));
        const share = toFloat32(st0);            // float32 stack slot
        // dword, = bx zero-extended; player, index, value
        player.setBribeShare(i, share);
        i = (i + 1) & 0xffff;
      } while (i < 5);
      this.finishCommand();
      return 1;
    }

    // Original: sub_429990 at 0x429990
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x1a;
    }

    // Original: sub_4299a0 at 0x4299a0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x4299ca).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CBribeAllocationCommand);
        this.destructCommand();                     // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_4287f0 at 0x4287f0
    // ctor: thiscall (this, world, float *values), ret 8 (0x42884e). [ebp-4] = this.
    // arg3 = float[5] (callers: &CWorld.field_0x4d6 via sub_438540 @0x4384bc, local float[5] [ebp-0x14] @0x46242b).
    /** Constructor (CBribeAllocationCommand). */
    initBribeAllocationCommand(world: CWorld, values: Float32Array): any {
      this.initCommand(world);                 // CCommand ctor(world)
      setClass(this, CBribeAllocationCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 0, 5);              // AllocBuffers n14=0, n18=0, n1c=5
      let i = 0;
      // re-read through [esi] each iteration
      do {
        const idx = (i << 16) >> 16;        // index; shl 2 @0x428827 = float stride
        // float32 value, exact; §12a
        const st0 = mul(fromDouble(values[idx]), fromDouble(ro_f32(0x48381c)));
        const scaled = crtFtol(st0);          // __ftol, chop; preserves ecx
        this.params[idx] = scaled | 0;
        i = (i + 1) & 0xffff;
      } while (i < 5);
      return this;
    }

    // Original: sub_430360 at 0x430360
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430379).
    /** Default constructor (CBribeAllocationCommand). */
    initBribeAllocationCommandDefault(): any {
      this.initCommand(0);                    // CCommand ctor(world = 0)
      setClass(this, CBribeAllocationCommand);
      return this;
    }
}

