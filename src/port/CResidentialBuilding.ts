// A residential building on the map: its inhabitants spend money once a week at the cheapest eligible business.
// Extends CStaticObject.
// Live map buildings are CResidentialBuilding2, which overrides drawInfoPanel, onAddedToWorld and onTimerEvent;
// those three (and spendAtCheapestBusiness) run only for CResidentialBuilding objects built by the deserialise
// factory.
// Original: vtable 0x475790, size 0x48.
// <imports>
import { G } from "../runtime/globals.js";
import { fieldPtr, int16, ult } from "../runtime/mem.js";
import { clearGameHudButton } from "./app.js";
import { CPtr, CStaticObject, randomBelow, randomCoinFlip, setClass } from "./classes.ts";
import { memmove, sprintf } from "./crt.js";
import { MAP_OBJECT_TAG_BUILDING } from "./gameData.js";
import { addGameTime, getWeekLengthMinutes } from "./gameTime.js";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x475790
export class CResidentialBuilding extends CStaticObject {
    // Original: sub_402430 at 0x402430
    // Schedules the first shopping event: start of this week plus a random delay.
    onAddedToWorld() {
      super.onAddedToWorld();
      const now = new CPtr();
      const weekTime = new CPtr();
      const delay = new CPtr();
      const nextTime = new CPtr();
      this.world.copyGameTimeTo(now);
      const delayValue = this.rollShoppingDelay(delay).field_0x0;
      const weekValue = now.roundDownToWeek(weekTime).field_0x0;
      const eventTime = addGameTime(weekValue, delayValue);
      const v = nextTime.setValue(eventTime).field_0x0;
      return this.world.scheduleEvent(this, 1, v);
    }

    // Original: sub_402490 at 0x402490
    // Shopping event: spends at the cheapest business, then reschedules for next week plus a random delay. The
    // event code is never read.
    onTimerEvent(eventCode: any) {
      const now = new CPtr();
      const weekTime = new CPtr();
      const delay = new CPtr();
      const nextTime = new CPtr();
      this.world.copyGameTimeTo(now);
      this.spendAtCheapestBusiness();
      const delayValue = this.rollShoppingDelay(delay).field_0x0;
      const weekValue = now.roundUpToNextWeek(weekTime).field_0x0;
      const eventTime = addGameTime(weekValue, delayValue);
      const v = nextTime.setValue(eventTime).field_0x0;
      this.world.scheduleEvent(this, 1, v);
      return 1;
    }

    // Original: sub_4024f4 at 0x4024f4
    // Ties on price are broken by a random coin flip.
    /** Finds the cheapest eligible business in world list 0 and transfers resident spending. */
    spendAtCheapestBusiness() {
      // UNVERIFIED: the only objects inserted into world list 0 are CHotelHQ and CBusinessBuilding.
      //  - CHotelHQ has no methods at the vtable slots used here (the original would jump into string bytes);
      //    in JS the call throws.
      //  - For CBusinessBuilding these vtable slots are setBusinessName, getFirstLinkedObject and getBusinessPrice:
      //    this routine apparently expects an older business class whose slots meant "accepts customers from
      //    the cell", "price" and "pay". The names below are what the shipped slots do.
      //    The original's calls also leave the stack unbalanced, so after a few qualifying
      //    items its registers and locals are corrupted. That corruption is not reproduced; the JS passes
      //    exactly the arguments the compiler pushed for each call.
      let bestPrice: any = 0x2710;
      let found = 0;
      let bestBusiness: any = 0;                            // uninitialised in the original; only read when found != 0
      let price = 0;                            // uninitialised in the original
      const list = this.world.getCategoryList(0);
      let business = list.seek(4, 0);
      if (business !== 0) {
        do {
          if (this.canShopAt(business) && business.setBusinessName(this.cellPos)) {
            price = business.getFirstLinkedObject();
            if ((price | 0) < (bestPrice | 0) || ((price | 0) === (bestPrice | 0) && randomCoinFlip())) {
              bestPrice = price;
              bestBusiness = business;
              found = 1;
            }
          }
          business = list.seek(5, 0);
        } while (business !== 0);
      }
      if (found === 0) {
        return business;                                 // last list result
      }
      const income = bestBusiness.collectIncome(bestPrice);
      const spending = this.getResidentSpending(income, bestPrice);
      return bestBusiness.getBusinessPrice(spending);
    }

    // Original: sub_4025b8 at 0x4025b8
    /** Returns inhabitants * 50 (resident spending); arguments are ignored. */
    getResidentSpending(income: any, unused: any) {
      return Math.imul(this.inhabitants, 0x32);
    }

    // Original: sub_4025f0 at 0x4025f0
    // Returns a sprite index chosen by the parent block's district class.
    getSpriteId() {
      if (this.parentBlock === 0) {
        return 0xc19;
      }
      const p = this.parentBlock;
      const districtClass = p.getDistrictClass();
      if (districtClass === 0) {
        return 0xc1e;
      }
      if (districtClass === 1) {
        return 0xc1d;
      }
      if (districtClass === 2) {
        return 0xc1b;
      }
      return 0xc19;
    }

    // Original: sub_402640 at 0x402640
    // Returns the shared 256-byte text buffer G.data_4a0bbc.
    getDescription() {
      const spending = this.getResidentSpending(0, 0);
      // 0x47576a = "Building\nInhabitants %u\nSpending %u"
      sprintf(G.data_4a0bbc, 0x47576a, this.inhabitants, spending);
      return G.data_4a0bbc;
    }

    // Original: sub_402680 at 0x402680
    // Clears the six HUD buttons and draws the building's sprite. shiftHeld is never read.
    drawInfoPanel(surface: any, shiftHeld: any) {
      let i = 0;
      do {
        clearGameHudButton(i);
        i = (i + 1) | 0;
      } while (ult(i, 6));
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_4026c1 at 0x4026c1
    getSaveTag() {
      // pointer to the "BUIL" tag
      return MAP_OBJECT_TAG_BUILDING;
    }

    // Original: sub_4026d0 at 0x4026d0
    // Appends inhabitants (4 bytes) after the base class data; returns the new offset.
    saveToBuffer(buffer: any) {
      const offset = super.saveToBuffer(buffer);
      // fieldPtr(this, 0x44) is inhabitants
      memmove(buffer.subarray(int16(offset)), fieldPtr(this, 0x44), 4);
      return (offset + 4) | 0;
    }

    // Original: sub_402707 at 0x402707
    // Reads inhabitants (4 bytes) after the base class data; returns the new offset.
    loadFromBuffer(buffer: any) {
      const offset = super.loadFromBuffer(buffer);
      // fieldPtr(this, 0x44) is inhabitants
      memmove(fieldPtr(this, 0x44), buffer.subarray(int16(offset)), 4);
      return (offset + 4) | 0;
    }

    // Original: sub_402880 at 0x402880
    getTypeName() {
      // string table
      return G.data_4a0cc0.getString(0x15, 0);
    }

    // Original: sub_402b80 at 0x402b80
    getStructureClass() {
      return 4;
    }

    // Original: sub_402c40 at 0x402c40
    isSeeThrough() {
      return 0;
    }

    // Original: sub_402c50 at 0x402c50
    /** Returns the number of inhabitants. */
    getInhabitants() {
      return this.inhabitants;
    }

    // Original: sub_4025d0 at 0x4025d0
    /** Whether residents may spend at the given business (always 1). */
    canShopAt(business: any) {
      return 1;
    }

    // Original: sub_4025e0 at 0x4025e0
    getKind() {
      return 1;
    }

    // Original: sub_402673 at 0x402673
    getFootprintSize() {
      return 1;
    }

    // Original: sub_4023f6 at 0x4023f6
    /** Stores a random delay below 0x2760 in outDelay and returns it. */
    rollShoppingDelay(outDelay: any) {
      const now = new CPtr();
      this.world.copyGameTimeTo(now);
      // 0x2760 minutes
      const weekLen = getWeekLengthMinutes();
      const delay = randomBelow(weekLen);
      return outDelay.setValue(int16(delay));
    }

    // Original: sub_4023d0 at 0x4023d0
    /** Constructor (CResidentialBuilding). */
    initResidentialBuilding(world: CWorld, packedPos: number, inhabitants: number): any {
      this.initStaticObject(world, packedPos);
      setClass(this, CResidentialBuilding);
      this.inhabitants = inhabitants >>> 0;
      return this;
    }

    // Original: sub_430200 at 0x430200
    // Used by the deserialise factory. Does not set inhabitants (loadFromBuffer loads it).
    /** Default constructor (CResidentialBuilding). */
    initResidentialBuildingDefault(): any {
      this.initStaticObjectDefault();
      setClass(this, CResidentialBuilding);
      return this;
    }

}

