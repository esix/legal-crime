// A police station building: spawns two cops and directs their patrol and pursuit orders. Base CStaticObject.
// Original: vtable 0x47cc3c, size 0x48.
// <imports>
import { G } from "../runtime/globals.js";
import { highInt16, int16, pack16, ugt, ult } from "../runtime/mem.js";
import { clearGameHudButton } from "./app.js";
import { CCop, CCopMoveCommand, CPtr, CStaticObject, randomBelow, setClass } from "./classes.ts";
// </imports>
import type { CTileSet, CWorld } from "./classes.ts";

// Jump table of the patrol destination switch (code addresses of the case blocks), indexed by direction 0..3.
const PATROL_DIRECTION_JUMP_TABLE = [0x429e63, 0x429e7e, 0x429ebf, 0x429ed7];

// vtable 0x47cc3c
export class CPoliceStation extends CStaticObject {
    // Original: sub_420a10 at 0x420a10
    getKind() {
      return 0xb;
    }

    // Original: sub_420a20 at 0x420a20
    getDescription() {
      return G.data_4a0cc0.getString(0x21, 0);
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
      return this.world.addToCategoryList(this, 0xd);
    }

    // Original: sub_429c60 at 0x429c60
    // The event code is read as int16.
    onTimerEvent(eventCode: any) {
      if (int16(eventCode) !== 0x3ea) {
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
      this.issueCopOrders(cop1, 4, 0);
      this.issueCopOrders(cop2, 4, 0);
      return 1;
    }

    // Original: sub_429d13 at 0x429d13
    // Police stations have no owner; the argument is unused.
    setOwner(owner: any) {
      this.owner = 0;
      return this;
    }

    // Original: sub_429d30 at 0x429d30
    getSpriteId() {
      return 0xc18;
    }

    // Original: sub_429d40 at 0x429d40
    getTypeName() {
      return G.data_4a0cc0.getString(0x1a, 0);
    }

    // Original: sub_429d53 at 0x429d53
    // shiftHeld is unused.
    drawInfoPanel(surface: any, shiftHeld: any) {
      for (let i = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_429d94 at 0x429d94
    // Empty; commandId is unused.
    issueCommand(commandId: any) {
      return; // the original returns a stale value here
    }

    // Original: sub_429da0 at 0x429da0
    drawSprite(tileDrawer: any, x: any, y: any) {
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
      const p = this.parentBlock;
      const spriteId = p.getCellSpriteIndex(blockSpriteArg, x, y, -1);
      // The parent block of a live police station is always a CCityBlock.
      return tileDrawer.drawSprite(int16(spriteId), x, y, -1);
    }

    // Original: sub_429e02 at 0x429e02
    // The event code is read as int16.
    /** Handles a cop's report event and schedules a new patrol/pursuit order for it. */
    issueCopOrders(cop: any, eventCode: any, target_: any) {
      const code = int16(eventCode);
      if ((code === 4 || code === 6) && int16(this.isCancellingOrder) === 0) {
        // destX / destY are uninitialised stack words in the original, but every jump-table case writes both and
        // randomBelow(4) is always 0..3, so the uninitialised values are never observed.
        let destX = 0;
        let destY = 0;
        let i;
        do {
          const ebx = int16(randomBelow(4));
          if (!ugt(ebx, 3)) {
            const target = PATROL_DIRECTION_JUMP_TABLE[ebx];
            switch (target) {
              case 0x429e63:
                destX = int16(int16(this.cellPos) + -0x19);
                if (destX < 0) {
                  destX = 0;
                }
                // Only the low 16 bits are kept, so this is the y arithmetic truncated to 16 bits.
                destY = int16(randomBelow(0x32) + highInt16(this.cellPos) + 0xffe7);
                break;
              case 0x429e7e:
                destX = int16(int16(this.cellPos) + 0x19);
                if (!(int16(this.world.getMapWidth()) > destX)) {
                  destX = int16(this.world.getMapWidth() + 0xffff);
                }
                // as in the first case
                destY = int16(randomBelow(0x32) + highInt16(this.cellPos) + 0xffe7);
                break;
              case 0x429ebf:
                destY = int16(highInt16(this.cellPos) + -0x19);
                if (destY < 0) {
                  destY = 0;
                }
                // the whole packed position is read, truncated to 16 bits
                destX = int16(randomBelow(0x32) + this.cellPos + 0xffe7);
                break;
              case 0x429ed7:
                destY = int16(highInt16(this.cellPos) + 0x19);
                if (!(int16(this.world.getMapWidth()) > destY)) {
                  destY = int16(this.world.getMapWidth() + 0xffff);
                }
                // as in the previous case
                destX = int16(randomBelow(0x32) + this.cellPos + 0xffe7);
                break;
            }
          }
          // x = lo16, y = hi16
          i = this.world.isCellInMapBounds(pack16(destX, destY));
        } while (!i);
        const destId = this.world.getCellObjectId(pack16(destX, destY));   // one packed slot
        const world = this.world;
        const destObj = world.getObjectById(destId);
        let cmd1 = new CCopMoveCommand().initCopMoveCommand(this.world, destObj, cop);
        const nowPtr1 = new CPtr();      // stack CPtr temporaries
        const timePtr1 = new CPtr();
        const when1 = timePtr1.setValue(this.world.copyGameTimeTo(nowPtr1).getValue()).field_0x0;
        this.world.scheduleEvent(cmd1, 1, when1);
        return;
      }
      if (code === 2) {
        this.isCancellingOrder = 1;
        if (cop.getCurrentCommand()) {
          const ebx = cop.getCurrentCommand();
          ebx.cancelCommand();
        }
        this.isCancellingOrder = 0;
        let cmd2 = new CCopMoveCommand().initCopMoveCommand(this.world, target_, cop);
        const nowPtr2 = new CPtr();
        const timePtr2 = new CPtr();
        const when2 = timePtr2.setValue(this.world.copyGameTimeTo(nowPtr2).getValue()).field_0x0;
        this.world.scheduleEvent(cmd2, 1, when2);
        return;
      }
      if ((code === 3 || code === 1) && int16(this.isCancellingOrder) === 0) {
        let cmd3 = new CCopMoveCommand().initCopMoveCommand(this.world, this, cop);
        const nowPtr3 = new CPtr();
        const timePtr3 = new CPtr();
        const when3 = timePtr3.setValue(this.world.copyGameTimeTo(nowPtr3).getValue()).field_0x0;
        this.world.scheduleEvent(cmd3, 1, when3);
        return;
      }
      if (code === 5) {
        this.isCancellingOrder = 1;
        if (cop.getCurrentCommand()) {
          const ebx = cop.getCurrentCommand();
          ebx.cancelCommand();
        }
        this.isCancellingOrder = 0;
        let cmd4 = new CCopMoveCommand().initCopMoveCommand(this.world, target_, cop);
        const nowPtr4 = new CPtr();
        const timePtr4 = new CPtr();
        const when4 = timePtr4.setValue(this.world.copyGameTimeTo(nowPtr4).getValue()).field_0x0;
        this.world.scheduleEvent(cmd4, 1, when4);
      }
    }

    // Original: sub_42a143 at 0x42a143
    canBeEnteredBy(mobile: any) {
      return 0;
    }

    // Original: sub_420a50 at 0x420a50
    getStructureKind() {
      return 5;
    }

    // Original: sub_420910 at 0x420910
    /** Constructor (CPoliceStation). */
    initPoliceStation(world: CWorld, packedPos: number): any {
      this.initStaticObject(world, packedPos);
      setClass(this, CPoliceStation);
      this.isCancellingOrder = 0;            // int16
      return this;
    }
}
