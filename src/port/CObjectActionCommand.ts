// Command that sends a notification code to one object on behalf of the issuing player. Extends CCommand and adds
// no fields: the target object id is targetIds[0] and the notification code is params[0].
// Original: vtable 0x483af4, size 0x28, factory id 0x18.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
import type { CGameObject, CMapObject, CWorld } from "./classes.ts";
// </imports>

// vtable 0x483af4
export class CObjectActionCommand extends CCommand {
    // Original: sub_428793 at 0x428793
    // Execute. The event code is never read.
    onTimerEvent(eventCode: number) {
      const object = this.world.getObjectById(this.targetId(0)) as CMapObject | 0;
      if (!object) {
        return 1;
      }
      const player = this.getIssuingPlayer();
      object.handleNotification(this.param(0), player);
      this.finishCommand();
      return 1;
    }

    // Original: sub_4287e4 at 0x4287e4
    onBeforeIssue() {
      return; // the original returns a stale, unset value
    }

    // Original: sub_429950 at 0x429950
    // Returns the factory type id.
    getFactoryId() {
      return FACTORY_ID.OBJECT_ACTION;
    }

    // Original: sub_428752 at 0x428752
    /** Constructor (CObjectActionCommand). */
    initObjectActionCommand(world: CWorld, target: CGameObject, notifyCode: number): this {
      this.initCommand(world);                 // base constructor
      setClass(this, CObjectActionCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);              // no actors, one target id, one param
      const id = target.getObjectId();      // 16-bit id
      this.setTargetId(0, id);
      this.setParam(0, (notifyCode << 16) >> 16);
      return this;
    }

    // Original: sub_430340 at 0x430340
    // Used by the command factory.
    /** Default constructor (CObjectActionCommand). */
    initObjectActionCommandDefault(): this {
      this.initCommand(0);                    // base constructor, no world
      setClass(this, CObjectActionCommand);
      return this;
    }
}

