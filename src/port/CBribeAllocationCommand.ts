// Command that sets a player's five bribe shares (base CCommand, factory id 0x1a). It has no fields of its
// own: the shares are stored in the command's params list as integers scaled by 1000 (truncated) and
// divided by 1000 again when executed.
// Original: vtable 0x483b80, size 0x28.
// <imports>
import { div, fromDouble, fromInt32, mul, toFloat32 } from "../runtime/x87.js";
import { CCommand, setClass } from "./classes.ts";
import { crtFtol } from "./crt.js";
// </imports>
import type { CWorld } from "./classes.ts";

// The bribe shares are carried in the command parameters in thousandths (float32 1000).
const PARAM_SCALE = 1000;

export class CBribeAllocationCommand extends CCommand {
    [key: string]: any;   // fields are not declared yet
    declare world: any;   // untyped here until then
    // Original: sub_428851 at 0x428851
    // Execute: applies the five shares to the issuing player. eventCode is never read.
    onTimerEvent(eventCode: number) {
      const player = this.getIssuingPlayer();
      if (!player) {
        return 1;
      }
      let i = 0;                            // 16-bit loop index
      do {
        const idx = (i << 16) >> 16;
        const st0 = div(fromInt32(this.param(idx)), fromDouble(PARAM_SCALE));
        const share = toFloat32(st0);            // passed as float32
        player.setBribeShare(i, share);
        i = (i + 1) & 0xffff;
      } while (i < 5);
      this.finishCommand();
      return 1;
    }

    // Original: sub_429990 at 0x429990
    // Factory type id.
    getFactoryId() {
      return 0x1a;
    }

    // Original: sub_4287f0 at 0x4287f0
    // values is a float[5].
    /** Constructor (CBribeAllocationCommand). */
    initBribeAllocationCommand(world: CWorld, values: Float32Array): any {
      this.initCommand(world);                 // CCommand ctor(world)
      setClass(this, CBribeAllocationCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 0, 5);              // no actors or targets, 5 params
      let i = 0;
      do {
        const idx = (i << 16) >> 16;
        const st0 = mul(fromDouble(values[idx]), fromDouble(PARAM_SCALE));
        const scaled = crtFtol(st0);          // truncates
        this.setParam(idx, scaled);
        i = (i + 1) & 0xffff;
      } while (i < 5);
      return this;
    }

    // Original: sub_430360 at 0x430360
    /** Default constructor (CBribeAllocationCommand). */
    initBribeAllocationCommandDefault(): any {
      this.initCommand(0);                    // CCommand ctor(world = 0)
      setClass(this, CBribeAllocationCommand);
      return this;
    }
}

