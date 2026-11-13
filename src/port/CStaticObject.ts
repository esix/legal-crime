// Base class for everything fixed to one map cell: roads, buildings, empty lots (extends CMapObject). Holds the
// cell position, the list of mobiles in the cell (occupants, a CObList) and the city block it belongs to.
// cellPos is packed: low 16 bits x, high 16 bits y.
// Original: vtable 0x475920, size 0x44 (inferred).
// <imports>
import { G } from "../runtime/globals.ts";
import { cbyte, int16 } from "../runtime/mem.ts";
import { CMapObject, CObList, NEVER_SEEN_TIME, setClass } from "./classes.ts";
import { MAP_SPRITE } from "./hudIds.ts";
import { KIND, LIST_INSERT, LIST_OP, PLACEMENT_KIND, STRUCTURE_KIND } from "./ids.ts";
import { packPos, posX, posY } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CCharacter, CCityBlock, CMobileObject, CTileSet, CWorld } from "./classes.ts";

// The fog-of-war edge sprites a visible road cell draws towards each neighbour cell that is not visible, in the
// original's order (clockwise from x-1, y-1).
const FOG_EDGES = [
    { dx: -1, dy: -1, sprite: 0x9c8 },
    { dx: 0, dy: -1, sprite: 0x9c9 },
    { dx: 1, dy: -1, sprite: 0x9ca },
    { dx: 1, dy: 0, sprite: 0x9cb },
    { dx: 1, dy: 1, sprite: 0x9cc },
    { dx: 0, dy: 1, sprite: 0x9cd },
    { dx: -1, dy: 1, sprite: 0x9ce },
    { dx: -1, dy: 0, sprite: 0x9cf },
];

/**
 * CStaticObject.draw's pass over a neighbouring cell: draws, last to first, the mobiles of the cell at neighbourPos
 * whose two draw offsets (fromOwnCell 0 and 1) pass the overlap test, i.e. that reach into this cell.
 */
function drawNeighbourOccupants(drawnObject: CStaticObject, neighbourPos: PackedPos, tileDrawer: CTileSet, x: number, y: number, animate: number,
    overlaps: (a: { dx: number; dy: number }, b: { dx: number; dy: number }) => boolean) {
    const cellObj = drawnObject.world.getStaticObjectAt(neighbourPos);
    const occupantList = cellObj.getOccupantList();
    for (let occupant = occupantList.seek(LIST_OP.LAST, 0); occupant !== 0;
        occupant = occupantList.seek(LIST_OP.PREV, 0)) {
        const a = occupant.getDrawOffset(0);
        const b = occupant.getDrawOffset(1);
        if (overlaps(a, b)) {
            occupant.drawMobile(tileDrawer, x, y, animate);
        }
    }
}

export abstract class CStaticObject extends CMapObject {
    cellPos: PackedPos = 0;                              // +0x28 packed x | y << 16
    // The mobiles in the cell. A CCityBlock's list instead holds the static objects placed on the block
    // (CWorld.registerObject); blocks are not in the cell grid, so the code that walks cell occupants never meets it.
    occupants: CObList<CMobileObject> = new CObList();   // +0x2c CObList
    parentBlock: CCityBlock | 0 = 0;                     // +0x40

    // Original: sub_4027e0 at 0x4027e0
    /** Constructor (CStaticObject). */
    initStaticObject(world: CWorld, packedPos: PackedPos): this {
        this.initMapObject(world);
        this.cellPos = packedPos | 0;
        this.occupants.items.initList();
        setClass(this.occupants, CObList);
        this.parentBlock = 0;
        setClass(this, CStaticObject);
        this.hitPoints = 1;
        this.lastSeenTime = NEVER_SEEN_TIME;
        return this;
    }

    // Original: sub_430220 at 0x430220
    /**
     * Default constructor (CStaticObject).
     *
     * Used for deserialisation. Does not set cellPos / parentBlock and leaves hitPoints at 0.
     */
    initStaticObjectDefault(): this {
        this.initMapObjectDefault();
        this.occupants.items.initList();
        setClass(this.occupants, CObList);
        setClass(this, CStaticObject);
        this.lastSeenTime = NEVER_SEEN_TIME;
        return this;
    }

    // Pure virtual in the original (null vtable slot 25).
    abstract getFootprintSize(): number;

    // Original: sub_402910 at 0x402910
    getPosition(): PackedPos {
        return this.cellPos;
    }

    // Original: sub_402980 at 0x402980
    getOccupantList() {
        return this.occupants;
    }

    // Original: sub_4029a0 at 0x4029a0
    getParentBlock() {
        return this.parentBlock;
    }

    // Original: sub_402b60 at 0x402b60
    /** Returns the first object in the child/occupant list, or 0. */
    getFirstOccupant() {
        const list = this.occupants;
        return list.seek(LIST_OP.FIRST, 0);
    }

    // Original: sub_402b90 at 0x402b90
    /** Stores the containing city block. */
    setParentBlock(block: CCityBlock | 0) {
        this.parentBlock = block;
    }

    // Original: sub_402c00 at 0x402c00
    /** Structure kind: 0 generic, 1 road, 2 residential, 3 hotel/HQ, 4 business, 5 police. */
    getStructureKind(): number {
        return STRUCTURE_KIND.OTHER;
    }

    // Original: sub_402c10 at 0x402c10
    /** Returns 1 if a mobile may be placed in or enter this cell (roads: no blocking live occupant). */
    canBeEnteredBy(mobile: CMobileObject): 0 | 1 {
        return 0;
    }

    // Original: sub_402c20 at 0x402c20
    /** Repair cost unit: business price / max HP * 0.5 (0 for others). */
    getRepairCost() {
        return 0;
    }

    // Original: sub_402c30 at 0x402c30
    /** One capture attempt by a unit; returns 1 when done (captured or not capturable). */
    attemptCapture(attacker: CCharacter, attemptCount: number): 0 | 1 {
        return 1;
    }

    // Original: sub_402c90 at 0x402c90
    /** Returns 1 if the cell does not block line of sight (1 default, 0 for buildings). */
    isSeeThrough(): 0 | 1 {
        return 1;
    }

    // Original: sub_438bb1 at 0x438bb1
    /** Draws this object's sprite, then its first occupant's. */
    drawSprite(tileDrawer: CTileSet, x: number, y: number) {
        if (!this.isVisible()) {
            return;
        }
        const list = this.occupants;
        const occupant = list.seek(LIST_OP.FIRST, 0);
        const spriteId = this.getSpriteId();
        tileDrawer.drawSprite(int16(spriteId), x, y, -1);
        if (occupant === 0) {
            return;
        }
        if (!occupant.isVisible()) {
            return;
        }
        const occupantSpriteId = occupant.getSpriteId();
        tileDrawer.drawSprite(int16(occupantSpriteId), x, y, -1);
    }

    // Original: sub_438c20 at 0x438c20
    /**
     * Draws the cell: the block's ground sprite, fog-of-war sprites for road cells, then the mobiles of this
     * cell and of the four neighbouring cells that overlap it.
     *
     * cellPos is the packed cell position.
     */
    draw(tileDrawer: CTileSet, x: number, y: number, cellPos: PackedPos, animate: number): void {
        // Each occupant is compared by its draw offsets with fromOwnCell 0 (a) and 1 (b).
        const list = this.occupants;
        let occupant = list.seek(LIST_OP.LAST, 0);
        // The parent is always a CCityBlock here. A missing parent crashes the original; here it throws a TypeError
        // at the same point.
        const parent = this.parentBlock as CCityBlock;
        const groundSprite = parent.getCellSpriteIndex(cellPos);
        tileDrawer.drawSprite(int16(groundSprite), x, y, -1);
        if (this.getKind() === KIND.ROAD) {
            if (!this.isVisible()) {
                tileDrawer.drawSprite(MAP_SPRITE.HIDDEN_ROAD, x, y, -1);
            } else {
                // the fog edge towards each neighbour cell that is not visible
                for (const edge of FOG_EDGES) {
                    const edgePos = packPos(posX(cellPos) + edge.dx, posY(cellPos) + edge.dy);
                    if (this.world.isCellInMapBounds(edgePos)) {
                        const edgeObject = this.world.getStaticObjectAt(edgePos);
                        if (!edgeObject.isVisible()) {
                            tileDrawer.drawSprite(edge.sprite, x, y, -1);
                        }
                    }
                }
            }
        }
        if (occupant !== 0) {
            // --- own occupants: draw those whose two draw offsets coincide ---
            const occupantList = this.occupants;
            do {
                const a = occupant.getDrawOffset(0);
                const b = occupant.getDrawOffset(1);
                if (a.dx === b.dx && a.dy === b.dy) {
                    occupant.drawMobile(tileDrawer, x, y, animate);
                }
                occupant = occupantList.seek(LIST_OP.PREV, 0);
            } while (occupant !== 0);
        }
        // --- neighbour cell (x-1, y): children whose a.dx < b.dx and a.dy < b.dy ---
        let neighbourPos = packPos(posX(this.cellPos) - 1, posY(this.cellPos));
        if (posX(neighbourPos) >= 0) {
            drawNeighbourOccupants(this, neighbourPos, tileDrawer, x, y, animate, (a, b) => a.dx < b.dx && a.dy < b.dy);
        }
        // --- neighbour cell (x, y-1): children whose a.dx > b.dx and a.dy < b.dy ---
        neighbourPos = packPos(posX(this.cellPos), posY(this.cellPos) - 1);
        if (posY(neighbourPos) >= 0) {
            drawNeighbourOccupants(this, neighbourPos, tileDrawer, x, y, animate, (a, b) => a.dx > b.dx && a.dy < b.dy);
        }
        // --- neighbour cell (x+1, y): children whose a.dx > b.dx and a.dy > b.dy ---
        neighbourPos = packPos(posX(this.cellPos) + 1, posY(this.cellPos));
        if (int16(this.world.getMapWidth()) > posX(neighbourPos)) {
            drawNeighbourOccupants(this, neighbourPos, tileDrawer, x, y, animate, (a, b) => a.dx > b.dx && a.dy > b.dy);
        }
        // --- neighbour cell (x, y+1): children whose a.dx < b.dx and a.dy > b.dy ---
        neighbourPos = packPos(posX(this.cellPos), posY(this.cellPos) + 1);
        const mapHeight = this.world.getMapHeight();
        if (int16(mapHeight) <= posY(neighbourPos)) {
            return;
        }
        drawNeighbourOccupants(this, neighbourPos, tileDrawer, x, y, animate, (a, b) => a.dx < b.dx && a.dy > b.dy);
    }

    // Original: sub_4392f0 at 0x4392f0
    /**
     * Removes occupant from the list, then inserts it at the front (LIST_INSERT.FRONT).
     *
     * A static occupant only goes into a CCityBlock's list (see occupants).
     */
    addOccupant(occupant: CMapObject) {
        const list = this.occupants as CObList<CMapObject>;
        list.removeAll(occupant);
        list.insert(LIST_INSERT.FRONT, occupant);
    }

    // Original: sub_439320 at 0x439320
    /** Removes occupant from the occupant list and re-inserts it at the back (LIST_INSERT.BACK). */
    moveOccupantToBack(occupant: CCharacter) {
        const list = this.occupants;
        list.removeAll(occupant);
        list.insert(LIST_INSERT.BACK, occupant);
    }

    // Original: sub_439350 at 0x439350
    /** Removes occupant from the occupant list with removeAll, which skips the entry after a removed head (CList). */
    removeOccupant(occupant: CMapObject) {
        const list = this.occupants as CObList<CMapObject>;
        list.removeAll(occupant);
    }

    // Original: sub_439370 at 0x439370
    /**
     * Income of a business-table entry, scaled by condition, district and the owner's kind multiplier (0 default).
     *
     * Shares its vtable slot with the mobiles' getDrawOffset, which draw() calls on occupants.
     */
    computeIncomeForType(businessType: number) {
        return 0;
    }

    // Original: sub_439380 at 0x439380
    /** While selected, draws MAP_SPRITE.SELECTION_MARKER at selectionMarkerFrame and steps it toward the last frame. */
    drawSelectionMarker(tileDrawer: CTileSet, x: number, y: number, unused: number) {
        if (this.selected === 0) {
            return;
        }
        tileDrawer.drawSprite(MAP_SPRITE.SELECTION_MARKER, x, y, this.selectionMarkerFrame);
        const lastFrame = (tileDrawer.getTileFrameCount(MAP_SPRITE.SELECTION_MARKER) - 1) | 0;
        if (lastFrame > this.selectionMarkerFrame) {
            this.selectionMarkerFrame = (this.selectionMarkerFrame + 1) | 0;
        }
    }

    // Original: sub_4393c6 at 0x4393c6
    /**
     * Fills the 31*31 visibility grid G.staticObjectVisionGrid around this object's cell, then for every visible map
     * cell in the square marks the cell object and its first occupant as seen and updates their relation.
     */
    scanSurroundings(): void {
        const visionRadius = this.getVisionRadius();
        const radius = int16(visionRadius);
        this.world.computeVisibilityArea(G.staticObjectVisionGrid, this.cellPos, visionRadius);
        const cellX = posX(this.cellPos);
        // only the low 16 bits
        let scanX = int16(cellX - radius);
        if ((cellX + radius) < scanX) {
            return;
        }
        let endX;
        do {
            const cellY = posY(this.cellPos);
            // low 16 bits only
            let scanY = int16(cellY - radius);
            if ((cellY + radius) >= scanY) {
                do {
                    // truncated to 16 bits
                    const gridX = int16(scanX - posX(this.cellPos) + radius);
                    const gridY = int16(scanY - posY(this.cellPos) + radius);
                    if (this.world.isCellInMapBounds(packPos(scanX, scanY))) {
                        // The original does no bounds check on this index; cbyte throws if it falls outside the
                        // 964-byte buffer.
                        const idx = ((2 * radius + 1) * gridY) + gridX;
                        if (cbyte(G.staticObjectVisionGrid, idx) !== 0) {
                            const cellObj = this.world.getStaticObjectAt(packPos(scanX, scanY));
                            cellObj.markSeen();
                            cellObj.updateRelation();
                            const occupant = cellObj.getFirstOccupant();
                            if (occupant !== 0) {
                                occupant.markSeen();
                                occupant.updateRelation();
                            }
                        }
                    }
                    scanY = int16(scanY + 1);
                } while ((posY(this.cellPos) + radius) >= scanY);
            }
            scanX = int16(scanX + 1);
            endX = posX(this.cellPos) + radius;
        } while (endX >= scanX);
    }

    // Original: sub_439550 at 0x439550
    /**
     * Counts occupants in the child list that are alive.
     *
     * The original increments the counter as a 16-bit value.
     */
    countLiveOccupants() {
        let count = 0;
        const list = this.occupants;
        let occupant = list.seek(LIST_OP.FIRST, 0);
        if (occupant === 0) {
            return count;
        }
        while (occupant !== 0) {
            if (occupant.isAlive()) {
                count = count + 1;
            }
            occupant = list.seek(LIST_OP.NEXT, 0);
        }
        return count;
    }

    // Original: sub_4395a0 at 0x4395a0
    /** District class of the containing block (the block type's BLOCK_TYPES districtClass). */
    getDistrictClass() {
        const parent = this.parentBlock as CCityBlock;
        return parent.getDistrictClass();
    }

    // Original: sub_402870 at 0x402870
    getPlacementKind(): number {
        return PLACEMENT_KIND.STATIC;
    }

    // Original: sub_4029c0 at 0x4029c0
    isStaticObject(): 0 | 1 {
        return 1;
    }

}

