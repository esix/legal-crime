// A police station building: spawns two cops and directs their patrol and pursuit orders. Base CStaticObject.
// Original: vtable 0x47cc3c, size 0x48.
// <imports>
import { G } from "../runtime/globals.ts";
import { highInt16, int16, pack16, ugt, ult } from "../runtime/mem.ts";
import { fromDouble, toFloat32, x87Lt } from "../runtime/x87.ts";
import { clearGameHudButton } from "./app.ts";
import { CCop, CCopMoveCommand, CStaticObject, FACTORY_EVENT, setClass } from "./classes.ts";
import { BUILDING_PORTRAIT, HUD_PORTRAIT } from "./hudIds.ts";
import { FAR_DISTANCE, KIND, LIST_OP, STRUCTURE_KIND, WORLD_LIST } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CCityBlock, CMapObject, CMobileObject, CPlayer, CTileSet, CWorld } from "./classes.ts";

/** Timer event codes of CPoliceStation (other codes go to the base class). */
const POLICE_STATION_EVENT = {
    /** Spawn the station's two cops. */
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

// Helper (not an original function): the nearest-police-station search that CPoliceRaidCommand and
// CPoliceArrestCommand each have a copy of (findNearestPoliceStation). Returns the station of
// WORLD_LIST.POLICE_STATIONS with the smallest float32 distance from `from`, strictly below FAR_DISTANCE, or 0.
export function findNearestPoliceStation(world: CWorld, from: CMapObject): CPoliceStation | 0 {
  let nearest: CPoliceStation | 0 = 0;
  let bestDist = toFloat32(fromDouble(FAR_DISTANCE));
  const stations = world.getCategoryList(WORLD_LIST.POLICE_STATIONS);
  let station = stations.seek(LIST_OP.FIRST, 0);
  if (station === 0) {
    return nearest;
  }
  do {
    const distance = from.getDistanceTo(station);
    const distanceFp = fromDouble(distance);  // float32 value, exact
    const dist = toFloat32(distanceFp);
    if (x87Lt(distanceFp, fromDouble(bestDist))) {
      bestDist = toFloat32(fromDouble(dist));
      nearest = station;
    }
    station = stations.seek(LIST_OP.NEXT, 0);
  } while (station !== 0);
  return nearest;
}

// A patrol goes PATROL_DISTANCE cells from the station in one of the four directions and up to PATROL_SPREAD - 1
// cells across it, starting PATROL_DISTANCE cells to one side; the coordinates are 16-bit words, so the start is
// written as the word PATROL_SPREAD_START (-PATROL_DISTANCE).
const PATROL_DISTANCE = 0x19;
const PATROL_SPREAD = 0x32;
const PATROL_SPREAD_START = 0xffe7;

// vtable 0x47cc3c
export class CPoliceStation extends CStaticObject {
    declare isCancellingOrder: number;

    // Original: sub_420a10 at 0x420a10
    getKind() {
      return KIND.POLICE_STATION;
    }

    // Original: sub_420a40 at 0x420a40
    getFootprintSize() {
      return 1;
    }

    // Original: sub_420a60 at 0x420a60
    isSeeThrough() {
      return 0;
    }

    // Original: sub_429c40 at 0x429c40
    onAddedToWorld() {
      super.onAddedToWorld();
      return this.world.addToCategoryList(this, WORLD_LIST.POLICE_STATIONS);
    }

    // Original: sub_429c60 at 0x429c60
    // The event code is read as int16. POLICE_STATION_EVENT.SPAWN_COPS spawns the station's two cops and sends them on patrol;
    // other events go to the base class.
    onTimerEvent(eventCode: number) {
      if (int16(eventCode) !== POLICE_STATION_EVENT.SPAWN_COPS) {
        return super.onTimerEvent(eventCode);
      }
      let cop1 = new CCop();
      const cell1 = this.world.findFreeRoadCellNearObject(this);
      cop1 = cop1.initCop(this.world, cell1, this);
      let cop2 = new CCop();
      const cell2 = this.world.findFreeRoadCellNearObject(this);
      cop2 = cop2.initCop(this.world, cell2, this);
      this.world.registerObject(cop1);
      this.world.registerObject(cop2);
      this.issueCopOrders(cop1, COP_REPORT.PATROL, 0);
      this.issueCopOrders(cop2, COP_REPORT.PATROL, 0);
      return 1;
    }

    // Original: sub_429d13 at 0x429d13
    // Police stations have no owner; the argument is unused.
    setOwner(owner: CPlayer | 0) {
      this.owner = 0;
      return this;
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
    // shiftHeld is unused.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      for (let i = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_429d94 at 0x429d94
    // Empty; commandId is unused.
    issueCommand(commandId: number) {
      return; // the original returns a stale value here
    }

    // Original: sub_429da0 at 0x429da0
    drawSprite(tileDrawer: CTileSet, x: number, y: number) {
      const result = this.isVisible();
      if (!result) {
        return result;
      }
      const spriteId = this.getSpriteId();
      return tileDrawer.drawSprite(int16(spriteId), x, y, -1);
    }

    // Original: sub_429dd2 at 0x429dd2
    // animate is unused.
    draw(tileDrawer: CTileSet, x: number, y: number, blockSpriteArg: number, animate: number) {
      // The parent block of a live police station is always a CCityBlock.
      const parent = this.parentBlock as CCityBlock;
      const spriteId = parent.getCellSpriteIndex(blockSpriteArg);
      return tileDrawer.drawSprite(int16(spriteId), x, y, -1);
    }

    // Original: sub_429e02 at 0x429e02
    // The event code (a COP_REPORT) is read as int16. PATROL / ARREST_DONE send the cop to a random cell about 25
    // cells away, ORDER_DONE / RAID_DONE back to the station, SAW_RACKET / SAW_FIGHT cancel its order and send it
    // after target (a building or a unit under attack).
    /** Handles a cop's report event and schedules a new patrol/pursuit order for it. */
    issueCopOrders(cop: CCop, eventCode: number, target: CMapObject | 0) {
      const code = int16(eventCode);
      if ((code === COP_REPORT.PATROL || code === COP_REPORT.ARREST_DONE) && int16(this.isCancellingOrder) === 0) {
        // destX / destY are uninitialised stack words in the original, but every jump-table case writes both and
        // randomBelow(4) is always 0..3, so the uninitialised values are never observed.
        let destX = 0;
        let destY = 0;
        let inBounds;
        do {
          const direction = int16(randomBelow(4));
          if (!ugt(direction, 3)) {
            // The original switches through a jump table indexed by the direction.
            switch (direction) {
              case 0:                          // x - 25
                destX = int16(int16(this.cellPos) + -PATROL_DISTANCE);
                if (destX < 0) {
                  destX = 0;
                }
                // Only the low 16 bits are kept, so this is the y arithmetic truncated to 16 bits.
                destY = int16(randomBelow(PATROL_SPREAD) + highInt16(this.cellPos) + PATROL_SPREAD_START);
                break;
              case 1:                          // x + 25
                destX = int16(int16(this.cellPos) + PATROL_DISTANCE);
                if (!(int16(this.world.getMapWidth()) > destX)) {
                  destX = int16(this.world.getMapWidth() + 0xffff);
                }
                // as in the first case
                destY = int16(randomBelow(PATROL_SPREAD) + highInt16(this.cellPos) + PATROL_SPREAD_START);
                break;
              case 2:                          // y - 25
                destY = int16(highInt16(this.cellPos) + -PATROL_DISTANCE);
                if (destY < 0) {
                  destY = 0;
                }
                // the whole packed position is read, truncated to 16 bits
                destX = int16(randomBelow(PATROL_SPREAD) + this.cellPos + PATROL_SPREAD_START);
                break;
              case 3:                          // y + 25
                destY = int16(highInt16(this.cellPos) + PATROL_DISTANCE);
                // Quirk of the original: y is clamped to the map width, not its height.
                if (!(int16(this.world.getMapWidth()) > destY)) {
                  destY = int16(this.world.getMapWidth() + 0xffff);
                }
                // as in the previous case
                destX = int16(randomBelow(PATROL_SPREAD) + this.cellPos + PATROL_SPREAD_START);
                break;
            }
          }
          // x = lo16, y = hi16
          inBounds = this.world.isCellInMapBounds(pack16(destX, destY));
        } while (!inBounds);
        const destId = this.world.getCellObjectId(pack16(destX, destY));   // one packed slot
        const destObj = this.world.getObjectById(destId) as CStaticObject;
        const cmd1 = new CCopMoveCommand().initCopMoveCommand(this.world, destObj, cop);
        const when1 = this.world.getGameTimeValue() >>> 0;
        this.world.scheduleEvent(cmd1, FACTORY_EVENT.EXECUTE, when1);
        return;
      }
      if (code === COP_REPORT.SAW_RACKET) {
        this.isCancellingOrder = 1;
        if (cop.getCurrentCommand()) {
          (cop.getCurrentCommand() as CCopMoveCommand).cancelCommand();
        }
        this.isCancellingOrder = 0;
        const cmd2 = new CCopMoveCommand().initCopMoveCommand(this.world, target as CMapObject, cop);
        const when2 = this.world.getGameTimeValue() >>> 0;
        this.world.scheduleEvent(cmd2, FACTORY_EVENT.EXECUTE, when2);
        return;
      }
      if ((code === COP_REPORT.RAID_DONE || code === COP_REPORT.ORDER_DONE) && int16(this.isCancellingOrder) === 0) {
        const cmd3 = new CCopMoveCommand().initCopMoveCommand(this.world, this, cop);
        const when3 = this.world.getGameTimeValue() >>> 0;
        this.world.scheduleEvent(cmd3, FACTORY_EVENT.EXECUTE, when3);
        return;
      }
      if (code === COP_REPORT.SAW_FIGHT) {
        this.isCancellingOrder = 1;
        if (cop.getCurrentCommand()) {
          (cop.getCurrentCommand() as CCopMoveCommand).cancelCommand();
        }
        this.isCancellingOrder = 0;
        const cmd4 = new CCopMoveCommand().initCopMoveCommand(this.world, target as CMapObject, cop);
        const when4 = this.world.getGameTimeValue() >>> 0;
        this.world.scheduleEvent(cmd4, FACTORY_EVENT.EXECUTE, when4);
      }
    }

    // Original: sub_42a143 at 0x42a143
    canBeEnteredBy(mobile: CMobileObject) {
      return 0;
    }

    // Original: sub_420a50 at 0x420a50
    getStructureKind() {
      return STRUCTURE_KIND.POLICE_STATION;
    }

    // Original: sub_420910 at 0x420910
    /** Constructor (CPoliceStation). */
    initPoliceStation(world: CWorld, packedPos: number): this {
      this.initStaticObject(world, packedPos);
      setClass(this, CPoliceStation);
      this.isCancellingOrder = 0;            // int16
      return this;
    }
}
