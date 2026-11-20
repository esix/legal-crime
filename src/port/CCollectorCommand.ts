// The order driving a money collector: it walks the owned income businesses of one city block
// (collectionBlock), collects their income, and carries the money to the nearest HQ or collection centre.
// Extends CUnitOrderCommand. Not created by the command factory; getFactoryId reports 0x17 like its base.
// Original: vtable 0x483dc0, size 0x70.
// <imports>
import { NULL, highInt16, int16 } from "../runtime/mem.ts";
import {
    CGameTimeValue, CUnitOrderCommand, MOVEMENT_EVENT, ORDER_ACTION, isWithinOneCell, setClass
} from "./classes.ts";
import { BUSINESS_TYPES } from "./gameData.ts";
import { addGameTime, getMinutesPerHour, getMinutesPerWeek } from "./gameTime.ts";
import { BUSINESS_CATEGORY, FACTORY_ID, FAR_DISTANCE, KIND, LIST_OP, WORLD_LIST } from "./ids.ts";
import { isUnsignedGreater } from "./math.ts";
import { scheduleFrom } from "./schedule.ts";
import { packPos } from "./world/pos.ts";
// </imports>
import type { CBlockBase, CBusinessBuilding, CCharacter, CHotelHQ, CPlayer, CWorld } from "./classes.ts";

// vtable 0x483dc0
export class CCollectorCommand extends CUnitOrderCommand {
    // Set by the constructor. FACTORY_EVENT.EXECUTE (CUnitOrderCommand.onTimerEvent) looks the unit up again by its id
    // and returns at once if it is gone, before anything reads it, so every read sees the collector.
    declare actor: CCharacter;
    collectionBlock: CBlockBase = NULL;   // +0x60 set by the constructor, never cleared
    blockScanIndex = 0;                   // +0x64 int16, next cell of the block to look at
    collectionRoundTime = new CGameTimeValue(); // +0x68 CGameTimeValue
    isCollectorStarted = 0;               // +0x6c int16
    // Original: sub_428cf0 at 0x428cf0
    /** Constructor (CCollectorCommand). */
    initCollectorCommand(world: CWorld, area: CBlockBase, actor: CCharacter): this {
        // The order's initial target is the map object hosting the actor.
        const host = actor.getHostObject();
        this.initUnitOrderCommand(world, host, actor, ORDER_ACTION.MOVE);
        this.collectionRoundTime.clearValue();
        setClass(this, CCollectorCommand);
        this.blockScanIndex = 0;
        this.collectionBlock = area;
        this.world = world;
        this.actor = actor;
        this.collectionRoundTime.setValue(this.world.getGameTimeValue());
        this.isCollectorStarted = 0;
        return this;
    }

    // Original: sub_428d62 at 0x428d62
    /**
     * The arrival hook (see CMovementCommand); the inherited cancelCommand runs it too.
     *
     * At an owned income business the collector takes its income and moves on to the next one of the block, or to the
     * nearest cash depot when there is none; at a depot (an HQ or a collection centre) it hands the money over and
     * starts the next round; otherwise it heads for the next business of the block. A dead collector is reported lost;
     * one with no business left to visit retires.
     */
    finishCommand() {
        this.resetPositionHistory();
        if (!this.actor.isAlive()) {
            this.reportCollectorLost();
            return;
        }
        if (this.destination === 0) {
            this.scheduleNextBusinessOrRetire();
            return;
        }
        if (!isWithinOneCell(this.actor, this.destination)) {
            this.scheduleNextBusinessOrRetire();
            return;
        }
        if (this.destination.getKind() === KIND.HQ) {
            this.depositAndStartNextRound();
            return;
        }
        if (this.destination.getKind() === KIND.BUSINESS &&
            (this.destination as CBusinessBuilding).getBusinessCategory() === BUSINESS_CATEGORY.COLLECTION_CENTER) {
            this.depositAndStartNextRound();
            return;
        }
        if (this.destination.getKind() !== KIND.BUSINESS) {
            this.scheduleNextBusinessOrRetire();
            return;
        }
        const targetOwner = this.destination.getOwner();
        const actorOwner = this.actor.getOwner();
        if (targetOwner !== actorOwner) {
            this.scheduleNextBusinessOrRetire();
            return;
        }
        const income = (this.destination as CBusinessBuilding).collectIncome();
        this.actor.addCarriedMoney(income);
        if (this.isCollectorStarted === 0) {
            this.isCollectorStarted = 1;
            this.collectionBlock.onCollectorStarted(this.actor);
        }
        this.destination = this.findNextIncomeBusinessInBlock();
        if (this.destination === 0) {
            this.destination = this.findNearestCashDepot();
        }
        // Detach the actor from the map object hosting it.
        const actor = this.actor;
        actor.getHostObject().removeOccupant(actor);
        this.scheduleNextStep();
    }

    /**
     * Heads for the next income business of the block, rescanning it from the start once; retires if none is left.
     *
     * Split from: CCollectorCommand.finishCommand (sub_428d62), the blocks at 0x428ec2 and 0x428f20, which do the same.
     */
    private scheduleNextBusinessOrRetire() {
        this.destination = this.findNextIncomeBusinessInBlock();
        if (this.destination === 0) {
            this.blockScanIndex = 0;
            this.destination = this.findNextIncomeBusinessInBlock();
            if (this.destination === 0) {
                this.retire();
                return;
            }
        }
        this.scheduleNextStep();
    }

    /**
     * Schedules the next movement step one game hour (getMinutesPerHour()) from now.
     *
     * Split from: CCollectorCommand.finishCommand (sub_428d62), the block at 0x428f90 and its inline copies.
     */
    private scheduleNextStep() {
        const now = this.world.getGameTimeValue();
        const interval = getMinutesPerHour();
        scheduleFrom(this.world, this, MOVEMENT_EVENT.STEP, now, interval);
    }

    /**
     * Retires the collector: frees its record in the block, finishes the order and removes the unit.
     *
     * Split from: CCollectorCommand.finishCommand (sub_428d62), the block at 0x428f42.
     */
    private retire() {
        const owner = this.actor.getOwner();
        this.collectionBlock.removeCollectorEntry(owner);
        super.finishCommand();
        this.actor.markForRemoval();
        this.world.addToCategoryList(this.actor, WORLD_LIST.DELETE_QUEUE);
        this.world.unregisterObject(this.actor);
    }

    /**
     * Tells the block that the collector died, then finishes the order.
     *
     * Split from: CCollectorCommand.finishCommand (sub_428d62), the block at 0x428fcc.
     */
    private reportCollectorLost() {
        this.collectionBlock.onCollectorLost(this.actor);
        super.finishCommand();
    }

    /**
     * At a cash depot: hands the carried money to the owner, heals the collector fully and starts the next round
     * at the first income business of the block (or retires if there is none).
     *
     * Split from: CCollectorCommand.finishCommand (sub_428d62), the block at 0x428fe6.
     */
    private depositAndStartNextRound() {
        const money = this.actor.getCarriedMoney();
        const player = this.actor.getOwner() as CPlayer;
        player.addIncome(money);
        this.actor.clearCarriedMoney();
        const maxHp = this.actor.getMaxHitPoints();
        this.actor.setCurrentHp(maxHp);
        this.blockScanIndex = 0;
        this.destination = this.findNextIncomeBusinessInBlock();
        if (this.destination === 0) {
            this.retire();
            return;
        }
        let nextRound = 0;
        // Detach the actor from the map object hosting it.
        const actor = this.actor;
        actor.getHostObject().removeOccupant(actor);
        const now = this.world.getGameTimeValue();
        const quarterWeek = getMinutesPerWeek() >>> 2;
        // The next round starts a quarter week after the current one, or one game hour (getMinutesPerHour())
        // from now if that moment has already passed.
        const roundEnd = addGameTime(this.collectionRoundTime.value, quarterWeek >>> 0);
        if (!isUnsignedGreater((roundEnd >>> 0), now)) {
            const interval = getMinutesPerHour();
            nextRound = addGameTime(this.world.getGameTimeValue(), interval) >>> 0;
        } else {
            const quarterWeekAgain = getMinutesPerWeek() >>> 2;
            nextRound = addGameTime(this.collectionRoundTime.value, quarterWeekAgain >>> 0) >>> 0;
        }
        this.collectionRoundTime.setValue(nextRound);
        this.world.scheduleEvent(this, MOVEMENT_EVENT.STEP, nextRound);
    }

    // Original: sub_429b00 at 0x429b00
    getFactoryId() {
        return FACTORY_ID.UNIT_ORDER;               // its base CUnitOrderCommand's id
    }

    // Original: sub_429146 at 0x429146
    /**
     * Scans block cells from the scan index for the next owned business with income; returns it or 0.
     *
     * The scan starts at blockScanIndex; a match is a KIND.BUSINESS owned by the actor's owner whose business type has
     * a non-zero BUSINESS_TYPES income.
     */
    findNextIncomeBusinessInBlock(): CBusinessBuilding | 0 {
        // rectX packs x0 (low 16 bits) and x1 (high 16 bits); rectY likewise packs y0 and y1.
        const [rectX, rectY] = this.collectionBlock.getBlockRect();
        const x0 = int16(rectX);
        const y0 = int16(rectY);
        const width = int16(highInt16(rectX) - x0 + 1);
        const height = int16(highInt16(rectY) - y0 + 1);
        const cellCount = width * height;
        for (;;) {
            if (this.blockScanIndex >= cellCount) {
                return 0;
            }
            const index = this.blockScanIndex;
            const cellX = (index % width) + x0;
            const cellY = ((index / width) | 0) + y0;
            const cellPos = packPos(cellX, cellY);        // x in the low 16 bits, y in the high 16 bits
            const obj = this.world.getStaticObjectAt(cellPos);
            this.blockScanIndex = int16(this.blockScanIndex + 1);
            if (obj.getKind() !== KIND.BUSINESS) {
                continue;
            }
            const business = obj as CBusinessBuilding;
            const objOwner = business.getOwner();
            const actorOwner = this.actor.getOwner();
            if (objOwner !== actorOwner) {
                continue;
            }
            const bizType = business.getBusinessType();
            if (BUSINESS_TYPES[bizType].income === 0) {
                continue;
            }
            return business;
        }
    }

    // Original: sub_429221 at 0x429221
    /**
     * Returns the owner's HQ or collection centre nearest the actor (under 10000), or 0.
     *
     * The candidates are the WORLD_LIST.BUILDINGS objects owned by the actor's owner whose kind is KIND.HQ, or
     * KIND.BUSINESS with business category COLLECTION_CENTER; the distance must be below 10000.0. The same
     * nearest-object search as findNearestPoliceStation (CPoliceStation.ts), with its own filter.
     */
    findNearestCashDepot() {
        let bestDist = FAR_DISTANCE;
        let best: CBusinessBuilding | CHotelHQ | 0 = 0;
        const list = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
        let obj = list.seek(LIST_OP.FIRST, 0);
        if (!obj) {
            return best;
        }
        while (obj) {
            const objOwner = obj.getOwner();
            const actorOwner = this.actor.getOwner();
            if (objOwner === actorOwner) {
                let match = false;
                if (obj.getKind() === KIND.HQ) {
                    match = true;
                } else if (obj.getKind() === KIND.BUSINESS &&
                    (obj as CBusinessBuilding).getBusinessCategory() === BUSINESS_CATEGORY.COLLECTION_CENTER) {
                    match = true;
                }
                if (match) {
                    const distance = this.actor.getDistanceTo(obj);
                    if (distance < bestDist) {
                        bestDist = distance;
                        best = obj;
                    }
                }
            }
            obj = list.seek(LIST_OP.NEXT, 0);
        }
        return best;
    }
}

