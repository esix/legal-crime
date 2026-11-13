// Command that sets a player's five bribe shares (base CCommand, factory id 0x1a). It has no fields of its
// own: the shares are stored in the command's params list as integers scaled by 1000 (truncated) and
// divided by 1000 again when executed.
// Original: vtable 0x483b80, size 0x28.
// <imports>
import { div, fromDouble, fromInt32, mul, toFloat32 } from "../runtime/x87.ts";
import { CCommand, setClass } from "./classes.ts";
import { crtFtol } from "./crt.ts";
import { BRIBE_BODY_COUNT, FACTORY_ID } from "./ids.ts";
// </imports>
import type { CWorld } from "./classes.ts";

// The bribe shares are carried in the command parameters in thousandths (float32 1000).
const PARAM_SCALE = 1000;

export class CBribeAllocationCommand extends CCommand {
    // Original: sub_4287f0 at 0x4287f0
    /**
     * Constructor (CBribeAllocationCommand).
     *
     * values is a float[5].
     */
    initBribeAllocationCommand(world: CWorld, values: Float32Array): this {
        this.initCommand(world);
        setClass(this, CBribeAllocationCommand);
        this.allocArgLists(0, 0, 5);              // no actors or targets, 5 params
        for (let body = 0; body < BRIBE_BODY_COUNT; body++) {
            const product = mul(fromDouble(values[body]), fromDouble(PARAM_SCALE));
            const scaled = crtFtol(product);          // truncates
            this.setParam(body, scaled);
        }
        return this;
    }

    // Original: sub_430360 at 0x430360
    /** Default constructor (CBribeAllocationCommand). */
    initBribeAllocationCommandDefault(): this {
        this.initCommand(0);
        setClass(this, CBribeAllocationCommand);
        return this;
    }

    // Original: sub_428851 at 0x428851
    /**
     * Execute: applies the five shares to the issuing player.
     *
     * eventCode is never read.
     */
    onTimerEvent(eventCode: number) {
        const player = this.getIssuingPlayer();
        if (!player) {
            return 1;
        }
        for (let body = 0; body < BRIBE_BODY_COUNT; body++) {
            const q = div(fromInt32(this.param(body)), fromDouble(PARAM_SCALE));
            const share = toFloat32(q);            // passed as float32
            player.setBribeShare(body, share);
        }
        this.finishCommand();
        return 1;
    }

    // Original: sub_429990 at 0x429990
    getFactoryId() {
        return FACTORY_ID.BRIBE_ALLOCATION;
    }
}

