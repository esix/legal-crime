// A police officer belonging to a police station: scans the cells around it for illegal businesses and fights,
// raids businesses and arrests attackers. A CMobileObject. No code schedules CPoliceStation's SPAWN_COPS, so no cop is
// ever created and none of this runs (the police cars of raids and arrests are CPoliceCar).
// Original: vtable 0x480858, size 0x48.
// <imports>
import { G } from "../runtime/globals.ts";
import { NULL, int16 } from "../runtime/mem.ts";
import { clearGameHudButton, playGameSound } from "./app.ts";
import { CGameObject, CMobileObject, COP_REPORT, isWithinOneCell, setClass } from "./classes.ts";
import { HUD_PORTRAIT, MAP_SPRITE } from "./hudIds.ts";
import { FACTORY_ID, KIND } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { packPos, posX, posY } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type {
    CBusinessBuilding, CCharacter, CCopMoveCommand, CMapObject, CPoliceStation, CTileSet, CWorld
} from "./classes.ts";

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
const COP_SCAN_RADIUS = 12;
// A cop's hit points (getMaxHitPoints); not from a table.
const COP_MAX_HIT_POINTS = 10;

// vtable 0x480858
export class CCop extends CMobileObject {
    assignedCommand: CCopMoveCommand | 0 = 0;   // +0x3c
    policeStation: CPoliceStation = NULL;       // +0x40 set by the constructor, never cleared
    pursuitState = 0;                           // +0x44 COP_PURSUIT

    // Original: sub_423aa0 at 0x423aa0
    /** Constructor (CCop). */
    initCop(world: CWorld, host: CMapObject, station: CPoliceStation): this {
        this.initMobileObject(world, host);
        setClass(this, CCop);
        this.assignedCommand = 0;
        this.policeStation = station;
        this.mobileCellPos = this.hostObject.getPosition() | 0;
        this.hostObject.addOccupant(this);
        this.hitPoints = COP_MAX_HIT_POINTS;
        this.pursuitState = COP_PURSUIT.IDLE;
        return this;
    }

    // Original: sub_423af1 at 0x423af1
    onAddedToWorld() {
        super.onAddedToWorld();
    }

    // Original: sub_423b04 at 0x423b04
    /** Plays PoliceRaid.wav and raids the business: it gets a new random type and loses its owner. */
    raidBuilding(building: CBusinessBuilding) {
        playGameSound(SOUND.POLICE_RAID, 0);
        building.rerollBusinessType();
    }

    // Original: sub_423b22 at 0x423b22
    /** Plays PoliceArrest1.wav and calls the target's arrest slot (vtable +0x1a0, arrestSlot). */
    arrestTarget(target: CCharacter | CBusinessBuilding) {
        playGameSound(SOUND.POLICE_ARREST1, 0);
        // The original calls the slot with the sound id (0x1b) still on the stack as its argument.
        // Original bug (unreachable: no cop exists): the only caller (setCurrentCommand) gets here when the target is
        // under attack, i.e. a CBusinessBuilding or a CCharacter/CCadillac. CCharacter/CCadillac ignore the argument.
        // CBusinessBuilding takes it as a float* out-param and stores through it: an access violation at address 0x1b,
        // which would crash the original (CBusinessBuilding.arrestSlot throws there). Which one occurs depends on the
        // assigned command's target.
        target.arrestSlot(SOUND.POLICE_ARREST1);
    }

    // Original: sub_423b40 at 0x423b40
    /** Sets the assigned command; clearing it reports to the station, first raiding or arresting a target in reach. */
    setCurrentCommand(command: CCopMoveCommand | 0) {
        if (command === 0) {
            // Clearing the command: when it was a cop move command and the cop is within one cell of its target, raid,
            // arrest or report the target; otherwise report ORDER_DONE to the station.
            handled: {
                defaultOrder: {
                    const current = this.assignedCommand;
                    if (current === 0) {
                        break defaultOrder;
                    }
                    if (current.getFactoryId() !== FACTORY_ID.COP_MOVE) {
                        break defaultOrder;
                    }
                    const target = (this.assignedCommand as CCopMoveCommand).getTargetObject() as CMapObject;
                    if (!isWithinOneCell(this, target)) {
                        break defaultOrder;
                    }
                    if (target.getKind() === KIND.BUSINESS && target.getOwner() &&
                        (target as CBusinessBuilding).getIllegalKind()) {   // KIND.BUSINESS is a CBusinessBuilding
                        this.raidBuilding(target as CBusinessBuilding);
                        this.policeStation.issueCopOrders(this, COP_REPORT.RAID_DONE, 0);
                        break handled;
                    }
                    if (target.getKind() === KIND.POLICE_STATION) {
                        this.pursuitState = COP_PURSUIT.IDLE;
                        this.policeStation.issueCopOrders(this, COP_REPORT.PATROL, 0);
                        break handled;
                    }
                    if (!target.isInCombat()) {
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
    }

    // Original: sub_423c50 at 0x423c50
    /**
     * Cancels the assigned command.
     *
     * As in CCharacter, the original calls CGameObject's version (sub_414f55) directly, skipping
     * CMapObject.onRemovedFromWorld (no NOTIFY.SELECTION_REMOVED). Do not turn this into super.
     */
    onRemovedFromWorld() {
        CGameObject.prototype.onRemovedFromWorld.call(this);
        const cmd = this.assignedCommand;
        if (cmd !== 0) {
            cmd.cancelCommand();
        }
    }

    // Original: sub_423c70 at 0x423c70
    /** Scans the 25x25 cells around the cop (COP_SCAN_RADIUS along each axis). */
    scanSurroundings(): void {
        const state = this.pursuitState;
        if (state === COP_PURSUIT.RACKET_REPORTED) {
            return;
        }
        if (state === COP_PURSUIT.FIGHT_REPORTED) {
            return;
        }
        const centerX = posX(this.mobileCellPos);
        let cellX = int16(centerX - COP_SCAN_RADIUS);
        if ((centerX + COP_SCAN_RADIUS) < cellX) {
            return;
        }
        let cellY = 0;                           // written before its first use
        let xEnd;
        do {
            const centerY = posY(this.mobileCellPos);
            cellY = int16(centerY - COP_SCAN_RADIUS);
            if ((centerY + COP_SCAN_RADIUS) >= cellY) {
                do {
                    if (this.world.isCellInMapBounds(packPos(cellX, cellY))) {
                        const cellObj = this.world.getStaticObjectAt(packPos(cellX, cellY));
                        // an owned illegal business (KIND.BUSINESS) in range
                        if (cellObj.isInRangeOfCell(this.mobileCellPos) &&
                            cellObj.getKind() === KIND.BUSINESS &&
                            cellObj.getOwner() &&
                            (cellObj as CBusinessBuilding).getIllegalKind() &&
                            (cellObj as CBusinessBuilding).isReportableToCops()) {   // always 0
                            this.policeStation.issueCopOrders(this, COP_REPORT.SAW_RACKET, cellObj);
                            this.pursuitState = COP_PURSUIT.RACKET_REPORTED;
                            return;
                        }
                        const occupant = cellObj.getFirstOccupant();
                        if (occupant && occupant.isInCombat()) {
                            this.policeStation.issueCopOrders(this, COP_REPORT.SAW_FIGHT, occupant);
                            this.pursuitState = COP_PURSUIT.FIGHT_REPORTED;
                            playGameSound(SOUND.POLICE_ARREST1, 0);
                            return;
                        }
                    }
                    cellY = int16(cellY + 1);
                } while ((posY(this.mobileCellPos) + COP_SCAN_RADIUS) >= cellY);
            }
            cellX = int16(cellX + 1);
            xEnd = posX(this.mobileCellPos) + COP_SCAN_RADIUS;
        } while (xEnd >= cellX);
    }

    // Original: sub_423e20 at 0x423e20
    /** Clears HUD buttons 0..8 and draws the cop's sprite at HUD_PORTRAIT. */
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
        let i = 0;
        do {
            clearGameHudButton(i);
            i = (i + 1) | 0;
        } while ((i >>> 0) < 9);
        const spriteId = this.getSpriteId();
        surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_423e61 at 0x423e61
    onDestroyed(killer: CMapObject | 0): void {
        playGameSound(2, 0);                      // slot 2 has no wave file, so this is silent
        return;
    }

    // Original: sub_423e74 at 0x423e74
    getShotsPerAttack() {
        return 3;
    }

    // Original: sub_423e90 at 0x423e90
    getHitChance(distance: number) {
        return 50;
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
    getPosition(): PackedPos {
        return this.mobileCellPos;
    }

    // Original: sub_424020 at 0x424020
    getFootprintSize() {
        return 0;
    }

    // Original: sub_424030 at 0x424030
    getSpriteId() {
        return MAP_SPRITE.COP;
    }

    // Original: sub_4240c0 at 0x4240c0
    getCurrentCommand() {
        return this.assignedCommand;
    }

    // Original: sub_424160 at 0x424160
    setCellPosition(packedPos: PackedPos) {
        this.mobileCellPos = packedPos | 0;
    }

    // Original: sub_423ea0 at 0x423ea0
    getMaxHitPoints() {
        return COP_MAX_HIT_POINTS;
    }
}
