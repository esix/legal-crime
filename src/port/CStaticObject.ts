// Base class for everything fixed to one map cell: roads, buildings, empty lots (extends CMapObject). Holds the
// cell position, the list of mobiles in the cell (occupants, a CObList) and the city block it belongs to.
// cellPos is packed: low 16 bits x, high 16 bits y.
// Original: vtable 0x475920, size 0x44.
// <imports>
import { G } from "../runtime/globals.ts";
import { cbyte, fieldPtr, highInt16, int16, pack16 } from "../runtime/mem.ts";
import { CMapObject, CObList, setClass } from "./classes.ts";
import { KIND, LIST_INSERT, LIST_OP, PLACEMENT_KIND, STRUCTURE_KIND } from "./ids.ts";
// </imports>
import type { CCharacter, CCityBlock, CMobileObject, CTileSet, CWorld } from "./classes.ts";

export abstract class CStaticObject extends CMapObject {
    declare cellPos: number;            // packed x | y << 16
    declare occupants: CObList;         // the mobiles in the cell
    declare parentBlock: CCityBlock | 0;

    // Pure virtual in the original (null vtable slot 25).
    abstract getFootprintSize(): number;

    // Original: sub_402910 at 0x402910
    getPosition() {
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
      return block;
    }

    // Original: sub_402c00 at 0x402c00
    /** Structure kind: 0 generic, 1 road, 2 residential, 3 hotel/HQ, 4 business, 5 police. */
    getStructureKind(): number {
      return STRUCTURE_KIND.OTHER;
    }

    // Original: sub_402c10 at 0x402c10
    /** Whether a mobile may be placed/enter this cell (roads: no blocking live occupant). */
    canBeEnteredBy(mobile: CMobileObject) {
      return 0;
    }

    // Original: sub_402c20 at 0x402c20
    /** Repair cost unit: business price / max HP * 0.5 (0 for others). */
    getRepairCost() {
      return 0;
    }

    // Original: sub_402c30 at 0x402c30
    /** One capture attempt by a unit; returns 1 when done (captured or not capturable). */
    attemptCapture(attacker: CCharacter, attemptCount: number) {
      return 1;
    }

    // Original: sub_402c90 at 0x402c90
    /** Whether the cell does not block line of sight (1 default, 0 for buildings). */
    isSeeThrough() {
      return 1;
    }

    // Original: sub_438bb1 at 0x438bb1
    // Draws this object's sprite, then its first occupant's.
    drawSprite(tileDrawer: CTileSet, x: number, y: number) {
      let result = this.isVisible();
      if (result === 0) {
        return result;
      }
      const list = this.occupants;
      const occupant: CMobileObject | 0 = list.seek(LIST_OP.FIRST, 0);
      const spriteId = this.getSpriteId();
      result = tileDrawer.drawSprite(int16(spriteId), x, y, -1);
      if (occupant === 0) {
        return result;
      }
      result = occupant.isVisible();
      if (result === 0) {
        return result;
      }
      const occupantSpriteId = occupant.getSpriteId();
      result = tileDrawer.drawSprite(int16(occupantSpriteId), x, y, -1);
      return result;
    }

    // Original: sub_438c20 at 0x438c20
    // Draws the cell: the block's ground sprite, fog-of-war sprites for kind-2 cells, then the mobiles of this
    // cell and of the four neighbouring cells that overlap it. blockSpriteArg is the packed cell position.
    draw(tileDrawer: CTileSet, x: number, y: number, blockSpriteArg: number, animate: number) {
      // Each occupant is compared by its draw offsets with flag 0 (a) and flag 1 (b).
      let neighbourPos: number;              // packed neighbour cell position
      let result: any;                       // the last call's result, which is returned
      let occupantList: CObList;
      let cellObj: CStaticObject;
      let objectId: number;
      const list = this.occupants;
      let occupant: CMobileObject | 0 = list.seek(LIST_OP.LAST, 0);
      // The parent is always a CCityBlock here. A missing parent crashes the original; here it throws a TypeError
      // at the same point.
      const parent = this.parentBlock as CCityBlock;
      result = parent.getCellSpriteIndex(blockSpriteArg);
      tileDrawer.drawSprite(int16(result), x, y, -1);
      result = this.getKind();
      if (result === KIND.ROAD) {
        result = this.isVisible();
        if (result === 0) {
          tileDrawer.drawSprite(0x49, x, y, -1);
        } else {
          // --- neighbour (x-1, y-1) → sprite 0x9c8 ---
          neighbourPos = pack16(int16(blockSpriteArg) - 1, highInt16(blockSpriteArg) - 1);
          if (this.world.isCellInMapBounds(neighbourPos)) {
            objectId = this.world.getCellObjectId(neighbourPos);
            cellObj = this.world.getObjectById(objectId) as CStaticObject;
            if (cellObj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9c8, x, y, -1);
            }
          }
          // --- neighbour (x, y-1) → sprite 0x9c9 ---
          neighbourPos = pack16(int16(blockSpriteArg), highInt16(blockSpriteArg) - 1);
          if (this.world.isCellInMapBounds(neighbourPos)) {
            objectId = this.world.getCellObjectId(neighbourPos);
            cellObj = this.world.getObjectById(objectId) as CStaticObject;
            if (cellObj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9c9, x, y, -1);
            }
          }
          // --- neighbour (x+1, y-1) → sprite 0x9ca ---
          neighbourPos = pack16(int16(blockSpriteArg) + 1, highInt16(blockSpriteArg) - 1);
          if (this.world.isCellInMapBounds(neighbourPos)) {
            objectId = this.world.getCellObjectId(neighbourPos);
            cellObj = this.world.getObjectById(objectId) as CStaticObject;
            if (cellObj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9ca, x, y, -1);
            }
          }
          // --- neighbour (x+1, y) → sprite 0x9cb ---
          neighbourPos = pack16(int16(blockSpriteArg) + 1, highInt16(blockSpriteArg));
          if (this.world.isCellInMapBounds(neighbourPos)) {
            objectId = this.world.getCellObjectId(neighbourPos);
            cellObj = this.world.getObjectById(objectId) as CStaticObject;
            if (cellObj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cb, x, y, -1);
            }
          }
          // --- neighbour (x+1, y+1) → sprite 0x9cc ---
          neighbourPos = pack16(int16(blockSpriteArg) + 1, highInt16(blockSpriteArg) + 1);
          if (this.world.isCellInMapBounds(neighbourPos)) {
            objectId = this.world.getCellObjectId(neighbourPos);
            cellObj = this.world.getObjectById(objectId) as CStaticObject;
            if (cellObj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cc, x, y, -1);
            }
          }
          // --- neighbour (x, y+1) → sprite 0x9cd ---
          neighbourPos = pack16(int16(blockSpriteArg), highInt16(blockSpriteArg) + 1);
          if (this.world.isCellInMapBounds(neighbourPos)) {
            objectId = this.world.getCellObjectId(neighbourPos);
            cellObj = this.world.getObjectById(objectId) as CStaticObject;
            if (cellObj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cd, x, y, -1);
            }
          }
          // --- neighbour (x-1, y+1) → sprite 0x9ce ---
          neighbourPos = pack16(int16(blockSpriteArg) - 1, highInt16(blockSpriteArg) + 1);
          if (this.world.isCellInMapBounds(neighbourPos)) {
            objectId = this.world.getCellObjectId(neighbourPos);
            cellObj = this.world.getObjectById(objectId) as CStaticObject;
            if (cellObj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9ce, x, y, -1);
            }
          }
          // --- neighbour (x-1, y) → sprite 0x9cf ---
          neighbourPos = pack16(int16(blockSpriteArg) - 1, highInt16(blockSpriteArg));
          if (this.world.isCellInMapBounds(neighbourPos)) {
            objectId = this.world.getCellObjectId(neighbourPos);
            cellObj = this.world.getObjectById(objectId) as CStaticObject;
            if (cellObj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cf, x, y, -1);
            }
          }
        }
      }
      if (occupant !== 0) {
        // --- own occupants: draw those whose two draw offsets coincide ---
        occupantList = this.occupants;
        do {
          const a = occupant.getDrawOffset(0);
          const b = occupant.getDrawOffset(1);
          if (a.dx === b.dx && a.dy === b.dy) {
            occupant.drawMobile(tileDrawer, x, y, animate);
          }
          result = occupantList.seek(LIST_OP.PREV, 0);
          occupant = result;
        } while (occupant !== 0);
      }
      // --- neighbour cell (x-1, y): children whose a.dx < b.dx and a.dy < b.dy ---
      neighbourPos = pack16(int16(this.cellPos) - 1, highInt16(this.cellPos));
      if (int16(neighbourPos) >= 0) {
        objectId = this.world.getCellObjectId(neighbourPos);
        cellObj = this.world.getObjectById(objectId) as CStaticObject;
        occupantList = cellObj.getOccupantList();
        result = occupantList.seek(LIST_OP.LAST, 0);
        occupant = result;
        if (occupant !== 0) {
          do {
            const a = occupant.getDrawOffset(0);
            const b = occupant.getDrawOffset(1);
            if (a.dx < b.dx && a.dy < b.dy) {
              occupant.drawMobile(tileDrawer, x, y, animate);
            }
            result = occupantList.seek(LIST_OP.PREV, 0);
            occupant = result;
          } while (occupant !== 0);
        }
      }
      // --- neighbour cell (x, y-1): children whose a.dx > b.dx and a.dy < b.dy ---
      neighbourPos = pack16(int16(this.cellPos), highInt16(this.cellPos) - 1);
      if (highInt16(neighbourPos) >= 0) {
        objectId = this.world.getCellObjectId(neighbourPos);
        cellObj = this.world.getObjectById(objectId) as CStaticObject;
        occupantList = cellObj.getOccupantList();
        result = occupantList.seek(LIST_OP.LAST, 0);
        occupant = result;
        if (occupant !== 0) {
          do {
            const a = occupant.getDrawOffset(0);
            const b = occupant.getDrawOffset(1);
            if (a.dx > b.dx && a.dy < b.dy) {
              occupant.drawMobile(tileDrawer, x, y, animate);
            }
            result = occupantList.seek(LIST_OP.PREV, 0);
            occupant = result;
          } while (occupant !== 0);
        }
      }
      // --- neighbour cell (x+1, y): children whose a.dx > b.dx and a.dy > b.dy ---
      neighbourPos = pack16(int16(this.cellPos) + 1, highInt16(this.cellPos));
      result = this.world.getMapWidth();
      if (int16(result) > int16(neighbourPos)) {
        objectId = this.world.getCellObjectId(neighbourPos);
        cellObj = this.world.getObjectById(objectId) as CStaticObject;
        occupantList = cellObj.getOccupantList();
        result = occupantList.seek(LIST_OP.LAST, 0);
        occupant = result;
        if (occupant !== 0) {
          do {
            const a = occupant.getDrawOffset(0);
            const b = occupant.getDrawOffset(1);
            if (a.dx > b.dx && a.dy > b.dy) {
              occupant.drawMobile(tileDrawer, x, y, animate);
            }
            result = occupantList.seek(LIST_OP.PREV, 0);
            occupant = result;
          } while (occupant !== 0);
        }
      }
      // --- neighbour cell (x, y+1): children whose a.dx < b.dx and a.dy > b.dy ---
      neighbourPos = pack16(int16(this.cellPos), highInt16(this.cellPos) + 1);
      result = this.world.getMapHeight();
      if (!(int16(result) > highInt16(neighbourPos))) {
        // UNVERIFIED: the original returns only the low 16 bits of getMapHeight here (upper half garbage).
        // Callers ignore the result.
        return result;
      }
      objectId = this.world.getCellObjectId(neighbourPos);
      cellObj = this.world.getObjectById(objectId) as CStaticObject;
      occupantList = cellObj.getOccupantList();
      result = occupantList.seek(LIST_OP.LAST, 0);
      occupant = result;
      if (occupant !== 0) {
        do {
          const a = occupant.getDrawOffset(0);
          const b = occupant.getDrawOffset(1);
          if (a.dx < b.dx && a.dy > b.dy) {
            occupant.drawMobile(tileDrawer, x, y, animate);
          }
          result = occupantList.seek(LIST_OP.PREV, 0);
          occupant = result;
        } while (occupant !== 0);
      }
      return result;
    }

    // Original: sub_4392f0 at 0x4392f0
    // Removes occupant from the list, then inserts it at the front (mode 4).
    addOccupant(occupant: CMapObject) {
      const list = this.occupants;
      list.removeAll(occupant);
      return list.insert(LIST_INSERT.FRONT, occupant);
    }

    // Original: sub_439320 at 0x439320
    /** Removes occupant from the child list and re-inserts it at the back (mode 8). */
    moveOccupantToBack(occupant: CCharacter) {
      const list = this.occupants;
      list.removeAll(occupant);
      return list.insert(LIST_INSERT.BACK, occupant);
    }

    // Original: sub_439350 at 0x439350
    removeOccupant(occupant: CMapObject) {
      const list = this.occupants;
      return list.removeAll(occupant);
    }

    // Original: sub_439370 at 0x439370
    // Shares its vtable slot with the mobiles' getDrawOffset, which draw() calls on occupants.
    /** Income of a business-table entry, scaled by condition, district and owner bonuses (0 default). */
    computeIncomeForType(businessType: number) {
      return 0;
    }

    // Original: sub_439380 at 0x439380
    drawSelectionMarker(tileDrawer: CTileSet, x: number, y: number, unused: number) {
      if (this.selected === 0) {
        return; // the original returns a stale value here
      }
      tileDrawer.drawSprite(0xad2, x, y, this.selectionMarkerFrame);
      const lastFrame = (tileDrawer.getTileFrameCount(0xad2) - 1) | 0;
      if (lastFrame > this.selectionMarkerFrame) {
        this.selectionMarkerFrame = (this.selectionMarkerFrame + 1) | 0;
      }
      return lastFrame;
    }

    // Original: sub_4393c6 at 0x4393c6
    // Fills the 31*31 visibility grid G.staticObjectVisionGrid around this object's cell, then for every visible map cell in
    // the square marks the cell object and its first occupant as seen and updates their relation.
    scanSurroundings() {
      const visionRadius = this.getVisionRadius();
      const radius = int16(visionRadius);
      this.world.computeVisibilityArea(G.staticObjectVisionGrid, this.cellPos, visionRadius);
      const cellX = int16(this.cellPos);
      // only the low 16 bits
      let scanX = int16(cellX - radius);
      if ((cellX + radius) < scanX) {
        // the original returns a pointer to cellPos here
        return fieldPtr(this, 0x28);
      }
      let endX;
      do {
        const cellY = highInt16(this.cellPos);
        // low 16 bits only
        let scanY = int16(cellY - radius);
        if ((cellY + radius) >= scanY) {
          do {
            // truncated to 16 bits
            const gridX = int16(scanX - this.cellPos + radius);
            const gridY = int16(scanY - highInt16(this.cellPos) + radius);
            if (this.world.isCellInMapBounds(pack16(scanX, scanY)) !== 0) {
              // The original does no bounds check on this index; cbyte throws if it falls outside the 964-byte buffer.
              const idx = ((2 * radius + 1) * gridY) + gridX;
              if (cbyte(G.staticObjectVisionGrid, idx) !== 0) {
                const objectId = this.world.getCellObjectId(pack16(scanX, scanY));
                const cellObj = this.world.getObjectById(objectId) as CStaticObject;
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
          } while ((highInt16(this.cellPos) + radius) >= scanY);
        }
        scanX = int16(scanX + 1);
        endX = int16(this.cellPos) + radius;
      } while (endX >= scanX);
      return endX;
    }

    // Original: sub_439550 at 0x439550
    // The counter is incremented as a 16-bit value.
    /** Counts occupants in the child list that are alive. */
    countLiveOccupants() {
      let count = 0;
      const list = this.occupants;
      let occupant: CMobileObject | 0 = list.seek(LIST_OP.FIRST, count);
      if (occupant === 0) {
        return count;
      }
      do {
        if (occupant.isAlive() !== 0) {
          count = (count & 0xffff0000) | ((count + 1) & 0xffff);  // 16-bit; the upper half stays 0
        }
        occupant = list.seek(LIST_OP.NEXT, 0);
      } while (occupant !== 0);
      return count;
    }

    // Original: sub_4395a0 at 0x4395a0
    // Forwards to the parent block.
    /** District class of the containing block (block table +8); statics forward to parent. */
    getDistrictClass() {
      const parent = this.parentBlock as CCityBlock;
      return parent.getDistrictClass();
    }

    // Original: sub_402870 at 0x402870
    getPlacementKind(): number {
      return PLACEMENT_KIND.STATIC;
    }

    // Original: sub_4029c0 at 0x4029c0
    isStaticObject() {
      return 1;
    }

    // Original: sub_4027e0 at 0x4027e0
    /** Constructor (CStaticObject). */
    initStaticObject(world: CWorld, packedPos: number): this {
      this.initMapObject(world);
      this.cellPos = packedPos | 0;
      // CList init of the embedded CObList
      this.occupants.items.initList();
      setClass(this.occupants, CObList);
      this.parentBlock = 0;
      setClass(this, CStaticObject);
      this.hitPoints = 1;
      this.lastSeenTime = -1000;
      return this;
    }

    // Original: sub_430220 at 0x430220
    // Used for deserialisation. Does not set cellPos / parentBlock and leaves hitPoints at 0.
    /** Default constructor (CStaticObject). */
    initStaticObjectDefault(): this {
      this.initMapObjectDefault();
      // CList init
      this.occupants.items.initList();
      setClass(this.occupants, CObList);
      setClass(this, CStaticObject);
      this.lastSeenTime = -1000;
      return this;
    }

}

