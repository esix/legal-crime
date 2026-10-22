// CCop.js — CCop (vtable 0x480858, size 0x48; Mobiles.md §3). Batch B_423aa0.
// Strict port of: sub_423aa0, sub_423af1, sub_423b04, sub_423b22, sub_423b40, sub_423c50, sub_423c70,
// sub_423e20, sub_423e61, sub_423e74, sub_423e80, sub_423e90, sub_423fc0, sub_423fe0, sub_424000,
// sub_424020, sub_424030, sub_4240c0, sub_424160.
// Fields (_layouts.json "CCop" + bases CMobileObject / CMapObject / CGameObject): world (+0x8) (CWorld*),
// hitPoints (+0x20) (u16), hostObject (+0x28) (host ptr), mobileCellPos (+0x2c) (packed int16 x @+0x2c / y @+0x2e, G1),
// assignedCommand (+0x3c) (assigned object ptr), policeStation (+0x40) (CPoliceStation*), pursuitState (+0x44) (i32 state).
//
// CCop — extra vtable method (vtable 0x480858). Batch B_extra.
// No PseudoC sub_ file or ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { G } from "../runtime/globals.js";
import { hi16s, lo16s, localRef, pack16 } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32 } from "../runtime/x87.js";
import { CGameObject, CMobileObject, setClass } from "./classes.ts";
import { playGameSound } from "./free_407e51.js";
import { clearGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x480858
export class CCop extends CMobileObject {
    // Original: sub_423af1 at 0x423af1
    // Vtable slot +0x24 of 0x480858; plain `ret` (0x423b03). _abi.json: params [ecx].
    onAddedToWorld(): any {
      return super.onAddedToWorld();
    }

    // Original: sub_423b04 at 0x423b04
    // Vtable slot +0x15c of 0x480858; `ret 4` (0x423b1f). _abi.json: params [ecx (Q1, unread), s0].
    /** Plays police sound 0x1a and triggers the building's raid handler (vt1b0). */
    raidBuilding(building: any): any {
      // cdecl; cleaned by `add esp, 8` at 0x423b1b
      playGameSound(0x1a, 0);
      // call [vt+0x1b0]. The two sub_408a92 slots are still on the stack
      // the known slot +0x1b0 targets (CCharacter/CCadillac sub_42a438, CBusinessBuilding sub_422d82) take no
      // stack params, so they are not passed.
      return building.rerollBusinessType();
    }

    // Original: sub_423b22 at 0x423b22
    // Vtable slot +0x160 of 0x480858; `ret 4` (0x423b3d). _abi.json: params [ecx (Q1, unread), s0].
    /** Plays police sound 0x1b and calls the target's arrest slot (vt1a0). */
    arrestTarget(target: any): any {
      // cdecl; cleaned by `add esp, 8` at 0x423b39
      playGameSound(0x1b, 0);
      // call [vt+0x1a0]. The two sub_408a92 slots are still on the stack
      // (§7a stack-sharing): the top slot is the 0x1b pushed @0x423b27, passed explicitly below.
      // UNVERIFIED: the leftover count depends on the runtime class of arg2. The only caller (sub_423b40
      // @0x423bd4) reaches here when arg2->vt[0x11c] != 0, i.e. CBusinessBuilding (sub_4237b0) or
      // CCharacter/CCadillac (sub_42e454 / sub_42f4e0). CCharacter/CCadillac slot +0x1a0 (sub_42e4c1, params
      // [ecx]) ignores the slot. CBusinessBuilding slot +0x1a0 (sub_420e70, params [ecx, s0], ret 4) takes 0x1b as
      // its float* out-param and stores through it (`fstp dword [ebx]` @0x420e94 / 0x420eab / 0x420ebc): an access
      // violation at address 0x1b, i.e. an original crash path (in JS `ebx.set` on the number throws). Both classes
      // are therefore ported exactly; which one occurs depends on the target of the assignedCommand (+0x3c) command (runtime).
      return target.vt1a0(0x1b);
    }

    // Original: sub_423b40 at 0x423b40
    // Vtable slot +0x9c of 0x480858 (set assigned object); `ret 4` (0x423c15). _abi.json: params [ecx, s0].
    setCurrentCommand(command: any): any {
      if (command === 0) {
        L_423c0a: {
          L_423bf3: {
            const current = this.assignedCommand;
            if (!current) {
              break L_423bf3;
            }
            if ((current.getFactoryId() & 0xff) !== 0x1c) {
              break L_423bf3;
            }
            const target = this.assignedCommand.getTargetObject();
            // [ebp-4]: float local written by the callee before it is read (CCop slot +0x100 = sub_4387f6:
            // `fstp dword [eax]` with eax = [ebp+8] @0x438865..0x438868, returns that pointer).
            const distRef = localRef(0);          // UNVERIFIED: holds the caller's stale eax (`push eax` @0x423b43); never read before the callee writes it
            const distPtr = this.getDistanceTo(distRef, target);
            const st1 = fromDouble(distPtr.get()); // float32 value, exact; §12a
            const st0 = fromInt32(1);
            // compare ST0 = 1.0 with ST1 = value, pop both
            const sw = fcomSW(st0, st1);
            if ((sw & 0x100) !== 0) {           // CF = C0: 1.0 < value, or unordered
              break L_423bf3;
            }
            if (!target.getKind()) {
              if (target.getOwner()) {
                if (target.getIllegalKind()) {
                  this.raidBuilding(target);
                  this.policeStation.issueCopOrders(this, 3, 0);
                  break L_423c0a;
                }
              }
            }
            if (target.getKind() === 0xb) {
              this.pursuitState = 0;
              this.policeStation.issueCopOrders(this, 4, 0);
              break L_423c0a;
            }
            if (!target.isUnderAttack()) {
              break L_423bf3;
            }
            this.arrestTarget(target);
            this.policeStation.issueCopOrders(this, 6, 0);
            this.pursuitState = 0;
            break L_423c0a;
          }
          this.policeStation.issueCopOrders(this, 1, 0);
          this.pursuitState = 0;
        }
      }
      this.assignedCommand = command;
      return command;
    }

    // Original: sub_423c50 at 0x423c50
    // Vtable slot +0x28 of 0x480858; plain `ret` (0x423c6d). _abi.json: params [ecx].
    onRemovedFromWorld(): any {
      CGameObject.prototype.onRemovedFromWorld.call(this);
      const cmd = this.assignedCommand;
      if (!cmd) {
        return cmd;
      }
      return cmd.cancelCommand();
    }

    // Original: sub_423c70 at 0x423c70
    // Vtable slot +0x5c of 0x480858 (scan the 25x25 cells around the cop); plain `ret`. _abi.json: params [ecx].
    // Locals: [ebp-0x20] word = x iterator, [ebp-0x1e] word = y iterator; the dword at [ebp-0x20] (both words)
    // is pushed as one packed position argument (0x423d01, 0x423d13).
    scanSurroundings(): any {
      const state = this.pursuitState;
      if (state === 1) {
        return this;
      }
      if (state === 2) {
        return this;
      }
      const x_1 = lo16s(this.mobileCellPos);
      let cellX: any = lo16s(x_1 - 0xc);
      if (((x_1 + 0xc) | 0) < cellX) {
        return this;
      }
      let cellY: any = 0;                           // [ebp-0x1e], written at 0x423cda before its first use
      let xEnd: any;
      do {
        const y_1 = hi16s(this.mobileCellPos);
        cellY = lo16s(y_1 - 0xc);
        if (!(((y_1 + 0xc) | 0) < cellY)) {
          do {
            if (this.world.isCellInMapBounds(pack16(cellX, cellY))) {
              const objectId = this.world.getCellObjectId(pack16(cellX, cellY));
              const obj = this.world.getObjectById(objectId);
              // this->mobileCellPos (+0x2c)
              if (obj.isDistantFromCell(this.mobileCellPos) &&
                  !obj.getKind() &&
                  obj.getOwner() &&
                  obj.getIllegalKind() &&
                  obj.unusedQuery1b8()) {
                this.policeStation.issueCopOrders(this, 2, obj);
                this.pursuitState = 1;
                return this;
              }
              const occupant = obj.getFirstOccupant();
              if (occupant) {
                if (occupant.isUnderAttack()) {
                  this.policeStation.issueCopOrders(this, 5, occupant);
                  this.pursuitState = 2;
                  playGameSound(0x1b, 0);
                  // ret. UNVERIFIED: eax is whatever sub_408a92 leaves (this, from 0x423d9e, when
                  // G.data_477994 == 0; otherwise sub_41d670's result); sub_408a92 is "returns: none" in _abi.json.
                  return;                       // eax not set: original returns caller's stale eax
                }
              }
            }
            cellY = lo16s(cellY + 1);
          } while (((hi16s(this.mobileCellPos) + 0xc) | 0) >= cellY);
        }
        cellX = lo16s(cellX + 1);
        xEnd = (lo16s(this.mobileCellPos) + 0xc) | 0;
      } while (xEnd >= cellX);
      return xEnd;
    }

    // Original: sub_423e20 at 0x423e20
    // Vtable slot +0x10 of 0x480858; `ret 8` (0x423e5e). _abi.json: params [ecx, s0, s1] (s1 never read).
    drawInfoPanel(surface: any, shiftHeld: any): any {
      let i: any = 0;
      do {
        // not read by sub_437760, _abi.json
        clearGameHudButton(i);
        i = (i + 1) | 0;
      } while ((i >>> 0) < 9);
      // arguments of sub_437780 below
      // CCop slot +0x68 = sub_424030, no stack params
      const spriteId = this.getSpriteId();
      return surface.drawSprite(lo16s(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_423e61 at 0x423e61
    // Vtable slot +0xfc of 0x480858; `ret 4` (0x423e71). _abi.json: params [ecx (Q1, unread), s0 (unread)];
    // returns none.
    onDestroyed(killer: any): any {
      playGameSound(2, 0);
      return;                                   // eax not set: original returns caller's stale eax
    }

    // Original: sub_423e74 at 0x423e74
    // Vtable slot +0x108 of 0x480858; plain `ret`. _abi.json: params [ecx (Q1, unread)].
    getShotsPerAttack(): any {
      return 3;
    }

    // Original: sub_423e80 at 0x423e80
    // Vtable slot +0x164 of 0x480858; plain `ret`. _abi.json: params [ecx (Q1, unread)].
    /** Constant stub returning 5. */
    getCopTypeCode(): any {
      return 5;
    }

    // Original: sub_423e90 at 0x423e90
    // Vtable slot +0x114 of 0x480858; `ret 4` (0x423e99). _abi.json: params [ecx (Q1, unread), s0 (unread)].
    getHitChance(distance: any): any {
      return 0x32;
    }

    // Original: sub_423fc0 at 0x423fc0
    // Vtable slot +0x0 of 0x480858 (GetKind); plain `ret`. _abi.json: params [ecx (Q1, unread)].
    getKind(): any {
      return 0xc;
    }

    // Original: sub_423fe0 at 0x423fe0
    // Vtable slot +0x18 of 0x480858 (GetName); plain `ret`. _abi.json: params [ecx (Q1, unread)].
    getTypeName(): any {
      return G.data_4a0cc0.getString(0x20, 0);
    }

    // Original: sub_424000 at 0x424000
    // Vtable slot +0x60 of 0x480858 (GetPos); plain `ret`. _abi.json: params [ecx].
    getPosition(): any {
      return this.mobileCellPos;
    }

    // Original: sub_424020 at 0x424020
    // Vtable slot +0x64 of 0x480858; plain `ret`. _abi.json: params [ecx (Q1, unread)].
    getFootprintSize(): any {
      return 0;
    }

    // Original: sub_424030 at 0x424030
    // Vtable slot +0x68 of 0x480858 (sprite index); plain `ret`. _abi.json: params [ecx (Q1, unread)].
    getSpriteId(): any {
      return 0x9dc;
    }

    // Original: sub_4240c0 at 0x4240c0
    // Vtable slot +0xa0 of 0x480858 (get assigned object); plain `ret`. _abi.json: params [ecx].
    getCurrentCommand(): any {
      return this.assignedCommand;
    }

    // Original: sub_424160 at 0x424160
    // Vtable slot +0x134 of 0x480858 (SetPos); `ret 4` (0x424173). _abi.json: params [ecx, s0].
    setCellPosition(packedPos: any): any {
      this.mobileCellPos = packedPos | 0;
      return packedPos;
    }

    // Original: sub_423ea0 at 0x423ea0
    // Vtable slot +0xf8 of 0x480858. No stack args (ret at 0x423ea9); ecx not read.
    // _abi.json: params [ecx].
    getMaxHitPoints(): any {
      return 0xa;
    }

    // Original: sub_423aa0 at 0x423aa0
    // CCop ctor (this, world, host, station); `ret 0xc` (0x423aee). _abi.json: params [ecx, s0, s1, s2].
    /** Constructor (CCop). */
    initCop(world: any, host: any, station: any): any {
      // CMobileObject ctor, ret 8
      this.initMobileObject(world, host);
      setClass(this, CCop);
      this.assignedCommand = 0;
      this.policeStation = station;
      this.mobileCellPos = this.hostObject.getPosition() | 0;
      this.hostObject.addOccupant(this);
      this.hitPoints = 0xa;
      this.pursuitState = 0;
      return this;
    }
}
