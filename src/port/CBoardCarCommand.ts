// CBoardCarCommand — vtable 0x485514, base CUnitOrderCommand 0x483a60, size 0x60, factory id 0x26
// (ControlsCommands.md §3.8). No own fields (size 0x60 = CUnitOrderCommand). Execute (+0x2c) is the inherited
// sub_428500; its own slot +0x88 (sub_42ed10) reads only +0x28 (actor).
// <imports>
import { uint16 } from "../runtime/mem.js";
import { CMovementCommand, CUnitOrderCommand, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x485514
export class CBoardCarCommand extends CUnitOrderCommand {
    // Original: sub_42ed10 at 0x42ed10
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x42ede8), no stack slots.
    // only dereferenced: actor (+0x28) below
    // Actor slots: CCharacter/CCadillac +0x12c = sub_424120 (returns +0x28 host, plain `ret`); the host's +0x88 =
    // sub_402980 (&embedded CObList) for buildings; CObList slot +0 = sub_4169b0 (ecx, s0, s1), ret 8.
    finishCommand() {
      const mover = this.actor;
      if (mover) {
        if (mover.isAlive()) {
          let obj = this.actor.getHostObject();
          if (obj.getKind() !== 5) {
            obj = this.actor.getHostObject();
            const occupants = obj.getOccupantList();
            if (occupants) {
              let boarded = 0;
              obj = occupants.seek(4, boarded);
              if (obj) {
                do {
                  if (obj.getKind() === 5) {
                    if (obj.getUnitType() === 5) {
                      // Slot +0x1fc exists only in the CCadillac vtable 0x48563c (sub_42ee90, ret 4); +0x18c is
                      // sub_42fac0 = unit type (+0xb0). Only CCadillac reaches here: of the vtables with a slot +0x18c
                      //, slot +0 returns 5 only for CCharacter / CCadillac (sub_42f9f0 @0x42f9f3: mov eax, 5;
                      // CFootprintObject / CBlockBase / CCityBlock return 3, CBusinessBuilding 0), and a CCharacter's +0xb0
                      // is the type its ctor sub_42a150 stores @0x42a2a6 (the other +0xb0 stores, 0x420cf2 CBusinessBuilding
                      // ctor, 0x45eca3 = 1, 0x45eef6 net peer, 0x466e3a = 3, byte 0/1 @0x449c11 / 0x44f813, never make it 5),
                      // which is never 5 at the nine non-CCadillac call sites (0x4041b1 / 0x4044ec: 0;
                      // 1; 0x41fcc7 / 0x420097: 7; 0x467fb6: 2; 0x427609 only when the type != 5 by
                      // 0x4275c8; 0x4675da only when the word != 5 by 0x46758a); CCadillac's ctor passes 5 (0x42edfa).
                      if (obj.boardPassenger(this.actor)) {
                        boarded = 1;
                      }
                    }
                  }
                  obj = occupants.seek(5, 0);
                  if (!obj) {
                    break;
                  }
                } while (boarded === 0);
              }
            }
          }
        }
      }
      return super.finishCommand();
    }

    // Original: sub_42fc90 at 0x42fc90
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId() {
      return 0x26;
    }

    // Original: sub_42fca0 at 0x42fca0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42fcd6).
    destroyCommand(flags: any) {
      if (this) {
        setClass(this, CBoardCarCommand);
        setClass(this, CUnitOrderCommand);
        setClass(this, CMovementCommand);               // CMovementCommand, inlined
        this.destructCommand();                      // CCommand dtor
        if (flags & 1) {
          crtOperatorDelete(this);
        }
      }
      return this;
    }

    // Original: sub_42fc30 at 0x42fc30
    // ctor: thiscall (this, world, target, actor, mode), ret 0x10 (0x42fc53).
    /** Constructor (CBoardCarCommand). */
    initBoardCarCommand(world: any, target: any, actor: any, mode: any): any {
      // CUnitOrderCommand ctor, ret 0x10
      this.initUnitOrderCommand(world, target, actor, mode);
      setClass(this, CBoardCarCommand);
      return this;
    }

    // Original: sub_430430 at 0x430430
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430447).
    /** Default constructor (CBoardCarCommand). */
    initBoardCarCommandDefault(): any {
      this.initUnitOrderCommandDefault();                        // CUnitOrderCommand default ctor
      setClass(this, CBoardCarCommand);
      return this;
    }
}

