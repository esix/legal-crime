// A residential building on the map: its inhabitants spend money once a week at the cheapest eligible business.
// Extends CStaticObject.
// Live map buildings are CResidentialBuilding2, which overrides drawInfoPanel, onAddedToWorld and onTimerEvent;
// those three (and spendAtCheapestBusiness) run only for CResidentialBuilding objects built by the deserialise
// factory.
// Original: vtable 0x475790, size 0x48.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, rd32, wr32 } from "../runtime/mem.ts";
import { clearLargeHudButtons } from "./app.ts";
import { CStaticObject, setClass } from "./classes.ts";
import { MAP_OBJECT_TAG_BUILDING } from "./gameData.ts";
import { addGameTime, getWeekLengthMinutes, roundDownToWeek, roundUpToNextWeek } from "./gameTime.ts";
import { BUILDING_PORTRAIT, HUD_PORTRAIT } from "./hudIds.ts";
import { DISTRICT_CLASS, KIND, LIST_OP, WORLD_LIST } from "./ids.ts";
import { randomBelow, randomCoinFlip } from "./random.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CTileSet, CWorld } from "./classes.ts";

/** Timer event codes of CResidentialBuilding (onTimerEvent does not read the code). */
const RESIDENTIAL_EVENT = {
    /** The weekly shopping. */
    SHOPPING: 1,
} as const;

// vtable 0x475790
export class CResidentialBuilding extends CStaticObject {
    inhabitants = 0;   // +0x44

    // Original: sub_4023d0 at 0x4023d0
    /** Constructor (CResidentialBuilding). */
    initResidentialBuilding(world: CWorld, packedPos: PackedPos, inhabitants: number): this {
        this.initStaticObject(world, packedPos);
        setClass(this, CResidentialBuilding);
        this.inhabitants = inhabitants >>> 0;
        return this;
    }

    // Original: sub_430200 at 0x430200
    /**
     * Default constructor (CResidentialBuilding).
     *
     * Used by the deserialise factory. Does not set inhabitants (loadFromBuffer loads it).
     */
    initResidentialBuildingDefault(): this {
        this.initStaticObjectDefault();
        setClass(this, CResidentialBuilding);
        return this;
    }

    // Original: sub_402430 at 0x402430
    /** Schedules the first shopping event: start of this week plus a random delay. */
    onAddedToWorld() {
        super.onAddedToWorld();
        const now = this.world.getGameTimeValue();
        const delayValue = this.rollShoppingDelay();
        const weekValue = roundDownToWeek(now);
        const eventTime = addGameTime(weekValue, delayValue);
        this.world.scheduleEvent(this, RESIDENTIAL_EVENT.SHOPPING, eventTime >>> 0);
    }

    // Original: sub_402490 at 0x402490
    /**
     * Shopping event: spends at the cheapest business, then reschedules for next week plus a random delay.
     *
     * The event code is never read.
     */
    onTimerEvent(eventCode: number) {
        const now = this.world.getGameTimeValue();
        this.spendAtCheapestBusiness();
        const delayValue = this.rollShoppingDelay();
        const weekValue = roundUpToNextWeek(now);
        const eventTime = addGameTime(weekValue, delayValue);
        this.world.scheduleEvent(this, RESIDENTIAL_EVENT.SHOPPING, eventTime >>> 0);
        return 1;
    }

    // Original: sub_4024f4 at 0x4024f4
    /**
     * Finds the cheapest eligible business in WORLD_LIST.BUILDINGS and transfers resident spending.
     *
     * Ties on price are broken by a random coin flip.
     */
    spendAtCheapestBusiness() {
        // Original bug: this routine calls vtable slots that do not mean what it expects. The only objects inserted
        // into WORLD_LIST.BUILDINGS are CHotelHQ and CBusinessBuilding:
        //  - CHotelHQ has no methods at the vtable slots used here (the original would jump into string bytes);
        //    in JS the call throws.
        //  - For CBusinessBuilding these vtable slots are setBusinessName, getFirstLinkedObject and getBusinessPrice:
        //    this routine apparently expects an older business class whose slots meant "accepts customers from
        //    the cell", "price" and "pay". The names below are what the shipped slots do.
        //    The original's calls also leave the stack unbalanced, so after a few qualifying
        //    items its registers and locals are corrupted. That corruption is not reproduced; the JS passes
        //    exactly the arguments the compiler pushed for each call.
        let bestPrice = 10000;
        let found = false;
        let bestBusiness: any = 0;                            // uninitialised in the original; only read when found; any as business below
        let price = 0;                            // uninitialised in the original
        const list = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
        // any: the calls below use vtable slots whose names do not match what they do here (see above)
        for (let business: any = list.seek(LIST_OP.FIRST, 0); business !== 0; business = list.seek(LIST_OP.NEXT, 0)) {
            if (this.canShopAt(business) && business.setBusinessName(this.cellPos)) {
                price = business.getFirstLinkedObject();
                if ((price | 0) < (bestPrice | 0) || ((price | 0) === (bestPrice | 0) && randomCoinFlip())) {
                    bestPrice = price;
                    bestBusiness = business;
                    found = true;
                }
            }
        }
        if (!found) {
            return;
        }
        const income = bestBusiness.collectIncome(bestPrice);
        const spending = this.getResidentSpending(income, bestPrice);
        bestBusiness.getBusinessPrice(spending);
    }

    // Original: sub_4025b8 at 0x4025b8
    /** Returns inhabitants * 50 (resident spending); arguments are ignored. */
    getResidentSpending(income: number, unused: number) {
        return Math.imul(this.inhabitants, 50);
    }

    // Original: sub_4025f0 at 0x4025f0
    /** Returns a sprite index chosen by the parent block's district class. */
    getSpriteId() {
        if (this.parentBlock === 0) {
            return BUILDING_PORTRAIT.DEFAULT;
        }
        const parent = this.parentBlock;
        const districtClass = parent.getDistrictClass();
        if (districtClass === DISTRICT_CLASS.SLUM) {
            return BUILDING_PORTRAIT.SLUM;
        }
        if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS) {
            return BUILDING_PORTRAIT.MIDDLE_CLASS;
        }
        if (districtClass === DISTRICT_CLASS.CENTER) {
            return BUILDING_PORTRAIT.CENTER;
        }
        return BUILDING_PORTRAIT.DEFAULT;
    }

    // Original: sub_402680 at 0x402680
    /**
     * Clears the six HUD buttons and draws the building's sprite.
     *
     * shiftHeld is never read.
     */
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
        clearLargeHudButtons();
        const spriteId = this.getSpriteId();
        surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_4026c1 at 0x4026c1
    getSaveTag() {
        return MAP_OBJECT_TAG_BUILDING;
    }

    // Original: sub_4026d0 at 0x4026d0
    /** Appends inhabitants (4 bytes) after the base class data; returns the new offset. */
    saveToBuffer(buffer: Uint8Array) {
        const offset = super.saveToBuffer(buffer);
        wr32(buffer, int16(offset), this.inhabitants);
        return (offset + 4) | 0;
    }

    // Original: sub_402707 at 0x402707
    /** Reads inhabitants (4 bytes) after the base class data; returns the new offset. */
    loadFromBuffer(buffer: Uint8Array) {
        const offset = super.loadFromBuffer(buffer);
        this.inhabitants = rd32(buffer, int16(offset)) >>> 0;
        return (offset + 4) | 0;
    }

    // Original: sub_402880 at 0x402880
    getTypeName() {
        return G.stringTable.getString(TEXT_GROUP.RESIDENTIAL_NAME, 0);   // "Building"
    }

    // Original: sub_402c40 at 0x402c40
    isSeeThrough(): 0 | 1 {
        return 0;
    }

    // Original: sub_4025d0 at 0x4025d0
    /** Returns 1 if residents may spend at the given business (always). */
    canShopAt(business: CStaticObject): 0 | 1 {
        return 1;
    }

    // Original: sub_4025e0 at 0x4025e0
    getKind() {
        return KIND.RESIDENTIAL;
    }

    // Original: sub_402673 at 0x402673
    getFootprintSize() {
        return 1;
    }

    // Original: sub_4023f6 at 0x4023f6
    /**
     * Returns a random delay below 0x2760 minutes (one week).
     *
     * (The original stores the delay in a CGameTimeValue it is given, after reading the game time, which it does not
     * use.)
     */
    rollShoppingDelay(): number {
        const weekLen = getWeekLengthMinutes();
        return int16(randomBelow(weekLen)) >>> 0;
    }

}

