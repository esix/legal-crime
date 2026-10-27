// Command that sets a player's relation (alliance) towards another player, a CCommand with factory id 0x25.
// No fields of its own; the target object id is in targetIds[0] and the relation in params[0].
// Original: vtable 0x485af0, size 0x28.
// <imports>
import { CCommand, setClass } from "./classes.ts";
// </imports>

// vtable 0x485af0
export class CSetAllianceCommand extends CCommand {
    [key: string]: any;   // fields are not declared yet
    declare world: any;   // untyped here until then
    // Original: sub_430560 at 0x430560
    // Command type id. The original sets only the low byte of the return value.
    getFactoryId() {
      return 0x25;
    }

    // Original: sub_432ae0 at 0x432ae0
    // Execute. eventCode is never read.
    onTimerEvent(eventCode: any) {
      const player = this.getIssuingPlayer();
      const target = this.world.getObjectById(this.targetId(0));
      if (!player || !target || !player.isAlive() || !target.isAlive()) {
        return 1;
      }
      player.setRelation(target, this.param(0));
      return 1;
    }

    // Original: sub_430410 at 0x430410
    // Default constructor used by the command factory.
    /** Default constructor (CSetAllianceCommand). */
    initSetAllianceCommandDefault(): any {
      this.initCommand(0);                     // CCommand ctor(world = 0)
      setClass(this, CSetAllianceCommand);
      return this;
    }

    // Original: sub_432aa0 at 0x432aa0
    /** Constructor (CSetAllianceCommand). */
    initSetAllianceCommand(world: any, object: any, relation: any): any {
      this.initCommand(world);                  // CCommand ctor(world)
      setClass(this, CSetAllianceCommand);
      CCommand.prototype.allocArgLists.call(this, 0, 1, 1);               // n14=0, n18=1, n1c=1
      const id = object.getObjectId();
      this.setTargetId(0, id);
      this.setParam(0, relation);
      return this;
    }
}

