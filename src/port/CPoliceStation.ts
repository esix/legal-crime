// A police station building (base CStaticObject): the police cars of raids and arrests start at the nearest one
// and drive back to it (findNearestPoliceStation). Its cop code (SPAWN_COPS, issueCopOrders, COP_REPORT) is dead:
// no code schedules SPAWN_COPS (nor does the original), so no cop is ever created and none of it runs.
// Original: vtable 0x47cc3c, size 0x48.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16 } from "../runtime/mem.ts";
import { clearLargeHudButtons } from "./app.ts";
import { CCop, CCopMoveCommand, CStaticObject, FACTORY_EVENT, setClass } from "./classes.ts";
import { BUILDING_PORTRAIT, HUD_PORTRAIT } from "./hudIds.ts";
import { FAR_DISTANCE, KIND, LIST_OP, STRUCTURE_KIND, WORLD_LIST } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { packPos, posX, posY } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CCityBlock, CMapObject, CMobileObject, CPlayer, CTileSet, CWorld } from "./classes.ts";

/** Timer event codes of CPoliceStation (other codes go to the base class). */
const POLICE_STATION_EVENT = {
    /** Spawn the station's two cops (never scheduled). */
    SPAWN_COPS: 0x3ea,
} as const;

/** Event codes of issueCopOrders: what a cop reports to its station, which picks the cop's next order. */
export const COP_REPORT = {
    /** The order ended without a raid or an arrest: go back to the station. */
    ORDER_DONE: 1,
    /** The cop saw an owned racket: cancel the current order and go after it. */
    SAW_RACKET: 2,
    /** The cop raided a business: go back to the station. */
    RAID_DONE: 3,
    /** Start a patrol: a new cop, or a cop back at the station. */
    PATROL: 4,
    /** The cop saw a unit under attack: cancel the current order and go after it. */
    SAW_FIGHT: 5,
    /** The cop made an arrest: start a patrol. */
    ARREST_DONE: 6,
} as const;

/**
 * Returns the station of WORLD_LIST.POLICE_STATIONS with the smallest float32 distance from `from`, strictly below
 * FAR_DISTANCE, or 0.
 *
 * Split from: CPoliceRaidCommand.findNearestPoliceStation (sub_445cf1) and
 * CPoliceArrestCommand.findNearestPoliceStation (sub_446123), which each have a copy of the nearest-police-station
 * search.
 */
export function findNearestPoliceStation(world: CWorld, from: CMapObject): CPoliceStation | 0 {
    let nearest: CPoliceStation | 0 = 0;
    let bestDist = FAR_DISTANCE;
    const stations = world.getCategoryList(WORLD_LIST.POLICE_STATIONS);
    let station = stations.seek(LIST_OP.FIRST, 0);
    if (station === 0) {
        return nearest;
    }
    while (station !== 0) {
        const distance = from.getDistanceTo(station);
        if (distance < bestDist) {
            bestDist = distance;
            nearest = station;
        }
        station = stations.seek(LIST_OP.NEXT, 0);
    }
    return nearest;
}

// A patrol goes PATROL_DISTANCE cells from the station in one of the four directions and up to PATROL_SPREAD - 1
// cells across it, starting PATROL_DISTANCE cells to one side.
const PATROL_DISTANCE = 25;
const PATROL_SPREAD = 50;

// vtable 0x47cc3c
export class CPoliceStation extends CStaticObject {
    isCancellingOrder = 0;   // +0x44 int16

    // Original: sub_420910 at 0x420910
    /** Constructor (CPoliceStation). */
    initPoliceStation(world: CWorld, packedPos: PackedPos): this {
        this.initStaticObject(world, packedPos);
        setClass(this, CPoliceStation);
        this.isCancellingOrder = 0;            // int16
        return this;
    }

    // Original: sub_420a10 at 0x420a10
    getKind() {
        return KIND.POLICE_STATION;
    }

    // Original: sub_420a40 at 0x420a40
    getFootprintSize() {
        return 1;
    }

    // Original: sub_420a60 at 0x420a60
    isSeeThrough(): 0 | 1 {
        return 0;
    }

    // Original: sub_429c40 at 0x429c40
    /** Runs the base, then joins WORLD_LIST.POLICE_STATIONS. */
    onAddedToWorld() {
        super.onAddedToWorld();
        this.world.addToCategoryList(this, WORLD_LIST.POLICE_STATIONS);
    }

    // Original: sub_429c60 at 0x429c60
    /**
     * Timer event handler of the station.
     *
     * The event code is read as int16. POLICE_STATION_EVENT.SPAWN_COPS spawns the station's two cops and sends them on
     * patrol; other events go to the base class.
     */
    onTimerEvent(eventCode: number) {
        if (int16(eventCode) !== POLICE_STATION_EVENT.SPAWN_COPS) {
            return super.onTimerEvent(eventCode);
        }
        let cop1 = new CCop();
        const road1 = this.world.findFreeRoadCellNearObject(this);
        cop1 = cop1.initCop(this.world, road1, this);
        let cop2 = new CCop();
        const road2 = this.world.findFreeRoadCellNearObject(this);
        cop2 = cop2.initCop(this.world, road2, this);
        this.world.registerObject(cop1);
        this.world.registerObject(cop2);
        this.issueCopOrders(cop1, COP_REPORT.PATROL, 0);
        this.issueCopOrders(cop2, COP_REPORT.PATROL, 0);
        return 1;
    }

    // Original: sub_429d13 at 0x429d13
    /** Police stations have no owner; the argument is unused. */
    setOwner(owner: CPlayer | 0) {
        this.owner = 0;
    }

    // Original: sub_429d30 at 0x429d30
    getSpriteId() {
        return BUILDING_PORTRAIT.POLICE_STATION;
    }

    // Original: sub_429d40 at 0x429d40
    getTypeName() {
        return G.stringTable.getString(TEXT_GROUP.POLICE_NAME, 0);   // "Police"
    }

    // Original: sub_429d53 at 0x429d53
    /** shiftHeld is unused. */
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
        clearLargeHudButtons();
        const spriteId = this.getSpriteId();
        surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_429d94 at 0x429d94
    /** Empty; commandId is unused. */
    issueHudCommand(commandId: number) {
        return;
    }

    // Original: sub_429da0 at 0x429da0
    /** Draws the station's sprite at (x, y) when it is visible. */
    drawSprite(tileDrawer: CTileSet, x: number, y: number) {
        if (!this.isVisible()) {
            return;
        }
        const spriteId = this.getSpriteId();
        tileDrawer.drawSprite(int16(spriteId), x, y, -1);
    }

    // Original: sub_429dd2 at 0x429dd2
    /** animate is unused. */
    draw(tileDrawer: CTileSet, x: number, y: number, cellPos: PackedPos, animate: number) {
        // The parent block of a live police station is always a CCityBlock.
        const parent = this.parentBlock as CCityBlock;
        const spriteId = parent.getCellSpriteIndex(cellPos);
        tileDrawer.drawSprite(int16(spriteId), x, y, -1);
    }

    // Original: sub_429e02 at 0x429e02
    /**
     * Handles a cop's report event and schedules a new patrol/pursuit order for it.
     *
     * Dead code: no cop exists (see the header). report (a COP_REPORT) is read as int16. PATROL /
     * ARREST_DONE send the cop to a random cell about 25 cells away, ORDER_DONE / RAID_DONE back to the station,
     * SAW_RACKET / SAW_FIGHT cancel its order and send it after target (a building or a unit under attack).
     */
    issueCopOrders(cop: CCop, report: number, target: CMapObject | 0) {
        const code = int16(report);
        if ((code === COP_REPORT.PATROL || code === COP_REPORT.ARREST_DONE) && int16(this.isCancellingOrder) === 0) {
            // destX / destY are uninitialised stack words in the original, but every jump-table case writes both and
            // randomBelow(4) is always 0..3, so the uninitialised values are never observed.
            let destX = 0;
            let destY = 0;
            let inBounds;
            do {
                const direction = int16(randomBelow(4));
                if (direction <= 3) {
                    // The original switches through a jump table indexed by the direction.
                    switch (direction) {
                        case 0:                          // x - 25
                            destX = int16(posX(this.cellPos) - PATROL_DISTANCE);
                            if (destX < 0) {
                                destX = 0;
                            }
                            // Only the low 16 bits are kept, so this is the y arithmetic truncated to 16 bits.
                            destY = int16(randomBelow(PATROL_SPREAD) + posY(this.cellPos) - PATROL_DISTANCE);
                            break;
                        case 1:                          // x + 25
                            destX = int16(posX(this.cellPos) + PATROL_DISTANCE);
                            if (int16(this.world.getMapWidth()) <= destX) {
                                destX = int16(this.world.getMapWidth() - 1);
                            }
                            // as in the first case
                            destY = int16(randomBelow(PATROL_SPREAD) + posY(this.cellPos) - PATROL_DISTANCE);
                            break;
                        case 2:                          // y - 25
                            destY = int16(posY(this.cellPos) - PATROL_DISTANCE);
                            if (destY < 0) {
                                destY = 0;
                            }
                            // the whole packed position is read, truncated to 16 bits
                            destX = int16(randomBelow(PATROL_SPREAD) + this.cellPos - PATROL_DISTANCE);
                            break;
                        case 3:                          // y + 25
                            destY = int16(posY(this.cellPos) + PATROL_DISTANCE);
                            // Original quirk: y is clamped to the map width, not its height.
                            if (int16(this.world.getMapWidth()) <= destY) {
                                destY = int16(this.world.getMapWidth() - 1);
                            }
                            // as in the previous case
                            destX = int16(randomBelow(PATROL_SPREAD) + this.cellPos - PATROL_DISTANCE);
                            break;
                    }
                }
                // x = lo16, y = hi16
                inBounds = this.world.isCellInMapBounds(packPos(destX, destY));
            } while (!inBounds);
            const destObj = this.world.getStaticObjectAt(packPos(destX, destY));
            this.sendCop(cop, destObj);
            return;
        }
        if (code === COP_REPORT.SAW_RACKET) {
            this.cancelOrderAndSendCop(cop, target as CMapObject);
            return;
        }
        if ((code === COP_REPORT.RAID_DONE || code === COP_REPORT.ORDER_DONE) && int16(this.isCancellingOrder) === 0) {
            this.sendCop(cop, this);
            return;
        }
        if (code === COP_REPORT.SAW_FIGHT) {
            this.cancelOrderAndSendCop(cop, target as CMapObject);
        }
    }

    /**
     * Starts a CCopMoveCommand of the cop to destination at once.
     *
     * Split from: CPoliceStation.issueCopOrders (sub_429e02), the order code it repeats for each report.
     */
    private sendCop(cop: CCop, destination: CMapObject) {
        const command = new CCopMoveCommand().initCopMoveCommand(this.world, destination, cop);
        const now = this.world.getGameTimeValue() >>> 0;
        this.world.scheduleEvent(command, FACTORY_EVENT.EXECUTE, now);
    }

    /**
     * Cancels the cop's current order (isCancellingOrder makes the ORDER_DONE report of that cancel a no-op), then
     * sends the cop after target.
     *
     * Split from: CPoliceStation.issueCopOrders (sub_429e02), its identical SAW_RACKET and SAW_FIGHT reports.
     */
    private cancelOrderAndSendCop(cop: CCop, target: CMapObject) {
        this.isCancellingOrder = 1;
        if (cop.getCurrentCommand() !== 0) {
            (cop.getCurrentCommand() as CCopMoveCommand).cancelCommand();
        }
        this.isCancellingOrder = 0;
        this.sendCop(cop, target);
    }

    // Original: sub_42a143 at 0x42a143
    canBeEnteredBy(mobile: CMobileObject): 0 | 1 {
        return 0;
    }

    // Original: sub_420a50 at 0x420a50
    getStructureKind() {
        return STRUCTURE_KIND.POLICE_STATION;
    }
}
