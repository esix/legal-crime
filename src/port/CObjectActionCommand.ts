// Command that sends a notification code to one object on behalf of the issuing player. Extends CCommand and adds
// no fields: the target object id is targetIds[0] and the notification code is params[0].
// Original: vtable 0x483af4, size 0x28, factory id 0x18.
// <imports>
import { CCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x483af4
export class CObjectActionCommand extends CCommand {
    // Original: sub_428793 at 0x428793
    // Execute. The event code is never read.
    onTimerEvent(eventCode: any) {
      const object = this.world.getObjectById(this.targetIds[0]);
      if (!object) {
        return 1;
      }
      const player = this.getIssuingPlayer();
      object.handleNotification(this.params[0], player);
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
      return 0x18;
    }

    // Original: sub_429960 at 0x429960
    // Deleting destructor.
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CObjectActionCommand);
        this.destructCommand();                     // base destructor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_428752 at 0x428752
    /** Constructor (CObjectActionCommand). */
    initObjectActionCommand(world: any, target: any, notifyCode: any): any {
      this.initCommand(world);                 // base constructor
      setClass(this, CObjectActionCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);              // no actors, one target id, one param
      const id = target.getObjectId();      // 16-bit id
      this.targetIds[0] = (id << 16) >> 16;
      this.params[0] = (notifyCode << 16) >> 16;
      return this;
    }

    // Original: sub_430340 at 0x430340
    // Used by the command factory.
    /** Default constructor (CObjectActionCommand). */
    initObjectActionCommandDefault(): any {
      this.initCommand(0);                    // base constructor, no world
      setClass(this, CObjectActionCommand);
      return this;
    }
}

