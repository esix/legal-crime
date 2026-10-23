// Base class for everything fixed to one map cell: roads, buildings, empty lots (extends CMapObject). Holds the
// cell position, the list of mobiles in the cell (occupants, a CObList) and the city block it belongs to.
// cellPos is packed: low 16 bits x, high 16 bits y.
// Original: vtable 0x475920, size 0x44.
// <imports>
import { G } from "../runtime/globals.js";
import { cbyte, fieldPtr, highInt16, int16, localRef, pack16 } from "../runtime/mem.js";
import { CMapObject, CObList, setClass } from "./classes.ts";
// </imports>
import type { CTileSet, CCharacter, CCityBlock, CWorld } from "./classes.ts";

export class CStaticObject extends CMapObject {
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
      return list.seek(4, 0);
    }

    // Original: sub_402b90 at 0x402b90
    /** Stores the containing city block. */
    setParentBlock(block: CCityBlock | 0) {
      this.parentBlock = block;
      return block;
    }

    // Original: sub_402bb0 at 0x402bb0
    /** Stub returning 0; never overridden or called. */
    unusedQuery140() {
      return 0;
    }

    // Original: sub_402bc0 at 0x402bc0
    /** Stub returning 0; never overridden or called. */
    unusedQuery144() {
      return 0;
    }

    // Original: sub_402bd0 at 0x402bd0
    /** Empty stub taking one argument; never overridden or called. */
    unusedNotify148(value: any) {
      return; // the original returns a stale value here
    }

    // Original: sub_402be0 at 0x402be0
    /** Empty stub taking one argument; never overridden or called. */
    unusedNotify14c(value: any) {
      return; // the original returns a stale value here
    }

    // Original: sub_402bf0 at 0x402bf0
    /** Stub returning 0; never overridden or called. */
    unusedQuery150() {
      return 0;
    }

    // Original: sub_402c00 at 0x402c00
    /** Structure kind: 0 generic, 1 road, 2 residential, 3 hotel/HQ, 4 business, 5 police. */
    getStructureKind() {
      return 0;
    }

    // Original: sub_402c10 at 0x402c10
    /** Whether a mobile may be placed/enter this cell (roads: no blocking live occupant). */
    canBeEnteredBy(mobile: CCharacter) {
      return 0;
    }

    // Original: sub_402c20 at 0x402c20
    /** Repair cost unit: business price / max HP * 0.5 (0 for others). */
    getRepairCost() {
      return 0;
    }

    // Original: sub_402c30 at 0x402c30
    /** One capture attempt by a unit; returns 1 when done (captured or not capturable). */
    attemptCapture(attacker: any, attemptCount: any) {
      return 1;
    }

    // Original: sub_402c80 at 0x402c80
    /** Constant per-class code: 0 default, 4 residential, 2 hotel/HQ; no known callers. */
    getStructureClass() {
      return 0;
    }

    // Original: sub_402c90 at 0x402c90
    /** Whether the cell does not block line of sight (1 default, 0 for buildings). */
    isSeeThrough() {
      return 1;
    }

    // Original: sub_438bb1 at 0x438bb1
    // Draws this object's sprite, then its first occupant's.
    drawSprite(tileDrawer: any, x: any, y: any) {
      let result = this.isVisible();
      if (result === 0) {
        return result;
      }
      const list = this.occupants;
      const occupant = list.seek(4, 0);
      const spriteId = this.getSpriteId();
      result = tileDrawer.drawSprite(int16(spriteId), x, y, -1);
      if (occupant === 0) {
        return result;
      }
      result = occupant.isVisible();
      if (result === 0) {
        return result;
      }
      const ax2 = occupant.getSpriteId();
      result = tileDrawer.drawSprite(int16(ax2), x, y, -1);
      return result;
    }

    // Original: sub_438c20 at 0x438c20
    // Draws the cell: the block's ground sprite, fog-of-war sprites for kind-2 cells, then the mobiles of this
    // cell and of the four neighbouring cells that overlap it. blockSpriteArg is the packed cell position.
    draw(tileDrawer: CTileSet, x: number, y: number, blockSpriteArg: number, animate: number) {
      // Out-params of the occupants' getDrawOffset: (v38, v34) = offset 0, (v30, v2c) = offset 1.
      // UNVERIFIED: the original never initialises them; if an occupant's getDrawOffset does not write them, it
      // compares stale stack contents. 0 is used here as the initial value.
      const v38 = localRef(0);
      const v34 = localRef(0);
      const v30 = localRef(0);
      const v2c = localRef(0);
      let v3c;                               // packed neighbour cell position
      let result, occList, obj, idx, list;
      list = this.occupants;
      let occupant = list.seek(8, 0);
      // The parent is always a CCityBlock here. A missing parent crashes the original; here it throws a TypeError
      // at the same point.
      const parent = this.parentBlock;
      result = parent.getCellSpriteIndex(blockSpriteArg);
      tileDrawer.drawSprite(int16(result), x, y, -1);
      result = this.getKind();
      if (result === 2) {
        result = this.isVisible();
        if (result === 0) {
          tileDrawer.drawSprite(0x49, x, y, -1);
        } else {
          // --- neighbour (x-1, y-1) → sprite 0x9c8 ---
          v3c = pack16(int16(blockSpriteArg) - 1, highInt16(blockSpriteArg) - 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9c8, x, y, -1);
            }
          }
          // --- neighbour (x, y-1) → sprite 0x9c9 ---
          v3c = pack16(int16(blockSpriteArg), highInt16(blockSpriteArg) - 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9c9, x, y, -1);
            }
          }
          // --- neighbour (x+1, y-1) → sprite 0x9ca ---
          v3c = pack16(int16(blockSpriteArg) + 1, highInt16(blockSpriteArg) - 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9ca, x, y, -1);
            }
          }
          // --- neighbour (x+1, y) → sprite 0x9cb ---
          v3c = pack16(int16(blockSpriteArg) + 1, highInt16(blockSpriteArg));
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cb, x, y, -1);
            }
          }
          // --- neighbour (x+1, y+1) → sprite 0x9cc ---
          v3c = pack16(int16(blockSpriteArg) + 1, highInt16(blockSpriteArg) + 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cc, x, y, -1);
            }
          }
          // --- neighbour (x, y+1) → sprite 0x9cd ---
          v3c = pack16(int16(blockSpriteArg), highInt16(blockSpriteArg) + 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cd, x, y, -1);
            }
          }
          // --- neighbour (x-1, y+1) → sprite 0x9ce ---
          v3c = pack16(int16(blockSpriteArg) - 1, highInt16(blockSpriteArg) + 1);
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9ce, x, y, -1);
            }
          }
          // --- neighbour (x-1, y) → sprite 0x9cf ---
          v3c = pack16(int16(blockSpriteArg) - 1, highInt16(blockSpriteArg));
          if (this.world.isCellInMapBounds(v3c)) {
            idx = this.world.getCellObjectId(v3c);
            obj = this.world.getObjectById(idx);
            if (obj.isVisible() === 0) {
              tileDrawer.drawSprite(0x9cf, x, y, -1);
            }
          }
        }
      }
      // dead store, overwritten below
      v3c = pack16(int16(this.cellPos), highInt16(this.cellPos));
      if (occupant !== 0) {
        // --- own occupants: draw those whose two draw offsets coincide ---
        occList = this.occupants;
        do {
          occupant.getDrawOffset(v38, v34, 0);
          occupant.getDrawOffset(v30, v2c, 1);
          if (v38.get() === v30.get() && v34.get() === v2c.get()) {
            occupant.drawMobile(tileDrawer, x, y, animate);
          }
          result = occList.seek(6, 0);
          occupant = result;
        } while (occupant !== 0);
      }
      // --- neighbour cell (x-1, y): children whose v38 < v30 and v34 < v2c ---
      v3c = pack16(int16(this.cellPos) - 1, highInt16(this.cellPos));
      if (int16(v3c) >= 0) {
        idx = this.world.getCellObjectId(v3c);
        obj = this.world.getObjectById(idx);
        occList = obj.getOccupantList();
        result = occList.seek(8, 0);
        occupant = result;
        if (occupant !== 0) {
          do {
            occupant.getDrawOffset(v38, v34, 0);
            occupant.getDrawOffset(v30, v2c, 1);
            if (v38.get() < v30.get() && v34.get() < v2c.get()) {
              occupant.drawMobile(tileDrawer, x, y, animate);
            }
            result = occList.seek(6, 0);
            occupant = result;
          } while (occupant !== 0);
        }
      }
      // --- neighbour cell (x, y-1): children whose v38 > v30 and v34 < v2c ---
      v3c = pack16(int16(this.cellPos), highInt16(this.cellPos) - 1);
      if (highInt16(v3c) >= 0) {
        idx = this.world.getCellObjectId(v3c);
        obj = this.world.getObjectById(idx);
        occList = obj.getOccupantList();
        result = occList.seek(8, 0);
        occupant = result;
        if (occupant !== 0) {
          do {
            occupant.getDrawOffset(v38, v34, 0);
            occupant.getDrawOffset(v30, v2c, 1);
            if (v38.get() > v30.get() && v34.get() < v2c.get()) {
              occupant.drawMobile(tileDrawer, x, y, animate);
            }
            result = occList.seek(6, 0);
            occupant = result;
          } while (occupant !== 0);
        }
      }
      // --- neighbour cell (x+1, y): children whose v38 > v30 and v34 > v2c ---
      v3c = pack16(int16(this.cellPos) + 1, highInt16(this.cellPos));
      result = this.world.getMapWidth();
      if (int16(result) > int16(v3c)) {
        idx = this.world.getCellObjectId(v3c);
        obj = this.world.getObjectById(idx);
        occList = obj.getOccupantList();
        result = occList.seek(8, 0);
        occupant = result;
        if (occupant !== 0) {
          do {
            occupant.getDrawOffset(v38, v34, 0);
            occupant.getDrawOffset(v30, v2c, 1);
            if (v38.get() > v30.get() && v34.get() > v2c.get()) {
              occupant.drawMobile(tileDrawer, x, y, animate);
            }
            result = occList.seek(6, 0);
            occupant = result;
          } while (occupant !== 0);
        }
      }
      // --- neighbour cell (x, y+1): children whose v38 < v30 and v34 > v2c ---
      v3c = pack16(int16(this.cellPos), highInt16(this.cellPos) + 1);
      result = this.world.getMapHeight();
      if (!(int16(result) > highInt16(v3c))) {
        // UNVERIFIED: the original returns only the low 16 bits of getMapHeight here (upper half garbage).
        // Callers ignore the result.
        return result;
      }
      idx = this.world.getCellObjectId(v3c);
      obj = this.world.getObjectById(idx);
      occList = obj.getOccupantList();
      result = occList.seek(8, 0);
      occupant = result;
      if (occupant !== 0) {
        do {
          occupant.getDrawOffset(v38, v34, 0);
          occupant.getDrawOffset(v30, v2c, 1);
          if (v38.get() < v30.get() && v34.get() > v2c.get()) {
            occupant.drawMobile(tileDrawer, x, y, animate);
          }
          result = occList.seek(6, 0);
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
      return list.insert(4, occupant);
    }

    // Original: sub_439320 at 0x439320
    /** Removes occupant from the child list and re-inserts it at the back (mode 8). */
    moveOccupantToBack(occupant: CCharacter) {
      const list = this.occupants;
      list.removeAll(occupant);
      return list.insert(8, occupant);
    }

    // Original: sub_439350 at 0x439350
    removeOccupant(occupant: CMapObject) {
      const list = this.occupants;
      return list.removeAll(occupant);
    }

    // Original: sub_439370 at 0x439370
    // Shares its vtable slot with the mobiles' getDrawOffset; draw() calls it on occupants with three arguments.
    /** Income of a business-table entry, scaled by condition, district and owner bonuses (0 default). */
    computeIncomeForType(businessType: any) {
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
    // Fills the 31*31 visibility grid G.data_4a14b4 around this object's cell, then for every visible map cell in
    // the square marks the cell object and its first occupant as seen and updates their relation.
    scanSurroundings() {
      const visionRadius = this.getVisionRadius();
      const radius = int16(visionRadius);
      this.world.computeVisibilityArea(G.data_4a14b4, this.cellPos, visionRadius);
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
              if (cbyte(G.data_4a14b4, idx) !== 0) {
                const w = this.world;
                const objectId = w.getCellObjectId(pack16(scanX, scanY));
                const w2 = this.world;
                const cellObj = w2.getObjectById(objectId);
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
      let occupant = list.seek(4, count);
      if (occupant === 0) {
        return count;
      }
      const occupantList = this.occupants;
      do {
        if (occupant.isAlive() !== 0) {
          count = (count & 0xffff0000) | ((count + 1) & 0xffff);  // 16-bit; the upper half stays 0
        }
        occupant = occupantList.seek(5, 0);
      } while (occupant !== 0);
      return count;
    }

    // Original: sub_4395a0 at 0x4395a0
    // Forwards to the parent block.
    /** District class of the containing block (block table +8); statics forward to parent. */
    getDistrictClass() {
      const parent = this.parentBlock;
      return parent.getDistrictClass();
    }

    // Original: sub_402870 at 0x402870
    getPlacementKind() {
      return 1;
    }

    // Original: sub_4029c0 at 0x4029c0
    isStaticObject() {
      return 1;
    }

    // Original: sub_4027e0 at 0x4027e0
    /** Constructor (CStaticObject). */
    initStaticObject(world: CWorld, packedPos: number): any {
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
    initStaticObjectDefault(): any {
      this.initMapObjectDefault();
      // CList init
      this.occupants.field_0x4.initList();
      setClass(this.occupants, CObList);
      setClass(this, CStaticObject);
      this.lastSeenTime = -1000;
      return this;
    }

}

