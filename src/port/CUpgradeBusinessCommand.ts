// Command that converts a business building to another business type (extends CCommand, factory id 0x15).
// Checks money and favours, pays, then finishes when the conversion time has elapsed. Business types index
// BUSINESS_TYPES.
// Original: vtable 0x483948, size 0x38.
// <imports>
import { G } from "../runtime/globals.ts";
import { postGameMessage } from "./app.ts";
import { CCommand, CGameTimeValue, FACTORY_EVENT, elapsedFraction, setClass } from "./classes.ts";
import { PERMIT_FAVOURS, findFavourLadderStep, getBusinessValueTier } from "./favours.ts";
import { BUSINESS_TYPES } from "./gameData.ts";
import { DISTRICT_CLASS, FACTORY_ID, FAVOUR, ILLEGAL_KIND, MESSAGE_KIND } from "./ids.ts";
import { scheduleFrom } from "./schedule.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CBusinessBuilding, CPlayer, CWorld } from "./classes.ts";
// </imports>

/** Timer event codes of CUpgradeBusinessCommand. */
const UPGRADE_EVENT = {
    /** The upgrade time is over: convert the building. */
    DONE: 0x3e8,
} as const;

export class CUpgradeBusinessCommand extends CCommand {
    targetBuilding: CBusinessBuilding | 0 = 0;   // +0x28 resolved from actorIds[0] at the start
    newBusinessType = 0;                         // +0x2c index into BUSINESS_TYPES
    startTime = new CGameTimeValue();            // +0x30 CGameTimeValue
    endTime = new CGameTimeValue();              // +0x34 CGameTimeValue
    // Original: sub_427000 at 0x427000
    /** Constructor (CUpgradeBusinessCommand). */
    initUpgradeBusinessCommand(world: CWorld, building: CBusinessBuilding, newType: number): this {
        this.initCommand(world);
        this.startTime.clearValue();
        this.endTime.clearValue();
        setClass(this, CUpgradeBusinessCommand);
        this.allocArgLists(1, 0, 1);              // 1 actor, no targets, 1 param
        const id = building.getObjectId();
        this.setActorId(0, id);
        this.setParam(0, newType);
        return this;
    }

    // Original: sub_4302e0 at 0x4302e0
    /**
     * Default constructor (CUpgradeBusinessCommand).
     *
     * Used by the command factory.
     */
    initUpgradeBusinessCommandDefault(): this {
        this.initCommand(0);
        this.startTime.clearValue();
        this.endTime.clearValue();
        setClass(this, CUpgradeBusinessCommand);
        return this;
    }

    // Original: sub_427050 at 0x427050
    /**
     * Execute.
     *
     * FACTORY_EVENT.EXECUTE checks the price, spends the favour needed for the new type's district and value tier, pays
     * and schedules UPGRADE_EVENT.DONE after the type's upgrade time; UPGRADE_EVENT.DONE converts the building (and can
     * spend favour PERMIT_CENTER_TIER2).
     */
    onTimerEvent(eventCode: number) {
        if (eventCode === FACTORY_EVENT.EXECUTE) {
            const player = this.getIssuingPlayer();
            this.targetBuilding = this.world.getObjectById(this.actorId(0)) as CBusinessBuilding | 0;
            if (player === 0) {
                return 1;
            }
            if (!player.isAlive()) {
                return 1;
            }
            if (!this.targetBuilding) {
                return 1;
            }
            if (this.targetBuilding.getCurrentCommand() !== 0) {
                return 1;
            }
            this.newBusinessType = this.param(0) | 0;
            this.startTime.setValue(this.world.getGameTimeValue());
            const now = this.world.getGameTimeValue();
            const endValue = (now + BUSINESS_TYPES[this.newBusinessType].upgradeTime) | 0;
            this.endTime.setValue(endValue >>> 0);
            const price = this.targetBuilding.getPriceOfType(this.newBusinessType);
            if (!player.canAfford(price)) {
                if (this.world.getLocalPlayer() === player) {
                    const message = G.stringTable.getString(TEXT_GROUP.COMMANDS, 1);   // "Not enough money ..."
                    postGameMessage(MESSAGE_KIND.WARNING, this.targetBuilding.getPosition(), message);
                }
                return 1;
            }
            // true: the favour requirement is met. Slum tier 0 needs no favour; the other types spend their permit
            // favour. If that fails (DISTRICT_CLASS.ANY has no permit at all), only ILLEGAL_KIND.SUPPORT goes on,
            // without a favour.
            let take = BUSINESS_TYPES[this.newBusinessType].districtClass === DISTRICT_CLASS.SLUM && getBusinessValueTier(this.newBusinessType) === 0;
            if (!take) {
                take = findFavourLadderStep(PERMIT_FAVOURS, () => BUSINESS_TYPES[this.newBusinessType].districtClass, this.newBusinessType,
                    (favour) => player.spendFavoursFor(favour)) !== null;
            }
            if (!take && BUSINESS_TYPES[this.newBusinessType].illegalKind !== ILLEGAL_KIND.SUPPORT) {
                if (this.world.getLocalPlayer() === player) {
                    const message = G.stringTable.getString(TEXT_GROUP.COMMANDS, 0);   // "Not enough IOU points ..."
                    postGameMessage(MESSAGE_KIND.WARNING, this.targetBuilding.getPosition(), message);
                }
                return 1;
            }
            // (The original asks for the price again.)
            player.spendMoney(this.targetBuilding.getPriceOfType(this.newBusinessType));
            this.targetBuilding.setCurrentCommand(this);
            scheduleFrom(this.world, this, UPGRADE_EVENT.DONE, this.world.getGameTimeValue(), BUSINESS_TYPES[this.newBusinessType].upgradeTime);
            return 1;
        }
        if (eventCode !== UPGRADE_EVENT.DONE) {
            return 1;
        }
        if (this.targetBuilding === 0) {
            return 1;
        }
        // Original bug: the rows with needsFavour are center value tier 2, so the start already spent
        // PERMIT_CENTER_TIER2 and this spends it again. If that fails, the event ends without converting, finishing or
        // clearing currentCommand: the building stays locked and earns nothing (onIncomeSlotEvent wants no current
        // command), and the money is gone.
        if (BUSINESS_TYPES[this.newBusinessType].needsFavour !== 0) {
            // no test in the original (0 if the player was eliminated)
            const player = this.getIssuingPlayer() as CPlayer;
            if (!player.spendFavoursFor(FAVOUR.PERMIT_CENTER_TIER2)) {
                return 1;
            }
        }
        this.targetBuilding.setBusinessType(this.newBusinessType);
        this.finishCommand();
        this.targetBuilding.setCurrentCommand(0);
        return 1;
    }

    // Original: sub_427450 at 0x427450
    /** The elapsed fraction of the upgrade time (elapsedFraction). */
    getProgress(): number {
        return elapsedFraction(this.world, this.startTime, this.endTime);
    }

    // Original: sub_4297f0 at 0x4297f0
    getFactoryId() {
        return FACTORY_ID.UPGRADE_BUSINESS;
    }
}

