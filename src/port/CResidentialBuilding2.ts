// The residential building of the live map (extends CResidentialBuilding; initCityBlock creates it for each cell D
// and for one B or C cell in four): no shopping event, an info panel with only its sprite, no commands.
// Original: vtable 0x475a90, size 0x48.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { clearLargeHudButtons } from "./app.ts";
import { CMapObject, CResidentialBuilding, setClass } from "./classes.ts";
import { BUSINESS_TYPES } from "./gameData.ts";
import { HUD_PORTRAIT } from "./hudIds.ts";
import { STRUCTURE_KIND } from "./ids.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CTileSet, CWorld } from "./classes.ts";

export class CResidentialBuilding2 extends CResidentialBuilding {
    // Original: sub_402753 at 0x402753
    /** Constructor (CResidentialBuilding2). */
    initResidentialBuilding2(world: CWorld, packedPos: PackedPos, inhabitants: number): this {
        this.initResidentialBuilding(world, packedPos, inhabitants);
        setClass(this, CResidentialBuilding2);
        return this;
    }

    // Original: sub_402740 at 0x402740
    /**
     * Runs only CMapObject's onAddedToWorld.
     *
     * vtable slot +0x24. Calls CMapObject's version directly, so these buildings never schedule the shopping event.
     */
    onAddedToWorld() {
        CMapObject.prototype.onAddedToWorld.call(this);
    }

    // Original: sub_402782 at 0x402782
    /**
     * Returns the business type's base income, BUSINESS_TYPES[businessType].income.
     *
     * vtable slot +0x154; this is never read.
     */
    computeIncomeForType(businessType: number) {
        return BUSINESS_TYPES[businessType].income;
    }

    // Original: sub_402795 at 0x402795
    /**
     * Clears the large HUD buttons and draws the building's sprite (getSpriteId) at HUD_PORTRAIT.
     *
     * vtable slot +0x10; shiftHeld is never read.
     */
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
        clearLargeHudButtons();
        const spriteId = this.getSpriteId();
        surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_4027d6 at 0x4027d6
    /**
     * Does nothing.
     *
     * vtable slot +0xbc; reads neither this nor its argument.
     */
    issueHudCommand(commandId: number) {
        return;
    }

    // Original: sub_402776 at 0x402776
    /**
     * Does nothing and returns 1.
     *
     * vtable slot +0x2c; reads neither this nor its argument.
     */
    onTimerEvent(eventCode: number) {
        return 1;
    }

    // Original: sub_402d70 at 0x402d70
    /**
     * Returns STRUCTURE_KIND.RESIDENTIAL_2.
     *
     * vtable slot +0x158.
     */
    getStructureKind() {
        return STRUCTURE_KIND.RESIDENTIAL_2;
    }
}

