// Base of city blocks: keeps one money-collector record per player owning a business in the block (respawning
// collectors weekly) and the block's brownout, which the mayor arranges for brownout favours: until brownoutUntil the
// block's businesses earn nothing (CBusinessBuilding's income slots, player/economy.ts) and are drawn dark.
// Base CStaticObject.
// cellRangeX / cellRangeY are packed ranges: low 16 bits min, high 16 bits max.
// Original: vtable 0x47caa8, size 0x64 (inferred: derived CCityBlock is 0x68 and owns +0x64).
// <imports>
import { int16 } from "../runtime/mem.ts";
import { fromDouble, mul, toDouble } from "../runtime/x87.ts";
import {
    CCharacter, CCollectorCommand, CCollectorList, CCollectorRecord, CGameTimeValue, CStaticObject, FACTORY_EVENT,
    setClass
} from "./classes.ts";
import { crtDoubleToUint32Of, crtLoadDouble, crtUint32ToDouble } from "./crt.ts";
import { addGameTime, getMinutesPerDay, getMinutesPerWeek } from "./gameTime.ts";
import { BLOCK_COMMAND } from "./hudIds.ts";
import { DISTRICT_CLASS, FAVOUR, KIND, LIST_INSERT, LIST_OP, PLACEMENT_KIND, UNIT_TYPE, WORLD_LIST } from "./ids.ts";
import { isUnsignedLess } from "./math.ts";
import { randomBelow } from "./random.ts";
import { scheduleAfter } from "./schedule.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CBusinessBuilding, CHotelHQ, CPlayer, CWorld } from "./classes.ts";

/** Timer event codes of CBlockBase (onTimerEvent does not read the code). */
const BLOCK_EVENT = {
    /** The weekly collector check. */
    COLLECTOR_CHECK: 1,
} as const;

// Length of the brownout bought with FAVOUR.BROWNOUT_HALF_WEEK, in days (double 3.5).
const BROWNOUT_HALF_WEEK_DAYS = 3.5;

// vtable 0x47caa8
export class CBlockBase extends CStaticObject {
    cellRangeX = 0;                            // +0x44
    cellRangeY = 0;                            // +0x48
    collectorRecords = new CCollectorList();   // +0x4c CCollectorList
    brownoutUntil = new CGameTimeValue();      // +0x60 CGameTimeValue

    // Original: sub_420b30 at 0x420b30
    /**
     * Constructor (CBlockBase).
     *
     * Does not initialise cellRangeX / cellRangeY (the CCityBlock constructor sets them).
     */
    initBlockBase(world: CWorld, packedPos: PackedPos): this {
        this.initStaticObject(world, packedPos);
        const records = this.collectorRecords;             // embedded CCollectorList
        records.items.initList();
        setClass(records, CCollectorList);
        this.brownoutUntil.clearValue();
        setClass(this, CBlockBase);
        return this;
    }

    // Original: sub_41fba0 at 0x41fba0
    /** Schedules the first collector check at a random time within the next week. */
    onAddedToWorld() {
        const delay = randomBelow(getMinutesPerWeek());
        scheduleAfter(this.world, this, BLOCK_EVENT.COLLECTOR_CHECK, int16(delay) >>> 0);
        this.brownoutUntil.setValue(0);
    }

    // Original: sub_41fc15 at 0x41fc15
    /**
     * Registers the building owner's money collector, spawning a UNIT_TYPE.COLLECTOR unit from HQ if absent.
     *
     * Does nothing for a building without an owner, or for an owner without an HQ: then no record is made, and if the
     * block has none for the owner yet, the owner's businesses in the block still accrue income
     * (getCollectorStatusFor gives 1 without a record) that no collector picks up, until a later setOwner of a
     * business of this block to the owner finds it with an HQ (onTimerEvent only respawns the collectors of existing
     * records).
     */
    ensureCollectorFor(building: CBusinessBuilding) {
        if (building.getOwner() === 0) {
            return;
        }
        if (this.findHeadquartersOfOwner(building.getOwner()) === 0) {
            return;
        }
        const ownerObjectId = (building.getOwner() as CPlayer).getObjectId();
        const ownerId = int16(ownerObjectId);
        const records = this.collectorRecords;
        const existing = records.containsObjectId(ownerObjectId);
        if (existing) {
            return;
        }
        const record = new CCollectorRecord().initCollectorRecord();
        let collector = new CCharacter();
        const owner = building.getOwner() as CPlayer;
        const hqOwner = building.getOwner();
        collector = this.spawnCollector(collector, owner, hqOwner);
        record.ownerId = ownerId;
        record.collectorId = int16(collector.getObjectId());
        record.collectorActive = 1;
        record.unused14 = 0;
        record.timeStamp.setValue(0);
        records.insert(LIST_INSERT.BACK, record);
    }

    // Original: sub_41fd70 at 0x41fd70
    /**
     * Removes the player's collector record from the block's list.
     *
     * The player is the collector's owner; the original reads it without a NULL test.
     */
    removeCollectorEntry(player: CPlayer | 0) {
        const playerId = (player as CPlayer).getObjectId();
        const records = this.collectorRecords;
        if (records.containsObjectId(playerId)) {
            records.removeCurrent();                // remove cursor item
        }
    }

    // Original: sub_41fda0 at 0x41fda0
    /** Marks the collector record inactive and stamps the time, starting its respawn delay. */
    onCollectorLost(collector: CCharacter) {
        const record = this.findRecordOfCollector(collector);
        if (record === 0) {
            return;
        }
        record.collectorActive = 0;
        const now = this.world.getGameTimeValue();
        record.timeStamp.setValue(now);
    }

    // Original: sub_41fe20 at 0x41fe20
    /** Marks the record of this collector unit active (flag = 1). */
    onCollectorStarted(collector: CCharacter) {
        const record = this.findRecordOfCollector(collector);
        if (record === 0) {
            return;
        }
        record.collectorActive = 1;
    }

    /**
     * Returns the first record of collectorRecords whose collectorId matches the collector's object id (low 16 bits),
     * asking the collector for its id once per record, or 0.
     *
     * Split from: CBlockBase.onCollectorLost (sub_41fda0) and onCollectorStarted (sub_41fe20), which each have a copy
     * of this record search.
     */
    private findRecordOfCollector(collector: CCharacter) {
        const records = this.collectorRecords;
        let record = records.seek(LIST_OP.FIRST, 0);
        if (record === 0) {
            return record;
        }
        for (;;) {
            const collectorId = collector.getObjectId();
            if (collectorId === record.collectorId) {
                return record;
            }
            record = records.seek(LIST_OP.NEXT, 0);
            if (record === 0) {
                return record;
            }
        }
    }

    /**
     * Constructs the allocated collector as a UNIT_TYPE.COLLECTOR unit of owner on a free road cell near hqOwner's HQ
     * (the original assumes there is one), registers it and starts its CCollectorCommand at once. Returns the unit.
     *
     * Split from: CBlockBase.ensureCollectorFor (sub_41fc15) and onTimerEvent (sub_41ff60), which each have a copy of
     * this collector spawn.
     */
    private spawnCollector(collector: CCharacter, owner: CPlayer, hqOwner: CPlayer | 0) {
        const hq = this.findHeadquartersOfOwner(hqOwner) as CHotelHQ;
        const spawnRoad = this.world.findFreeRoadCellNearObject(hq);
        collector = collector.initCharacter(this.world, spawnRoad, UNIT_TYPE.COLLECTOR, owner);
        this.world.registerObject(collector);
        const command = new CCollectorCommand().initCollectorCommand(this.world, this, collector);
        const startTime = this.world.getGameTimeValue();
        this.world.scheduleEvent(command, FACTORY_EVENT.EXECUTE, startTime);
        return collector;
    }

    // Original: sub_41fe80 at 0x41fe80
    /** Collector-active flag for the building owner's record (1 when none). */
    getCollectorStatusFor(building: CBusinessBuilding) {
        const owner = building.getOwner();
        if (owner === 0) {
            return 1;
        }
        const records = this.collectorRecords;
        let record = records.seek(LIST_OP.FIRST, 0);
        if (record === 0) {
            return 1;
        }
        for (;;) {
            const ownerId = owner.getObjectId();
            if (ownerId === record.ownerId) {
                return record.collectorActive;
            }
            record = records.seek(LIST_OP.NEXT, 0);
            if (record === 0) {
                return 1;
            }
        }
    }

    // Original: sub_41ff60 at 0x41ff60
    /**
     * Weekly: drops records of dead owners and respawns collectors lost more than a week ago.
     *
     * The event code is never read.
     */
    onTimerEvent(eventCode: number) {
        const records = this.collectorRecords;
        let record = records.seek(LIST_OP.FIRST, 0);
        while (record !== 0) {
            const owner = this.world.getObjectById(record.ownerId) as CPlayer | 0;
            let collector = this.world.getObjectById(record.collectorId) as CCharacter | 0;
            if (owner === 0 || !owner.isAlive()) {
                records.removeCurrent();         // remove cursor item
            } else {
                let skip = false;
                if (collector !== 0 && collector.isAlive()) {
                    skip = true;
                }
                if (!skip) {
                    const now = this.world.getGameTimeValue();
                    const minutesPerWeek = getMinutesPerWeek();
                    const lostTime = record.timeStamp.value;
                    const dueTime = addGameTime(lostTime, minutesPerWeek);
                    // unsigned dueTime < now
                    if (isUnsignedLess(dueTime >>> 0, now)) {
                        collector = new CCharacter();
                        collector = this.spawnCollector(collector, owner, owner);   // the original assumes the owner still has an HQ
                        const collectorId = collector.getObjectId();
                        record.collectorId = int16(collectorId);
                    }
                }
            }
            record = records.seek(LIST_OP.NEXT, 0);
        }
        scheduleAfter(this.world, this, BLOCK_EVENT.COLLECTOR_CHECK, getMinutesPerWeek());
        return 1;
    }

    // Original: sub_420112 at 0x420112
    /**
     * Returns 1 if no brownout runs in the block (brownoutUntil has passed).
     *
     * Returns 1 if brownoutUntil <= now (unsigned).
     */
    isBrownoutOver(): 0 | 1 {
        const brownoutEnd = this.brownoutUntil.getValue();
        const now = this.world.getGameTimeValue();
        if ((brownoutEnd >>> 0) <= (now >>> 0)) {
            return 1;
        }
        return 0;
    }

    // Original: sub_420150 at 0x420150
    /**
     * On BLOCK_COMMAND.BROWNOUT, unless a brownout already runs, the sender tries to spend the favours
     * BROWNOUT_TWO_WEEKS, BROWNOUT_ONE_WEEK, then BROWNOUT_HALF_WEEK; the first that succeeds starts a brownout of two
     * weeks, one week or 3.5 days.
     */
    onObjectAction(commandId: number, sender: CPlayer | 0) {
        if (int16(commandId) !== BLOCK_COMMAND.BROWNOUT) {
            return;
        }
        if (sender === 0) {
            return;
        }
        if (!this.isBrownoutOver()) {
            return;
        }
        if (sender.spendFavoursFor(FAVOUR.BROWNOUT_TWO_WEEKS)) {
            let minutes = getMinutesPerWeek();
            minutes = (minutes + minutes) | 0;
            const now = this.world.getGameTimeValue();
            const brownoutEnd = addGameTime(now, minutes) >>> 0;
            this.brownoutUntil.setValue(brownoutEnd);
            return;
        }
        if (sender.spendFavoursFor(FAVOUR.BROWNOUT_ONE_WEEK)) {
            const minutes = getMinutesPerWeek();
            const now = this.world.getGameTimeValue();
            const brownoutEnd = addGameTime(now, minutes) >>> 0;
            this.brownoutUntil.setValue(brownoutEnd);
            return;
        }
        if (sender.spendFavoursFor(FAVOUR.BROWNOUT_HALF_WEEK)) {
            const dayMinutes = getMinutesPerDay();
            // (double)(uint32) dayMinutes, loaded as an X87 value
            const dayMinutesX87 = crtLoadDouble(crtUint32ToDouble(dayMinutes));
            const scaled = toDouble(mul(dayMinutesX87, fromDouble(BROWNOUT_HALF_WEEK_DAYS)));
            const duration = crtDoubleToUint32Of(scaled) >>> 0;
            const now = this.world.getGameTimeValue();
            const brownoutEnd = addGameTime(now, duration) >>> 0;
            this.brownoutUntil.setValue(brownoutEnd);
        }
        return;
    }

    // Original: sub_420960 at 0x420960
    getKind() {
        return KIND.EMPTY_LOT;
    }

    // Original: sub_420970 at 0x420970
    getPlacementKind(): number {
        return PLACEMENT_KIND.NONE;
    }

    // Original: sub_420980 at 0x420980
    getFootprintSize() {
        return 0;
    }

    // Original: sub_420990 at 0x420990
    getSpriteId() {
        return 0;
    }

    // Original: sub_4209a0 at 0x4209a0
    setOwner(owner: CPlayer | 0) {
        this.owner = owner;
    }

    // Original: sub_4209c0 at 0x4209c0
    getDistrictClass(): number {
        return DISTRICT_CLASS.MIDDLE_CLASS;
    }

    // Original: sub_4209d0 at 0x4209d0
    /**
     * Returns the block's cell rectangle {x0,x1,y0,y1} as two packed dwords.
     *
     * Returns [cellRangeX, cellRangeY] (a 64-bit return in the original); every caller reads both halves.
     */
    getBlockRect() {
        return [this.cellRangeX, this.cellRangeY];
    }

    // Original: sub_4209f0 at 0x4209f0
    /** Ground sprite index for a cell of this block from the block-type table. */
    getCellSpriteIndex(packedCell: PackedPos) {
        return 0;
    }

    // Original: sub_41fef0 at 0x41fef0
    /** Returns the first world object of KIND.HQ owned by owner, else 0. */
    findHeadquartersOfOwner(owner: CPlayer | 0): CHotelHQ | 0 {
        const list = this.world.getCategoryList(WORLD_LIST.BUILDINGS);
        let candidate = list.seek(LIST_OP.FIRST, 0);
        if (candidate === 0) {
            return 0;
        }
        for (;;) {
            if (candidate.getKind() === KIND.HQ && candidate.getOwner() === owner) {
                return candidate as CHotelHQ;
            }
            candidate = list.seek(LIST_OP.NEXT, 0);
            if (candidate === 0) {
                return 0;
            }
        }
    }

}

