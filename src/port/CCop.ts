// A police officer belonging to a police station: scans the cells around it for illegal businesses and fights,
// raids businesses and arrests attackers. A CMobileObject.
// Original: vtable 0x480858, size 0x48.
// <imports>
import { G } from "../runtime/globals.ts";
import { highInt16, int16, pack16 } from "../runtime/mem.ts";
import { fromDouble, fromInt32, x87LtOrUnordered } from "../runtime/x87.ts";
import { clearGameHudButton, playGameSound } from "./app.ts";
import { CGameObject, CMobileObject, COP_REPORT, setClass } from "./classes.ts";
import { HUD_PORTRAIT } from "./hudIds.ts";
import { FACTORY_ID, KIND } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CBusinessBuilding, CCharacter, CCopMoveCommand, CMapObject, CPoliceStation, CStaticObject, CTileSet, CWorld } from "./classes.ts";

/** Values of CCop.pursuitState: what the cop has reported to its station; while not IDLE it does not scan. */
export const COP_PURSUIT = {
    /** Scanning: set by the constructor and when an order ends. */
    IDLE: 0,
    /** Reported an illegal business (COP_REPORT.SAW_RACKET). */
    RACKET_REPORTED: 1,
    /** Reported a fight (COP_REPORT.SAW_FIGHT). */
    FIGHT_REPORTED: 2,
} as const;
// How far the scan reaches from the cop's cell along x and y (a 25 x 25 square).
const COP_SCAN_RADIUS = 0xc;
// The cop's sprite. TODO(r13): move to hudIds.ts MAP_SPRITE.
const COP_SPRITE = 0x9dc;

// vtable 0x480858
export class CCop extends CMobileObject {
    declare assignedCommand: CCopMoveCommand | 0;
    declare policeStation: CPoliceStation;  // set by the constructor, never cleared
    declare pursuitState: number;           // COP_PURSUIT

    // Original: sub_423af1 at 0x423af1
    onAddedToWorld() {
      return super.onAddedToWorld();
    }

    // Original: sub_423b04 at 0x423b04
    /** Plays PoliceRaid.wav and raids the business: it gets a new random type and loses its owner. */
    raidBuilding(building: CBusinessBuilding) {
      playGameSound(SOUND.POLICE_RAID, 0);
      return building.rerollBusinessType();
    }

    // Original: sub_423b22 at 0x423b22
    /** Plays PoliceArrest1.wav and calls the target's arrest slot (vtable +0x1a0, arrestSlot). */
    arrestTarget(target: CCharacter | CBusinessBuilding) {
      playGameSound(SOUND.POLICE_ARREST1, 0);
      // The original calls the slot with the sound id (0x1b) still on the stack as its argument.
      // UNVERIFIED: the only caller (setCurrentCommand) gets here when the target is under attack, i.e. a
      // CBusinessBuilding or a CCharacter/CCadillac. CCharacter/CCadillac ignore the argument. CBusinessBuilding
      // takes it as a float* out-param and stores through it: an access violation at address 0x1b, an original
      // crash path (CBusinessBuilding.arrestSlot throws there). Which one occurs depends on the assigned command's
      // target.
      return target.arrestSlot(SOUND.POLICE_ARREST1);
    }

    // Original: sub_423b40 at 0x423b40
    setCurrentCommand(command: CCopMoveCommand | 0) {
      if (command === 0) {
        // Clearing the command: when it was a cop move command and the cop is within one cell of its target, raid,
        // arrest or report the target; otherwise report ORDER_DONE to the station.
        handled: {
          defaultOrder: {
            const current = this.assignedCommand;
            if (!current) {
              break defaultOrder;
            }
            if ((current.getFactoryId() & 0xff) !== FACTORY_ID.COP_MOVE) {
              break defaultOrder;
            }
            const target = (this.assignedCommand as CCopMoveCommand).getTargetObject() as CMapObject;
            // float local written by getDistanceTo before it is read; it returns that reference.
            const distance = this.getDistanceTo(target);
            // more than one cell away from the target (or unordered)
            if (x87LtOrUnordered(fromInt32(1), fromDouble(distance))) {
              break defaultOrder;
            }
            if (target.getKind() === KIND.BUSINESS) {
              if (target.getOwner()) {
                if ((target as CBusinessBuilding).getIllegalKind()) {   // KIND.BUSINESS is a CBusinessBuilding
                  this.raidBuilding(target as CBusinessBuilding);
                  this.policeStation.issueCopOrders(this, COP_REPORT.RAID_DONE, 0);
                  break handled;
                }
              }
            }
            if (target.getKind() === KIND.POLICE_STATION) {
              this.pursuitState = COP_PURSUIT.IDLE;
              this.policeStation.issueCopOrders(this, COP_REPORT.PATROL, 0);
              break handled;
            }
            if (!target.isUnderAttack()) {
              break defaultOrder;
            }
            this.arrestTarget(target as CCharacter | CBusinessBuilding);   // under attack: a unit or a business
            this.policeStation.issueCopOrders(this, COP_REPORT.ARREST_DONE, 0);
            this.pursuitState = COP_PURSUIT.IDLE;
            break handled;
          }
          this.policeStation.issueCopOrders(this, COP_REPORT.ORDER_DONE, 0);
          this.pursuitState = COP_PURSUIT.IDLE;
        }
      }
      this.assignedCommand = command;
      return command;
    }

    // Original: sub_423c50 at 0x423c50
    // Cancels the assigned command. As in CCharacter, the original calls CGameObject's version (sub_414f55) directly,
    // skipping CMapObject.onRemovedFromWorld (no NOTIFY.SELECTION_REMOVED). Do not turn this into super.
    onRemovedFromWorld() {
      CGameObject.prototype.onRemovedFromWorld.call(this);
      const cmd = this.assignedCommand;
      if (!cmd) {
        return cmd;
      }
      return cmd.cancelCommand();
    }

    // Original: sub_423c70 at 0x423c70
    // Scans the 25x25 cells around the cop (COP_SCAN_RADIUS along each axis).
    scanSurroundings() {
      const state = this.pursuitState;
      if (state === COP_PURSUIT.RACKET_REPORTED) {
        return this;
      }
      if (state === COP_PURSUIT.FIGHT_REPORTED) {
        return this;
      }
      const centerX = int16(this.mobileCellPos);
      let cellX = int16(centerX - COP_SCAN_RADIUS);
      if ((centerX + COP_SCAN_RADIUS) < cellX) {
        return this;
      }
      let cellY = 0;                           // written before its first use
      let xEnd;
      do {
        const centerY = highInt16(this.mobileCellPos);
        cellY = int16(centerY - COP_SCAN_RADIUS);
        if (!((centerY + COP_SCAN_RADIUS) < cellY)) {
          do {
            if (this.world.isCellInMapBounds(pack16(cellX, cellY))) {
              const objectId = this.world.getCellObjectId(pack16(cellX, cellY));
              const cellObj = this.world.getObjectById(objectId) as CStaticObject;
              // an owned illegal business (KIND.BUSINESS) in range
              if (cellObj.isInRangeOfCell(this.mobileCellPos) &&
                  cellObj.getKind() === KIND.BUSINESS &&
                  cellObj.getOwner() &&
                  (cellObj as CBusinessBuilding).getIllegalKind() &&
                  (cellObj as CBusinessBuilding).isReportableToCops()) {   // always 0
                this.policeStation.issueCopOrders(this, COP_REPORT.SAW_RACKET, cellObj);
                this.pursuitState = COP_PURSUIT.RACKET_REPORTED;
                return this;
              }
              const occupant = cellObj.getFirstOccupant();
              if (occupant) {
                if (occupant.isUnderAttack()) {
                  this.policeStation.issueCopOrders(this, COP_REPORT.SAW_FIGHT, occupant);
                  this.pursuitState = COP_PURSUIT.FIGHT_REPORTED;
                  playGameSound(SOUND.POLICE_ARREST1, 0);
                  // UNVERIFIED: the original returns whatever playGameSound left as its return value.
                  return;
                }
              }
            }
            cellY = int16(cellY + 1);
          } while ((highInt16(this.mobileCellPos) + COP_SCAN_RADIUS) >= cellY);
        }
        cellX = int16(cellX + 1);
        xEnd = int16(this.mobileCellPos) + COP_SCAN_RADIUS;
      } while (xEnd >= cellX);
      return xEnd;
    }

    // Original: sub_423e20 at 0x423e20
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      let i = 0;
      do {
        clearGameHudButton(i);
        i = (i + 1) | 0;
      } while ((i >>> 0) < 9);
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_423e61 at 0x423e61
    onDestroyed(killer: CMapObject | 0): any {
      playGameSound(2, 0);                      // slot 2 has no wave file, so this is silent
      return;                                   // the original returns no value
    }

    // Original: sub_423e74 at 0x423e74
    getShotsPerAttack() {
      return 3;
    }

    // Original: sub_423e90 at 0x423e90
    getHitChance(distance: number) {
      return 0x32;
    }

    // Original: sub_423fc0 at 0x423fc0
    getKind() {
      return KIND.COP;
    }

    // Original: sub_423fe0 at 0x423fe0
    getTypeName() {
      return G.stringTable.getString(TEXT_GROUP.COP_NAME, 0);   // "Cop"
    }

    // Original: sub_424000 at 0x424000
    getPosition() {
      return this.mobileCellPos;
    }

    // Original: sub_424020 at 0x424020
    getFootprintSize() {
      return 0;
    }

    // Original: sub_424030 at 0x424030
    getSpriteId() {
      return COP_SPRITE;
    }

    // Original: sub_4240c0 at 0x4240c0
    getCurrentCommand() {
      return this.assignedCommand;
    }

    // Original: sub_424160 at 0x424160
    setCellPosition(packedPos: number) {
      this.mobileCellPos = packedPos | 0;
      return packedPos;
    }

    // Original: sub_423ea0 at 0x423ea0
    getMaxHitPoints() {
      return 0xa;
    }

    // Original: sub_423aa0 at 0x423aa0
    /** Constructor (CCop). */
    initCop(world: CWorld, host: CMapObject, station: CPoliceStation): this {
      this.initMobileObject(world, host);
      setClass(this, CCop);
      this.assignedCommand = 0;
      this.policeStation = station;
      this.mobileCellPos = this.hostObject.getPosition() | 0;
      this.hostObject.addOccupant(this);
      this.hitPoints = 0xa;
      this.pursuitState = COP_PURSUIT.IDLE;
      return this;
    }
}
