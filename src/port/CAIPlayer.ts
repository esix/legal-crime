// CAIPlayer — vtable 0x4911bc, base CPlayer, size 0x244, part 1:
// ctor sub_461510 and the AI slots sub_461690 .. sub_462028 (address order).
//
// Iterator idiom (§7a stack-sharing): `push 0; push 4; push N; ecx = world; call sub_43aef0` — sub_43aef0
// pops only N (ret 4); the dwords 4 and 0 stay on the stack and are the stack args of the list call
// [vt+0] that follows. Ported as it.vtable[0x0](it, 4, 0); the "next" call is `push 0; push 5; call [edx]`.
//
// Command allocation idiom: `push size; call sub_46a378; add esp,4; test p,p; je skip; ...; call ctor`
// → zeroInit(sub_46a378(size), 'Class'), then the NULL test and ctor exactly as the original.
//
// CAIPlayer (part 2) — vtable 0x4911bc, base CPlayer, size 0x244 (Players.md §3 "CAIPlayer").
// Own fields used here: wantsRecruitBest (+0x1d4)..isAttackingLocalPlayer (+0x1ec) (i32 flags), rivalTarget (+0x1f0) (ptr CPlayer), intruderTarget (+0x1f4) (ptr),
// aiParams (+0x210) (int32[13] AI parameters; element k = byte offset 0x210 + 4k).
// Strict port of: sub_4620d7, sub_4623e4, sub_462460, sub_462480, sub_462590, sub_4626b5, sub_462940.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_f32, ro_i16, ro_i32 } from "../runtime/image.js";
import { hi16s, i16, lo16s, lo16u, localRef, pack16, ugt } from "../runtime/mem.js";
import { div, fcomSW, fromDouble, fromInt32, mul, toFloat32 } from "../runtime/x87.js";
import { CCommand_Id21, CCommand_Id22, CCommand_Id23, CCommand_Id26, CCommand_Id34, CPlayer, CPtr, setClass } from "./classes.ts";
import { clock } from "./crt.js";
import { getBaseTimeInterval } from "./free_40f126.js";
import { aiRand } from "./free_45f460.js";
// </imports>

// vtable 0x4911bc
export class CAIPlayer extends CPlayer {
    // Original: sub_461690 at 0x461690
    // vtable slot +0x150; thiscall (ecx = this, s0 = packed cell (x | y<<16), s1 = unit), ret 8 (0x461773/0x46177e).
    // If the cell holds a business (vt+0 == 0) owned by another player who is not an ally (relation != 2), a 50%
    // AI roll (sub_461660) and the building's vt+0x16c != 2: posts a CCommand_Id34 (sub_428bc8) and returns 1.
    /** If cell holds a non-allied rival business, 50% chance to send unit against it. */
    tryTargetBusinessAt(cell: any, unit: any): any {
      // 0x46169c..0x4616a1: lea eax, [ebx+8]; [ebp-4] = eax (register/stack-local &this->world, Players.md §3)
      // 0x461699..0x4616a4: push [ebp+8]; ecx = [eax]; call sub_43bfb0 (ret 4)
      if (this.world.isCellInMapBounds(cell) === 0) {    // 0x4616a9..0x4616ab: test eax, eax; je 0x461776
        return 0;                               // 0x461776: xor eax, eax; ret 8
      }
      // 0x4616b1..0x4616b9: push [ebp+8]; ecx = [[ebp-4]]; call sub_43ab00 (ret 4)
      const objId = this.world.getCellObjectId(cell);
      // 0x4616be..0x4616c6: push eax; ecx = [[ebp-4]]; call [vt+4] (CWorld object by id)
      const world_1 = this.world;
      const building = world_1.getObjectById(objId);   // 0x4616c9: mov esi, eax
      // 0x4616cb..0x4616d3: ecx = esi; call [vt+0]; test eax, eax; jne 0x461776
      if (building.getKind() !== 0) {
        return 0;
      }
      // 0x4616d9..0x4616e2: ecx = esi; call [vt+0x78]; cmp eax, ebx; je 0x461776
      if (building.getOwner() === this) {
        return 0;
      }
      const owner = building.getOwner();      // 0x4616e8..0x4616ec: ecx = esi; call [vt+0x78]
      // 0x4616ef..0x461701: push eax; ecx = ebx; call [vt+0xe0]; mov ecx, 2; cmp eax, ecx; je 0x461776
      if (this.getRelation(owner) === 2) {
        return 0;
      }
      const rnd = aiRand();               // 0x461703: call sub_461660 (AI LCG)
      // 0x461708..0x461714: cdq; xor eax, edx; and eax, 1; add edx, eax; test edx, edx; jne 0x461776
      const cdq = rnd >> 31;
      const parity = (cdq + ((rnd ^ cdq) & 1)) | 0;
      if (parity !== 0) {
        return 0;
      }
      // 0x461716..0x461727: ecx = esi; call [vt+0x16c]; mov ecx, 2; cmp eax, ecx; je 0x461776
      if (building.getDistrictClass() === 2) {
        return 0;
      }
      // 0x461729..0x461733: push 0x64; call sub_46a378; add esp, 4; mov edi, eax
      let cmd: any = new CCommand_Id34().initCommandId34(this.world, building, unit);   // decision X2 (ctor sub_428bc8 = CCommand_Id34)
      const issuerId = this.getObjectId();       // 0x46174b..0x46174f: ecx = ebx; call [vt+8] (own id)
      cmd.setIssuingPlayerId(issuerId);             // 0x461752..0x461757: push eax; ecx = edi; call [vt+0x84]
      this.world.issueCommand(cmd);           // 0x46175d..0x461763: push edi; ecx = [[ebp-4]]; call sub_43b297
      return 1;                                 // 0x461768: mov eax, 1; ret 8
    }

    // Original: sub_461781 at 0x461781
    // vtable slot +0x120; thiscall (ecx = this, s0 = unit), ret 4 (0x4617df). Searches square rings of growing
    // radius around the unit's cell (vt+0x60 = packed x | y<<16) and calls this->vt+0x150 (sub_461690) on each
    // cell of the ring border until one returns nonzero, for at most 0x1f4 rings.
    /** Scan growing square rings around the unit for a rival business to target. */
    searchBusinessTargetNear(unit: any): any {
      const pos = unit.getPosition();     // 0x46178f..0x461796: ecx = edi; call [vt+0x60]; [ebp-0x20] = eax
      const posX = lo16s(pos);               // word [ebp-0x20] (low half; only 16-bit sums are used)
      const posY = hi16s(pos);               // word [ebp-0x1e] (high half; `add ecx, dword [ebp-0x1e]` low 16 bits)
      let ringMax: any = 1;                           // 0x461799: mov word [ebp-0x18], 1
      let ringCount: any = 0;                           // 0x46179f: mov word [ebp-0x14], 0
      let ringMin: any = -1;                          // 0x4617a5: mov word [ebp-0x10], 0xffff
      let res: any = pos;                         // eax at the first ring = vt+0x60 result
      let coord: any;
      for (;;) {
        // 0x4617ab..0x4617b3: cx = [ebp-0x18]; cmp word [ebp-0x10], cx; jle 0x4617e2 (signed 16-bit)
        if (ringMin <= ringMax) {
          // ---- 0x4617e2: rows y = posY + var_10 and y = posY + var_18, x from posX + var_10 to posX + var_18
          coord = i16(ringMin + posX);              // 0x4617e2..0x4617e6: mov si, [ebp-0x10]; add esi, dword [ebp-0x20]
          const xEnd = i16(ringMax + posX);     // 0x4617e9..0x4617ec: add ecx, dword [ebp-0x20]; mov [ebp-0xe], cx
          const yTop = i16(ringMin + posY);     // 0x4617f0..0x4617f7: cx = [ebp-0x10]; add ecx, dword [ebp-0x1e]; [ebp-0xa] = cx
          const yBottom = i16(ringMax + posY);     // 0x4617fb..0x461802: cx = [ebp-0x18]; add ecx, dword [ebp-0x1e]; [ebp-8] = cx
          do {
            // 0x461806..0x46181a: [ebp-0x1c] = si; [ebp-0x1a] = [ebp-0xa]; push edi; push dword [ebp-0x1c]; ecx = ebx; call [vt+0x150]
            res = this.tryTargetBusinessAt(pack16(coord, yTop), unit);
            if (res !== 0) {                    // 0x461820..0x461822: test eax, eax; jne 0x4617d9
              return res;                       // 0x4617d9..0x4617df: ret 4
            }
            // 0x461824..0x461838: [ebp-0x1c] = si; [ebp-0x1a] = [ebp-8]; push edi; push dword [ebp-0x1c]; call [vt+0x150]
            res = this.tryTargetBusinessAt(pack16(coord, yBottom), unit);
            if (res !== 0) {                    // 0x46183e..0x461840: test eax, eax; jne 0x4617d9
              return res;
            }
            coord = i16(coord + 1);                   // 0x461842: inc si
          } while (xEnd >= coord);                // 0x461844..0x46184b: cx = [ebp-0xe]; cmp cx, si; jge 0x461806 (signed)
          // 0x46184d: jmp 0x4617b5
        }
        // 0x4617b5..0x4617bd: cx = [ebp-0x18]; cmp word [ebp-0x10], cx; jle 0x461852 (signed 16-bit)
        if (ringMin <= ringMax) {
          // ---- 0x461852: columns x = posX + var_10 and x = posX + var_18, y from posY + var_10 to posY + var_18
          coord = i16(ringMin + posY);              // 0x461852..0x461856: mov si, [ebp-0x10]; add esi, dword [ebp-0x1e]
          const yEnd = i16(ringMax + posY);     // 0x461859..0x46185c: add ecx, dword [ebp-0x1e]; mov [ebp-0xc], cx
          const xLeft = i16(ringMin + posX);     // 0x461860..0x461867: cx = [ebp-0x10]; add ecx, dword [ebp-0x20]; [ebp-6] = cx
          const xRight = i16(ringMax + posX);     // 0x46186b..0x461872: cx = [ebp-0x18]; add ecx, dword [ebp-0x20]; [ebp-4] = cx
          do {
            // 0x461876..0x46188a: [ebp-0x1c] = [ebp-6]; [ebp-0x1a] = si; push edi; push dword [ebp-0x1c]; call [vt+0x150]
            res = this.tryTargetBusinessAt(pack16(xLeft, coord), unit);
            if (res !== 0) {                    // 0x461890..0x461892: test eax, eax; jne 0x4617d9
              return res;
            }
            // 0x461898..0x4618ac: [ebp-0x1c] = [ebp-4]; [ebp-0x1a] = si; push edi; push dword [ebp-0x1c]; call [vt+0x150]
            res = this.tryTargetBusinessAt(pack16(xRight, coord), unit);
            if (res !== 0) {                    // 0x4618b2..0x4618b4: test eax, eax; jne 0x4617d9
              return res;
            }
            coord = i16(coord + 1);                   // 0x4618ba: inc si
          } while (yEnd >= coord);                // 0x4618bc..0x4618c3: cx = [ebp-0xc]; cmp cx, si; jge 0x461876 (signed)
          // 0x4618c5: jmp 0x4617c3
        }
        ringCount = i16(ringCount + 1);               // 0x4617c3: inc word [ebp-0x14]
        if (ringCount > 0x1f4) {                   // 0x4617c7..0x4617cd: cmp word [ebp-0x14], 0x1f4; jg 0x4617d9 (signed)
          return res;                           // 0x4617d9..0x4617df: eax = last vt+0x150 result (0); ret 4
        }
        ringMin = i16(ringMin - 1);               // 0x4617cf: dec word [ebp-0x10]
        ringMax = i16(ringMax + 1);               // 0x4617d3: inc word [ebp-0x18]
        // 0x4617d7: jmp 0x4617ab
      }
    }

    // Original: sub_4618d0 at 0x4618d0
    // vtable slot +0x140; thiscall (ecx = this, s0 = own unit), ret 4 (0x4619ff). Gives an idle AI unit an order:
    // attack target unit (+0x1e4 → +0x1f4), attack the local player's HQ (+0x1ec), attack the target player's HQ
    // (+0x1e8 → +0x1f0) — all CCommand_Id23 mode 3 — or else, by income vs param +0x220, either this->vt+0x120
    // (sub_461781, business search) or a CCommand_Id23 mode 2 on its own HQ when the HQ distance >= 10.0f.
    /** Order a unit to attack targets, hunt businesses, or return to the HQ. */
    assignUnitOrder(unit: any): any {
      let cmd: any;
      let res: any = unit.isAiControlDisabled();         // 0x4618de..0x4618e2: ecx = esi; call [vt+0x1f0]
      if (lo16u(res) !== 0) {                   // 0x4618e8..0x4618eb: test ax, ax; jne 0x4619f9
        return res;                             // 0x4619f9..0x4619ff: ret 4 (eax = vt+0x1f0 result)
      }
      res = unit.getUnitType();             // 0x4618f1..0x4618f5: ecx = esi; call [vt+0x18c]
      let toBusinessSearch: any = false;
      if (res === 0) {                          // 0x4618fb..0x4618fd: test eax, eax; je 0x461971
        toBusinessSearch = true;
      } else {
        // 0x4618ff..0x461906: cmp dword [ebx+0x1e4], 0; jne 0x461a02
        if (this.isAttackingIntruder !== 0) {
          // ---- 0x461a02: push 0x60; call sub_46a378; add esp, 4; mov edi, eax
          cmd = new CCommand_Id23().initCommandId23(this.world, this.intruderTarget, unit, 3);   // decision X2 (ctor sub_4284b0 = CCommand_Id23)
          const issuerId = this.getObjectId();   // 0x461a27..0x461a2b: ecx = ebx; call [vt+8]
          cmd.setIssuingPlayerId(issuerId);         // 0x461a2e..0x461a33: push eax; ecx = edi; call [vt+0x84]
          return this.world.issueCommand(cmd);  // 0x461a39..0x461a42: push edi; ecx = [ebx+8]; call sub_43b297; jmp 0x4619f9
        }
        // 0x46190c..0x461913: cmp dword [ebx+0x1ec], 0; je 0x461931
        if (this.isAttackingLocalPlayer !== 0) {
          const localPlayer = this.world.getLocalPlayer();   // 0x461915..0x461918: ecx = [ebx+8]; call sub_43c184 (local player)
          // 0x46191d..0x46192b: push eax; ecx = ebx; call [vt+0xe0]; cmp eax, 2; jne 0x461a44
          if (this.getRelation(localPlayer) !== 2) {
            // ---- 0x461a44..0x461a47: lea ecx, [ebx+8]; [ebp-4] = ecx (register/stack-local &this->world)
            cmd = this.world.getLocalPlayer();    // 0x461a4a..0x461a51: ecx = [ecx]; call sub_43c184; mov edi, eax
            const localHq = cmd.findHeadquarters();   // 0x461a53..0x461a5f: ecx = edi; call [vt+0x8c]; [ebp-0x14] = eax
            if (localHq === 0) {                 // 0x461a5d / 0x461a62: test eax, eax; je 0x4619f9
              return localHq;                    // eax = 0
            }
            // 0x461a64..0x461a6e: push 0x60; call sub_46a378; add esp, 4; mov edi, eax
            cmd = new CCommand_Id23().initCommandId23(this.world, localHq, unit, 3);   // decision X2
            const issuerId2 = this.getObjectId(); // 0x461a88..0x461a8c: ecx = ebx; call [vt+8]
            cmd.setIssuingPlayerId(issuerId2);       // 0x461a8f..0x461a94: push eax; ecx = edi; call [vt+0x84]
            return this.world.issueCommand(cmd);  // 0x461a9a..0x461aa5: push edi; ecx = [[ebp-4]]; call sub_43b297; jmp 0x4619f9
          }
        }
        // 0x461931..0x461938: cmp dword [ebx+0x1e8], 0; je 0x461953
        if (this.isAttackingRival !== 0) {
          // 0x46193a..0x46194d: push [ebx+0x1f0]; ecx = ebx; call [vt+0xe0]; cmp eax, 2; jne 0x461aaa
          if (this.getRelation(this.rivalTarget) !== 2) {
            // ---- 0x461aaa..0x461ab2: ecx = [ebx+0x1f0]; call [vt+0x8c]
            const p_1f0 = this.rivalTarget;
            const rivalHq = p_1f0.findHeadquarters();   // 0x461ab8..0x461aba: [ebp-0x10] = eax
            if (rivalHq === 0) {                 // 0x461ab8 / 0x461abd: test eax, eax; je 0x4619f9
              return rivalHq;                    // eax = 0
            }
            // 0x461ac3..0x461acd: push 0x60; call sub_46a378; add esp, 4; mov edi, eax
            cmd = new CCommand_Id23().initCommandId23(this.world, rivalHq, unit, 3);   // decision X2
            const issuerId3 = this.getObjectId(); // 0x461ae5..0x461ae9: ecx = ebx; call [vt+8]
            cmd.setIssuingPlayerId(issuerId3);       // 0x461aec..0x461af1: push eax; ecx = edi; call [vt+0x84]
            return this.world.issueCommand(cmd);  // 0x461af7..0x461b00: push edi; ecx = [ebx+8]; call sub_43b297; jmp 0x4619f9
          }
        }
        // 0x461953..0x461960: ecx = ebx; call [vt+0x64]; cmp eax, [ebx+0x220]; jge 0x46197e (signed)
        if ((this.getNetIncome() | 0) < (this.aiParams[4] | 0)) {
          // 0x461962..0x46196f: ecx = esi; call [vt+0x18c]; cmp eax, 5; je 0x46197e
          if (unit.getUnitType() !== 5) {
            toBusinessSearch = true;
          }
        }
      }
      if (toBusinessSearch) {
        // ---- 0x461971..0x46197c: push esi; ecx = ebx; call [vt+0x120]; jmp 0x4619f9
        return this.searchBusinessTargetNear(unit);
      }
      // ---- 0x46197e..0x46198b: ecx = esi; call [vt+0x18c]; cmp eax, 5; je 0x4619f9
      res = unit.getUnitType();
      if (res === 5) {
        return res;                             // eax = 5
      }
      const hq = this.findHeadquarters();      // 0x46198d..0x461999: ecx = ebx; call [vt+0x8c]; [ebp-0xc] = eax (own HQ)
      if (hq === 0) {                        // 0x461997 / 0x46199c: test eax, eax; je 0x4619f9
        return hq;                           // eax = 0
      }
      // [ebp-8]: float local written by the callee (slot +0x100 stores through s0 and returns s0)
      const distOut = localRef(0);
      // 0x46199e..0x4619a7: push esi; lea ecx, [ebp-8]; push ecx; ecx = eax; call [vt+0x100]
      const distPtr = hq.getDistanceTo(distOut, unit);
      const st0 = fromDouble(distPtr.get());      // 0x4619ad: fld dword [eax] (float32, exact)
      // 0x4619af..0x4619b7: fcomp dword [0x491180] (read-only float32 10.0); fnstsw ax; sahf
      const sw = fcomSW(st0, fromDouble(ro_f32(0x491180)));
      if ((sw & 0x400) === 0) {                 // 0x4619b8: jp 0x4619bc (PF = C2, unordered → create)
        if ((sw & 0x100) !== 0) {               // 0x4619ba: jb 0x4619f9 (CF = C0: value < 10.0)
          // UNVERIFIED: eax = fnstsw result of 0x4619b5; only ax is defined (upper 16 bits = vt+0x100's pointer).
          return sw;
        }
      }
      // ---- 0x4619bc..0x4619c6: push 0x60; call sub_46a378; add esp, 4; mov edi, eax
      cmd = new CCommand_Id23().initCommandId23(this.world, hq, unit, 2);   // decision X2
      const issuerId4 = this.getObjectId();       // 0x4619de..0x4619e2: ecx = ebx; call [vt+8]
      cmd.setIssuingPlayerId(issuerId4);             // 0x4619e5..0x4619ea: push eax; ecx = edi; call [vt+0x84]
      return this.world.issueCommand(cmd);    // 0x4619f0..0x4619f4: push edi; ecx = [ebx+8]; call sub_43b297; → 0x4619f9
    }

    // Original: sub_461b05 at 0x461b05
    // vtable slot +0x124; fastcall (ecx = this), plain ret. Returns the first list-1 object that is active (vt+0x54),
    // vt+0x18c != 7, owned by this player (vt+0x78) and whose vt+0xa0 is 0; else 0.
    /** Return first owned active non-Cadillac unit with no current command. */
    findIdleUnit(): any {
      // 0x461b0d..0x461b16: push 0; push 4; push 1; ecx = [edi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      const objList = this.world.getCategoryList(1); // 0x461b1b: mov esi, eax
      let unit: any = objList.seek(4, 0);     // 0x461b1d..0x461b23: ecx = esi; call [edx]; mov ebx, eax
      if (unit === 0) {                          // 0x461b25..0x461b27: test ebx, ebx; jne 0x461b30
        return 0;                               // 0x461b29: xor eax, eax; ret
      }
      do {
        // 0x461b30..0x461b39: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x461b6a
        // 0x461b3b..0x461b48: call [vt+0x18c]; cmp eax, 7; je 0x461b6a
        // 0x461b4a..0x461b53: call [vt+0x78]; cmp eax, edi; jne 0x461b6a
        // 0x461b55..0x461b61: call [vt+0xa0]; test eax, eax; jne 0x461b6a
        if (unit.isAlive() !== 0 && unit.getUnitType() !== 7 && unit.getOwner() === this &&
            unit.getCurrentCommand() === 0) {
          return unit;                           // 0x461b63: mov eax, ebx; ret
        }
        unit = objList.seek(5, 0);       // 0x461b6a..0x461b74: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
      } while (unit !== 0);                      // 0x461b76..0x461b78: test ebx, ebx; jne 0x461b30
      return 0;                                 // 0x461b7a: jmp 0x461b29 (xor eax, eax)
    }

    // Original: sub_461b80 at 0x461b80
    // vtable slot +0x128; fastcall (ecx = this), plain ret. If the player has an HQ (vt+0x8c), posts a
    // CCommand_Id22 (sub_4274b5) with id 0 on it.
    /** Post a recruit command for unit type 0 (thug) on the HQ. */
    recruitThug(): any {
      const hq = this.findHeadquarters();        // 0x461b88..0x461b92: ecx = ebx; call [vt+0x8c]; mov edi, eax
      if (hq === 0) {                          // 0x461b94..0x461b96: test edi, edi; je 0x461bd2
        return hq;                             // 0x461bd2..0x461bd6: eax = 0; ret
      }
      // 0x461b98..0x461ba2: push 0x38; call sub_46a378; add esp, 4; mov esi, eax
      let cmd: any = new CCommand_Id22().initCommandId22(this.world, hq, 0);   // decision X2 (ctor sub_4274b5 = CCommand_Id22)
      const issuerId = this.getObjectId();       // 0x461bb7..0x461bbb: ecx = ebx; call [vt+8]
      cmd.setIssuingPlayerId(issuerId);             // 0x461bbe..0x461bc3: push eax; ecx = esi; call [vt+0x84]
      return this.world.issueCommand(cmd);    // 0x461bc9..0x461bcd: push esi; ecx = [ebx+8]; call sub_43b297; ret
    }

    // Original: sub_461bd7 at 0x461bd7
    // vtable slot +0x158; fastcall (ecx = this), plain ret. Picks a CCommand_Id22 id from the requirement checks
    // vt+0xb8 (sub_4310a0): cat 6 → 2, cat 3 → 9, cat 2 → 8, else (vt+0xb8(0) != 0).
    /** Choose the best recruitable unit type available from current favours. */
    chooseRecruitType(): any {
      // 0x461bdd..0x461beb: push 6; ecx = ebx; call [vt+0xb8]; test eax, eax; je 0x461bf5
      if (this.hasFavoursFor(6) !== 0) {
        return 2;                               // 0x461bed: mov eax, 2; ret
      }
      // 0x461bf5..0x461c03: push 3; ecx = ebx; call [vt+0xb8]; test eax, eax; je 0x461c0d
      if (this.hasFavoursFor(3) !== 0) {
        return 9;                               // 0x461c05: mov eax, 9; ret
      }
      // 0x461c0d..0x461c1b: push 2; ecx = ebx; call [vt+0xb8]; test eax, eax; je 0x461c25
      if (this.hasFavoursFor(2) !== 0) {
        return 8;                               // 0x461c1d: mov eax, 8; ret
      }
      const favours = this.hasFavoursFor(0);   // 0x461c25..0x461c2b: push 0; ecx = ebx; call [vt+0xb8]
      // 0x461c31..0x461c36: cmp eax, 1; sbb eax, eax; inc eax  → 1 - CF, CF = (eax <u 1)
      return favours === 0 ? 0 : 1;
    }

    // Original: sub_461c40 at 0x461c40
    // vtable slot +0x12c; fastcall (ecx = this), plain ret. If the player has an HQ (vt+0x8c), posts a
    // CCommand_Id22 on it with the id chosen by vt+0x158 (sub_461bd7).
    /** Post a recruit command on the HQ for the type chosen by chooseRecruitType. */
    recruitBestUnit(): any {
      const hq = this.findHeadquarters();      // 0x461c49..0x461c55: ecx = ebx; call [vt+0x8c]; [ebp-4] = eax
      if (hq === 0) {                        // 0x461c53 / 0x461c58: test eax, eax; je 0x461ca1
        return hq;                           // 0x461ca1..0x461ca7: eax = 0; ret
      }
      const unitType = this.chooseRecruitType();       // 0x461c5a..0x461c64: ecx = ebx; call [vt+0x158]; mov edi, eax
      // 0x461c66..0x461c70: push 0x38; call sub_46a378; add esp, 4; mov esi, eax
      let cmd: any = new CCommand_Id22().initCommandId22(this.world, hq, unitType);   // decision X2 (ctor sub_4274b5 = CCommand_Id22)
      const issuerId = this.getObjectId();       // 0x461c86..0x461c8a: ecx = ebx; call [vt+8]
      cmd.setIssuingPlayerId(issuerId);             // 0x461c8d..0x461c92: push eax; ecx = esi; call [vt+0x84]
      return this.world.issueCommand(cmd);    // 0x461c98..0x461c9c: push esi; ecx = [ebx+8]; call sub_43b297; ret
    }

    // Original: sub_461ca8 at 0x461ca8
    // vtable slot +0x130; fastcall (ecx = this), plain ret. For every list-1 object that is active (vt+0x54),
    // vt+0x18c != 7 and != AI param +0x240, owned by this player (vt+0x78), vt+0xa0 == 0 and vt+0x11c == 0,
    // calls this->vt+0x140 (sub_4618d0) on it.
    /** Give orders to every idle owned unit via assignUnitOrder. */
    orderIdleUnits(): any {
      // 0x461cb0..0x461cb9: push 0; push 4; push 1; ecx = [esi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      const objList = this.world.getCategoryList(1); // 0x461cbe: mov edi, eax
      let unit: any = objList.seek(4, 0);     // 0x461cc0..0x461cc6: ecx = edi; call [edx]; mov ebx, eax
      if (unit !== 0) {                          // 0x461cc8..0x461cca: test ebx, ebx; je 0x461d3a
        do {
          // 0x461ccc..0x461cd5: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x461d2a
          // 0x461cd7..0x461ce4: call [vt+0x18c]; cmp eax, 7; je 0x461d2a
          // 0x461ce6..0x461cf6: call [vt+0x18c]; cmp eax, [esi+0x240]; je 0x461d2a
          // 0x461cf8..0x461d01: call [vt+0x78]; cmp eax, esi; jne 0x461d2a
          // 0x461d03..0x461d0f: call [vt+0xa0]; test eax, eax; jne 0x461d2a
          // 0x461d11..0x461d1d: call [vt+0x11c]; test eax, eax; jne 0x461d2a
          if (unit.isAlive() !== 0 && unit.getUnitType() !== 7 &&
              unit.getUnitType() !== this.aiParams[12] && unit.getOwner() === this &&
              unit.getCurrentCommand() === 0 && unit.isUnderAttack() === 0) {
            this.assignUnitOrder(unit);        // 0x461d1f..0x461d24: push ebx; ecx = esi; call [vt+0x140]
          }
          unit = objList.seek(5, 0);     // 0x461d2a..0x461d34: push 0; push 5; ecx = edi; call [edx]; mov ebx, eax
        } while (unit !== 0);                    // 0x461d36..0x461d38: test ebx, ebx; jne 0x461ccc
      }
      return unit;                               // 0x461d3a..0x461d3e: eax = last list result (0); ret
    }

    // Original: sub_461d40 at 0x461d40
    // vtable slot +0x144; thiscall (ecx = this, s0 = building), ret 4 (0x461d74). Scans the 0xa1-entry, 0x30-stride
    // read-only table at 0x48ef3c and returns the index of the most expensive entry (+0x0) that matches the
    // building (+0x20 == 3 or == building vt+0x16c; +0x8 equal to the building's entry +0x8), this AI's personality
    // (+0xc == this+0x1f8), passes vt+0xcc and is affordable (cash + 100000 > price, unsigned); else 0.
    /** Pick the most expensive affordable business type fitting building and AI personality. */
    chooseBusinessType(building: any): any {
      const curType = building.getBusinessType();  // 0x461d4b..0x461d56: ecx = [ebp+8]; call [vt+0x194]; [ebp-0x10] = eax
      let bestCost: any = 0;                            // 0x461d59: mov dword [ebp-0xc], 0
      let bestType: any = 0;                            // 0x461d60: mov dword [ebp-8], 0
      let bizType: any = 0;                               // 0x461d67: xor esi, esi; jmp 0x461d77
      do {
        const entryOff = Math.imul(i16(bizType), 0x30); // 0x461d77..0x461d7a: movsx ecx, si; imul ecx, ecx, 0x30; [ebp-4] = ecx
        const districtPtr = (entryOff + 0x48ef5c) | 0;     // 0x461d7d: lea ebx, [ecx+0x48ef5c] (entry +0x20)
        let match: any = true;
        // 0x461d83..0x461d89: cmp dword [ebx], 3; je 0x461d9a
        if (ro_i32(districtPtr) !== 3) {
          // 0x461d8b..0x461d98: ecx = [ebp+8]; call [vt+0x16c]; cmp eax, [ebx]; jne 0x461dfc
          if (building.getDistrictClass() !== ro_i32(districtPtr)) {
            match = false;
          }
        }
        if (match) {
          // 0x461d9a..0x461daf: edx = [ecx+0x48ef44]; eax = [ebp-0x10] * 0x30; cmp edx, [eax+0x48ef44]; jne 0x461dfc
          if (ro_i32(0x48ef44 + entryOff) === ro_i32(0x48ef44 + Math.imul(curType, 0x30)) &&
              // 0x461db1..0x461dbd: edx = [ecx+0x48ef48]; cmp edx, [edi+0x1f8]; jne 0x461dfc
              ro_i32(0x48ef48 + entryOff) === this.businessPreference &&
              // 0x461dbf..0x461dcf: movsx edx, si; push edx; ecx = edi; call [vt+0xcc]; test eax, eax; je 0x461dfc
              this.canOpenBusiness(i16(bizType)) !== 0) {
            // 0x461dd1..0x461dd8: ecx = edi; call [vt+0x60]; add eax, 0x186a0
            const budget = (this.getCash() + 0x186a0) | 0;
            // 0x461ddd..0x461de6: ecx = [ebp-4]; lea ebx, [ecx+0x48ef3c]; mov ecx, [ebx] (entry +0x0)
            const cost = ro_i32(0x48ef3c + entryOff);
            // 0x461de8..0x461dea: cmp eax, ecx; jbe 0x461dfc (unsigned)
            // 0x461dec..0x461def: cmp ecx, [ebp-0xc]; jbe 0x461dfc (unsigned)
            if (ugt(budget, cost) && ugt(cost, bestCost)) {
              bestType = i16(bizType);                  // 0x461df1..0x461df4: movsx ecx, si; [ebp-8] = ecx
              bestCost = ro_i32(0x48ef3c + entryOff); // 0x461df7..0x461df9: ecx = [ebx]; [ebp-0xc] = ecx
            }
          }
        }
        bizType = (bizType + 1) & 0xffff;                 // 0x461dfc: inc si
      } while (bizType < 0xa1);                      // 0x461dfe..0x461e03: cmp si, 0xa1; jb 0x461d77 (unsigned 16-bit)
      return bestType;                             // 0x461e09 → 0x461d6b: eax = [ebp-8]; ret 4
    }

    // Original: sub_461e10 at 0x461e10
    // vtable slot +0x13c; fastcall (ecx = this), plain ret. Among this player's list-0 buildings with vt+0 == 0,
    // vt+0x190 == 0 and vt+0xa0 == 0, picks the one nearest to the HQ (HQ vt+0x100 distance, start 10000000.0f) for
    // which vt+0x144 (sub_461d40) returns nonzero, and posts a CCommand_Id21 (sub_427000) on it with that index.
    /** Open the best affordable business in the empty owned building nearest the HQ. */
    openBusinessNearHq(): any {
      let bestBuilding: any = 0;                           // 0x461e1b..0x461e1d: xor eax, eax; [ebp-0x18] = eax
      // 0x461e20..0x461e26: fld dword [0x491184] (read-only float32 10000000.0); fstp dword [ebp-0x14]
      let bestDist: any = toFloat32(fromDouble(ro_f32(0x491184)));
      let bestType: any = 0;                           // 0x461e29: [ebp-0x10] = eax (0)
      const hq = this.findHeadquarters();      // 0x461e2c..0x461e38: ecx = esi; call [vt+0x8c]; [ebp-0xc] = eax
      if (hq === 0) {                        // 0x461e36 / 0x461e3b: test eax, eax; je 0x461e9c
        return hq;                           // 0x461e9c..0x461ea2: eax = 0; ret
      }
      // 0x461e3d..0x461e46: push 0; push 4; push 0; ecx = [esi+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      const objList = this.world.getCategoryList(0); // 0x461e4b: mov edi, eax
      let building: any = objList.seek(4, 0);     // 0x461e4d..0x461e53: ecx = edi; call [edx]; mov ebx, eax
      // [ebp-4]: float local written by the HQ's slot +0x100 (stores through s0 and returns s0)
      const distOut = localRef(0);
      let dist: any = 0;                            // [ebp-8] float32 (written at 0x461ee7 before any read)
      while (building !== 0) {                       // 0x461e55..0x461e57: test ebx, ebx; jne 0x461ea3 (and 0x461f1b..0x461f1d)
        // 0x461ea3..0x461eac: ecx = ebx; call [vt+0x78]; cmp eax, esi; jne 0x461f0f
        // 0x461eae..0x461eb6: call [vt+0]; test eax, eax; jne 0x461f0f
        // 0x461eb8..0x461ec4: call [vt+0x190]; test eax, eax; jne 0x461f0f
        // 0x461ec6..0x461ed2: call [vt+0xa0]; test eax, eax; jne 0x461f0f
        if (building.getOwner() === this && building.getKind() === 0 && building.getIllegalKind() === 0 &&
            building.getCurrentCommand() === 0) {
          // 0x461ed4..0x461edf: push [ebp-0xc]; lea ecx, [ebp-4]; push ecx; ecx = ebx; call [vt+0x100]
          const distPtr = building.getDistanceTo(distOut, hq);
          const st0 = fromDouble(distPtr.get());  // 0x461ee5: fld dword [eax] (float32, exact)
          dist = toFloat32(st0);               // 0x461ee7: fst dword [ebp-8]
          // 0x461eea..0x461eef: fcomp dword [ebp-0x14]; fnstsw ax; sahf
          const sw = fcomSW(st0, fromDouble(bestDist));
          // 0x461ef0: jae 0x461f0f (CF = C0 clear); 0x461ef2: jp 0x461f0f (PF = C2, unordered)
          if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
            // 0x461ef4..0x461f01: push ebx; ecx = esi; call [vt+0x144]; test eax, eax; je 0x461f0f
            const bizType = this.chooseBusinessType(building);
            if (bizType !== 0) {
              bestType = bizType;                   // 0x461f03: [ebp-0x10] = eax
              bestDist = toFloat32(fromDouble(dist));   // 0x461f06..0x461f09: fld dword [ebp-8]; fstp dword [ebp-0x14]
              bestBuilding = building;                     // 0x461f0c: [ebp-0x18] = ebx
            }
          }
        }
        building = objList.seek(5, 0);       // 0x461f0f..0x461f19: push 0; push 5; ecx = edi; call [edx]; mov ebx, eax
      }
      // ---- 0x461e59..0x461e5d: cmp dword [ebp-0x18], 0; je 0x461e9c
      if (bestBuilding === 0) {
        return building;                             // eax = last list result (0); ret
      }
      // 0x461e5f..0x461e69: push 0x38; call sub_46a378; add esp, 4; mov ebx, eax
      let p: any = new CCommand_Id21().initCommandId21(this.world, bestBuilding, bestType);   // decision X2 (ctor sub_427000 = CCommand_Id21)
      const issuerId = this.getObjectId();       // 0x461e81..0x461e85: ecx = esi; call [vt+8]
      p.setIssuingPlayerId(issuerId);                 // 0x461e88..0x461e8d: push eax; ecx = ebx; call [vt+0x84]
      return this.world.issueCommand(p);      // 0x461e93..0x461e97: push ebx; ecx = [esi+8]; call sub_43b297; ret
    }

    // Original: sub_461f24 at 0x461f24
    // vtable slot +0x134; fastcall (ecx = this), plain ret (0x461f87). Executes the plan flags set by sub_4620d7:
    // with an HQ whose vt+0xa0 is 0, +0x1d4 → vt+0x12c, else +0x1d8 → vt+0x128; then +0x1dc → vt+0x13c.
    /** Carry out plan flags: recruit best/thug if HQ idle, then open a business. */
    executePlan(): any {
      let res: any = this.findHeadquarters();          // 0x461f2b..0x461f2f: ecx = ebx; call [vt+0x8c]
      const hq = res;                          // 0x461f35: mov esi, eax
      if (hq !== 0) {                          // 0x461f37..0x461f39: test esi, esi; je 0x461f71
        res = hq.getCurrentCommand();            // 0x461f3b..0x461f3f: ecx = esi; call [vt+0xa0]
        if (res === 0) {                        // 0x461f45..0x461f47: test eax, eax; jne 0x461f71
          if (this.wantsRecruitBest !== 0) {          // 0x461f49..0x461f50: cmp dword [ebx+0x1d4], 0; je 0x461f5e
            res = this.recruitBestUnit();       // 0x461f52..0x461f56: ecx = ebx; call [vt+0x12c]; jmp 0x461f71
          } else if (this.wantsRecruitThug !== 0) {   // 0x461f5e..0x461f65: cmp dword [ebx+0x1d8], 0; je 0x461f71
            res = this.recruitThug();       // 0x461f67..0x461f6b: ecx = ebx; call [vt+0x128]
          }
        }
      }
      if (this.wantsOpenBusiness !== 0) {              // 0x461f71..0x461f78: cmp dword [ebx+0x1dc], 0; je 0x461f84
        res = this.openBusinessNearHq();           // 0x461f7a..0x461f7e: ecx = ebx; call [vt+0x13c]
      }
      return res;                               // 0x461f84..0x461f87: eax = last call result; ret
    }

    // Original: sub_461f88 at 0x461f88
    // vtable slot +0x14c; thiscall (ecx = this, s0 = player, s1 = int16* count out, s2 = int32* sum out), ret 0xc.
    // Over list-1 objects that are active (vt+0x54) and owned by s0 (vt+0x78): returns the sum of the read-only
    // int16 table 0x491188[vt+0x18c]; *s2 += vt+0x170; *s1 counts those with vt+0x18c == 0.
    /** Sum unit strength weights for a player's units; output thug count and salaries. */
    measureArmyStrength(player: any, thugCountOut: any, salaryTotalOut: any): any {
      let strength: any = 0;                              // 0x461f92: xor edi, edi
      // 0x461f94..0x461f9f: push edi (0); push 4; push 1; ecx = [[ebp-4]+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      const objList = this.world.getCategoryList(1);   // 0x461fa4: mov esi, eax
      let unit: any = objList.seek(4, 0);     // 0x461fa6..0x461fac: ecx = esi; call [edx]; mov ebx, eax
      thugCountOut.set(0);                              // 0x461fae..0x461fb1: ecx = [ebp+0xc]; mov word [ecx], di (int16 out)
      salaryTotalOut.set(0);                              // 0x461fb4..0x461fb7: ecx = [ebp+0x10]; mov dword [ecx], edi
      while (unit !== 0) {                       // 0x461fb9..0x461fbb: test ebx, ebx; jne 0x461fc8 (and 0x462022..0x462024)
        // 0x461fc8..0x461fd1: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x462016
        // 0x461fd3..0x461fdd: call [vt+0x78]; cmp eax, [ebp+8]; jne 0x462016
        if (unit.isAlive() !== 0 && unit.getOwner() === player) {
          const unitType = unit.getUnitType(); // 0x461fdf..0x461fe3: ecx = ebx; call [vt+0x18c]
          // 0x461fe9..0x461ff1: movsx ecx, word [2*eax + 0x491188] (read-only int16 table); add edi, ecx
          strength = (strength + ro_i16(0x491188 + 2 * unitType)) | 0;
          const salary = unit.getSalary(); // 0x461ff3..0x461ff7: ecx = ebx; call [vt+0x170]
          salaryTotalOut.set((salaryTotalOut.get() + salary) | 0);   // 0x461ffd..0x462000: ecx = [ebp+0x10]; add dword [ecx], eax
          // 0x462002..0x46200e: ecx = ebx; call [vt+0x18c]; test eax, eax; jne 0x462016
          if (unit.getUnitType() === 0) {
            thugCountOut.set(i16(thugCountOut.get() + 1));      // 0x462010..0x462013: ecx = [ebp+0xc]; inc word [ecx]
          }
        }
        unit = objList.seek(5, 0);       // 0x462016..0x462020: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
      }
      return strength;                               // 0x461fbd: mov eax, edi; ret 0xc
    }

    // Original: sub_462028 at 0x462028
    // vtable slot +0x154; fastcall (ecx = this), plain ret. With an HQ (vt+0x8c), returns the last list-1 object
    // that is active (vt+0x54), not owned by this player (vt+0x78), vt+0x18c != 7 and nearer than 30.0f to the HQ
    // (HQ vt+0x100); else 0.
    /** Return a rival non-Cadillac unit within 30 cells of the HQ, or null. */
    findIntruderNearHq(): any {
      // 0x462034..0x462040: push 0; push 4; push 1; ecx = [[ebp-0xc]+8]; call sub_43aef0 (ret 4; 4 and 0 stay for [edx])
      const objList = this.world.getCategoryList(1);   // 0x462045: mov esi, eax
      let unit: any = objList.seek(4, 0);     // 0x462047..0x46204d: ecx = esi; call [edx]; mov ebx, eax
      const hq = this.findHeadquarters();    // 0x46204f..0x46205a: ecx = [ebp-0xc]; call [vt+0x8c]; mov edi, eax
      if (hq === 0) {                          // 0x46205c..0x46205e: test edi, edi; jne 0x462069
        return 0;                               // 0x462060: xor eax, eax; ret
      }
      let intruder: any = 0;                            // 0x462069: mov dword [ebp-8], 0
      // [ebp-4]: float local written by the HQ's slot +0x100 (stores through s0 and returns s0)
      const distOut = localRef(0);
      while (unit !== 0) {                       // 0x462070..0x462072: test ebx, ebx; jne 0x46207e (and 0x4620d1..0x4620d3)
        // 0x46207e..0x462087: ecx = ebx; call [vt+0x54]; test eax, eax; je 0x4620c5
        // 0x462089..0x462093: call [vt+0x78]; cmp eax, [ebp-0xc]; je 0x4620c5
        // 0x462095..0x4620a2: call [vt+0x18c]; cmp eax, 7; je 0x4620c5
        if (unit.isAlive() !== 0 && unit.getOwner() !== this && unit.getUnitType() !== 7) {
          // 0x4620a4..0x4620ad: push ebx; lea ecx, [ebp-4]; push ecx; ecx = edi; call [vt+0x100]
          const distPtr = hq.getDistanceTo(distOut, unit);
          const st0 = fromDouble(distPtr.get());  // 0x4620b3: fld dword [eax] (float32, exact)
          // 0x4620b5..0x4620bd: fcomp dword [0x4911a4] (read-only float32 30.0); fnstsw ax; sahf
          const sw = fcomSW(st0, fromDouble(ro_f32(0x4911a4)));
          // 0x4620be: jae 0x4620c5 (CF = C0 clear); 0x4620c0: jp 0x4620c5 (PF = C2, unordered)
          if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
            intruder = unit;                        // 0x4620c2: [ebp-8] = ebx
          }
        }
        unit = objList.seek(5, 0);       // 0x4620c5..0x4620cf: push 0; push 5; ecx = esi; call [edx]; mov ebx, eax
      }
      return intruder;                             // 0x462074: eax = [ebp-8]; ret
    }

    // Original: sub_4620d7 at 0x4620d7
    // vtable slot +0x138 (0x4911bc). __thiscall (ecx = this), plain `ret` (0x462331), no stack slots.
    // Recomputes the AI plan flags 0x1d4..0x1ec and the targets 0x1f0 / 0x1f4.
    /** Recompute AI plan flags and target unit/player from strength, cash and income. */
    updatePlan(): any {
      // 0x4620e2..0x46210e: xor ecx, ecx; six dword stores 0x1d4..0x1e8, then 0x1f4, 0x1f0 (0x1ec not cleared)
      this.wantsRecruitBest = 0;                                // 0x4620e4
      this.wantsRecruitThug = 0;                                // 0x4620ea
      this.wantsOpenBusiness = 0;                                // 0x4620f0
      this.isOutgunned = 0;                                // 0x4620f6
      this.isAttackingIntruder = 0;                                // 0x4620fc
      this.isAttackingRival = 0;                                // 0x462102
      this.intruderTarget = 0;                                // 0x462108
      this.rivalTarget = 0;                                // 0x46210e
      // [ebp-0x28]: the callee writes only its low word (sub_461f88 @0x461fb1 `mov word [ecx], di`);
      // [ebp-0x24]: dword (sub_461f88 @0x461fb7).
      const thugCount = localRef(0);
      const salaryTotal = localRef(0);
      // 0x462114..0x462121: push &[ebp-0x24]; push &[ebp-0x28]; push ebx; ecx = ebx; call [vt+0x14c] (sub_461f88, ret 0xc)
      const strength = this.measureArmyStrength(this, thugCount, salaryTotal);   // 0x462127: mov [ebp-0x20], eax
      let incomeGap: any = 0x540be400;                               // 0x46212a: mov edi, 0x540be400
      // 0x46212f..0x462138: push 0; push 4; push 2; ecx = [ebx+8]; call sub_43aef0 (ret 4: pops only the 2).
      // The dwords 4 and 0 stay on the stack and are the stack args of the list call [edx] (§7a stack-sharing).
      const objList = this.world.getCategoryList(2);        // 0x46213d..0x46213f: mov ecx, eax; mov [ebp-0x1c], ecx
      let esi: any = objList.seek(4, 0);         // 0x462142..0x462146: call [edx]; mov esi, eax
      if (esi !== 0) {                                    // 0x462148..0x46214a: test esi, esi; jne 0x462332
        // ---- 0x462332 ----
        // 0x462332..0x462338: lea ecx, [ebx+0x1e0]; [ebp-0xc] = ecx (pointer to isOutgunned (+0x1e0), register-local)
        const halfStrength = ((strength | 0) / 2) | 0;             // 0x46233b..0x462343: eax = [ebp-0x20]; cdq; sub eax, edx; sar eax
        // 0x462346..0x46234c: lea ecx, [ebx+0x1f0]; [ebp-0x4] = ecx (pointer to rivalTarget (+0x1f0), register-local)
        const rivalThugs = localRef(0);                       // [ebp-0x18] out-param (word) of the slot-0x14c call
        const rivalSalary = localRef(0);                       // [ebp-0x10] out-param (dword) of the slot-0x14c call
        do {
          // 0x46234f..0x462351: cmp esi, ebx; je 0x4623ca
          // 0x462353..0x46235c: ecx = esi; call [vt+0x54]; test eax, eax; je 0x4623ca
          // 0x46235e..0x462368: ecx = [ebx+8]; call sub_43c184; cmp eax, esi; jne 0x4623ca
          if (esi !== this && esi.isAlive() !== 0 && this.world.getLocalPlayer() === esi) {
            // 0x46236a..0x462377: push &[ebp-0x10]; push &[ebp-0x18]; push esi; ecx = ebx; call [vt+0x14c]
            const rivalStrength = this.measureArmyStrength(esi, rivalThugs, rivalSalary);   // 0x46237d: mov [ebp-0x14], eax
            // 0x462380..0x462386: add eax, 0x5; cmp eax, [ebp-0x20]; jle 0x462393 (signed)
            if (((rivalStrength + 5) | 0) > (strength | 0)) {
              this.isOutgunned = 1;                        // 0x462388..0x46238b: ecx = [ebp-0xc]; mov dword [ecx], 0x1
              // 0x462391: jmp 0x4623a0
            } else if ((halfStrength | 0) > (rivalStrength | 0)) {      // 0x462393..0x462399: ecx = [ebp-0x8]; cmp ecx, [ebp-0x14]; jle 0x4623a0
              this.rivalTarget = esi;                      // 0x46239b..0x46239e: ecx = [ebp-0x4]; mov [ecx], esi
            }
            // 0x4623a0..0x4623b6: push (ebx vt+0x64); esi vt+0x64; pop eax; sub eax, ecx; cmp eax, edi; jge 0x4623ca (signed)
            const myIncome = this.getNetIncome();
            if (((myIncome - esi.getNetIncome()) | 0) < incomeGap) {
              // 0x4623b8..0x4623c8: edi = ebx vt+0x64; sub edi, (esi vt+0x64)
              incomeGap = this.getNetIncome();
              incomeGap = (incomeGap - esi.getNetIncome()) | 0;
            }
          }
          // 0x4623ca..0x4623d5: push 0; push 5; ecx = [ebp-0x1c]; call [edx]; mov esi, eax
          esi = objList.seek(5, 0);
        } while (esi !== 0);                              // 0x4623d7..0x4623d9: test esi, esi; jne 0x46234f
        // 0x4623df: jmp 0x462150
      }
      // ---- 0x462150 ----
      this.intruderTarget = this.findIntruderNearHq();           // 0x462150..0x46215a: call [vt+0x154]; mov [ebx+0x1f4], eax
      esi = this.getCash();                        // 0x462160..0x462167: call [vt+0x60]; mov esi, eax
      let res: any = this.chooseRecruitType();                   // 0x462169..0x46216d: call [vt+0x158]
      if (res !== 0) {                                    // 0x462173..0x462175: test eax, eax; je 0x4621ca
        // 0x462177..0x462190: (cmp [ebx+0x1e0],0; je 0x462189; cmp [ebx+0x218],0; jne 0x462192); cmp [ebx+0x238],0; je 0x4621ca
        if ((this.isOutgunned !== 0 && this.aiParams[2] !== 0) || this.aiParams[10] !== 0) {
          const minCash = this.aiParams[11];                // 0x462192: mov ecx, [ebx+0x23c]
          // 0x462198..0x46219a: cmp ecx, esi; jl 0x4621ad (signed)
          // 0x46219c..0x4621a2: cmp esi, 0xffff15a0 (-60000); jle 0x4621ca (signed)
          // 0x4621a4..0x4621ab: cmp dword [ebx+0x1f4], 0; je 0x4621ca
          if ((minCash | 0) < (esi | 0) || ((esi | 0) > -60000 && this.intruderTarget !== 0)) {
            // ---- 0x4621ad ----
            this.wantsRecruitBest = 1;                          // 0x4621ad: mov dword [ebx+0x1d4], 0x1
            res = this.chooseRecruitType();                 // 0x4621b7..0x4621bb: call [vt+0x158]
            // 0x4621c1..0x4621c4: imul ecx, eax, 0x34; sub esi, [ecx+0x490ef0] (read-only table, stride 0x34)
            esi = (esi - ro_i32(0x490ef0 + Math.imul(res, 0x34))) | 0;
          }
        }
      }
      // ---- 0x4621ca ----
      // 0x4621ca..0x4621d4: movsx ecx, word [ebp-0x28]; cmp ecx, [ebx+0x214]; jge 0x4621f9 (signed)
      // 0x4621d6..0x4621de: ecx = [ebx+0x23c]; cmp ecx, esi; jge 0x4621f9 (signed)
      // 0x4621e0..0x4621e7: cmp dword [ebx+0x1d4], 0; jne 0x4621f9
      if (i16(thugCount.get()) < (this.aiParams[1] | 0) && (this.aiParams[11] | 0) < (esi | 0) && this.wantsRecruitBest === 0) {
        this.wantsRecruitThug = 1;                              // 0x4621e9: mov dword [ebx+0x1d8], 0x1
        esi = (esi - ro_i32(0x490ef0)) | 0;               // 0x4621f3: sub esi, [0x490ef0] (table entry 0)
      }
      // ---- 0x4621f9 ----
      // 0x4621f9..0x462213: cmp [ebx+0x1d4],0; jne; cmp [ebx+0x1d8],0; jne; ecx = [ebx+0x23c]; cmp ecx, esi; jge 0x46224f
      if (this.wantsRecruitBest === 0 && this.wantsRecruitThug === 0 && (this.aiParams[11] | 0) < (esi | 0)) {
        // 0x462215: fild dword [ebx+0x21c]; 0x46221b: fdiv dword [0x4911a8] (100.0f, read-only)
        const st1 = div(fromInt32(this.aiParams[3]), fromDouble(ro_f32(0x4911a8)));
        // 0x462221: fild dword [ebx+0x18]; 0x462224: fmulp st(1), st  (st1 = st1 * st0, pop)
        const st0p = mul(st1, fromInt32(this.grossIncome));
        // 0x462226: fild dword [ebp-0x24]; 0x462229: fcompp (st0 = [ebp-0x24] vs st1 = product); 0x46222b: fnstsw ax
        const sw = fcomSW(fromInt32(salaryTotal.get() | 0), st0p);
        // fnstsw ax also stores TOP/C1/exception bits (fcomSW yields only C0/C2/C3). This ax is dead: both outcomes
        // overwrite eax before the return (taken → vt+0x158 @0x462240; not taken → 1d4 = 1d8 = 0, so vt+0x64 @0x462265).
        res =((res & 0xffff0000) | (sw & 0xffff)) | 0;
        // 0x46222d..0x462230: sahf; jae 0x46224f (CF = C0 clear); jp 0x46224f (PF = C2 set)
        if ((sw & 0x100) !== 0 && (sw & 0x400) === 0) {
          this.wantsRecruitBest = 1;                            // 0x462232: mov dword [ebx+0x1d4], 0x1
          res = this.chooseRecruitType();                   // 0x46223c..0x462240: call [vt+0x158]
          esi = (esi - ro_i32(0x490ef0 + Math.imul(res, 0x34))) | 0;   // 0x462246..0x462249: imul ecx, eax, 0x34; sub esi, [ecx+0x490ef0]
        }
      }
      // ---- 0x46224f ----
      // 0x46224f..0x46225f: cmp [ebx+0x1d4],0; jne 0x4622a2; cmp [ebx+0x1d8],0; jne 0x4622a2
      if (this.wantsRecruitBest === 0 && this.wantsRecruitThug === 0) {
        res = this.getNetIncome();                      // 0x462261..0x462265: call [vt+0x64]
        // 0x462268..0x46226d: cmp eax, 0x1e8480; jle 0x4622a2 (signed)
        // 0x46226f..0x462277: ecx = [ebx+0x23c]; cmp ecx, esi; jge 0x4622a2 (signed)
        if ((res | 0) > 0x1e8480 && (this.aiParams[11] | 0) < (esi | 0)) {
          res = (incomeGap / 2) | 0;                            // 0x462279..0x46227e: mov eax, edi; cdq; sub eax, edx; sar eax
          if (res > (salaryTotal.get() | 0)) {                 // 0x462280..0x462283: cmp eax, [ebp-0x24]; jle 0x4622a2 (signed)
            this.wantsRecruitBest = 1;                          // 0x462285: mov dword [ebx+0x1d4], 0x1
            res = this.chooseRecruitType();                 // 0x46228f..0x462293: call [vt+0x158]
            esi = (esi - ro_i32(0x490ef0 + Math.imul(res, 0x34))) | 0;   // 0x462299..0x46229c: imul ecx, eax, 0x34; sub esi, [ecx+0x490ef0]
          }
        }
      }
      // ---- 0x4622a2 ----
      // 0x4622a2..0x4622aa: ecx = [ebx+0x23c]; cmp ecx, esi; jge 0x4622bf (signed); 0x4622ac..0x4622b3: cmp [ebx+0x210],0; je
      if ((this.aiParams[11] | 0) < (esi | 0) && this.aiParams[0] !== 0) {
        this.wantsOpenBusiness = 1;                              // 0x4622b5: mov dword [ebx+0x1dc], 0x1
      }
      // ---- 0x4622bf ----
      if (this.intruderTarget !== 0) {                        // 0x4622bf..0x4622c6: cmp [ebx+0x1f4], 0; je 0x4622d4
        this.isAttackingIntruder = 1;                              // 0x4622c8: mov dword [ebx+0x1e4], 0x1; jmp 0x4622e7
      } else if (this.rivalTarget !== 0) {                 // 0x4622d4..0x4622db: cmp [ebx+0x1f0], 0; je 0x4622e7
        this.isAttackingRival = 1;                              // 0x4622dd: mov dword [ebx+0x1e8], 0x1
      }
      // ---- 0x4622e7 ----
      let took: any = false;
      if (this.aiParams[10] !== 0) {                    // 0x4622e7..0x4622ee: cmp [ebx+0x238], 0; je 0x46230a
        // 0x4622f0..0x4622f7: eax = [ebp-0x20]; movsx ecx, word [ebp-0x28]; sub eax, ecx
        res = (strength - i16(thugCount.get())) | 0;
        if (res >= 0xc) {                                 // 0x4622f9..0x4622fc: cmp eax, 0xc; jl 0x46230a (signed)
          this.isAttackingLocalPlayer = 1;                            // 0x4622fe: mov dword [ebx+0x1ec], 0x1
          took = true;                                    // 0x462308: jmp 0x46232b
        }
      }
      if (!took) {
        // ---- 0x46230a ----
        if (this.aiParams[10] !== 0) {                  // 0x46230a..0x462311: cmp [ebx+0x238], 0; je 0x46232b
          res = (strength - i16(thugCount.get())) | 0;         // 0x462313..0x46231a: eax = [ebp-0x20]; movsx ecx, word [ebp-0x28]; sub eax, ecx
          if (res < 7) {                                  // 0x46231c..0x46231f: cmp eax, 0x7; jge 0x46232b (signed)
            this.isAttackingLocalPlayer = 0;                          // 0x462321: mov dword [ebx+0x1ec], 0x0
          }
        }
      }
      // 0x46232b..0x462331: pop edi/esi/ebx; ret — eax = last value computed above (only caller sub_462590 ignores it)
      return res;
    }

    // Original: sub_4623e4 at 0x4623e4
    // vtable slot +0x148 (0x4911bc). __thiscall (ecx = this), plain `ret` (0x46245b), no stack slots.
    // Builds a CCommand_Id26 from AI params 5..9 (as float[5]) and posts it to the world.
    /** Post a command setting bribe shares from AI parameters 5..9. */
    applyBribeAllocation(): any {
      const shares = new Float32Array(5);                 // [ebp-0x14..-0x4]: float[5] stack local
      shares[0] = toFloat32(fromInt32(this.aiParams[5]));   // 0x4623ee..0x4623f4: fild dword [ebx+0x224]; fstp dword [ebp-0x14]
      shares[1] = toFloat32(fromInt32(this.aiParams[6]));   // 0x4623f7..0x4623fd: fild dword [ebx+0x228]; fstp dword [ebp-0x10]
      shares[2] = toFloat32(fromInt32(this.aiParams[7]));   // 0x462400..0x462406: fild dword [ebx+0x22c]; fstp dword [ebp-0xc]
      shares[3] = toFloat32(fromInt32(this.aiParams[8]));   // 0x462409..0x46240f: fild dword [ebx+0x230]; fstp dword [ebp-0x8]
      shares[4] = toFloat32(fromInt32(this.aiParams[9]));   // 0x462412..0x462418: fild dword [ebx+0x234]; fstp dword [ebp-0x4]
      // 0x46241b..0x462422: push 0x28; call sub_46a378 (operator new); add esp, 4; 0x462425: mov esi, eax
      let cmd: any = new CCommand_Id26().initCommandId26(this.world, shares);   // decision X2 (ctor sub_4287f0 = CCommand_Id26)
      // 0x46243b..0x46243f: ecx = ebx; call [vt+0x8]
      const issuerId = this.getObjectId();
      // 0x462442..0x462447: push eax; ecx = esi; call [vt+0x84] (ret 4)
      cmd.setIssuingPlayerId(issuerId);
      // 0x46244d..0x462451: push esi; ecx = [ebx+8]; call sub_43b297 (ret 4); eax = its result at ret 0x46245b
      return this.world.issueCommand(cmd);
    }

    // Original: sub_462460 at 0x462460
    // vtable slot +0x15c (0x4911bc). __thiscall (ecx = this, s0 = index, s1 = value), ret 8 (0x46247a).
    /** Set an AI tuning parameter (+0x210[index]). */
    setAiParam(index: any, value: any): any {
      // 0x46246d..0x462470: edx = [ebp-0x4] (this); mov [edx+4*ecx+0x210], eax
      // UNVERIFIED: no bounds check in the original; an index outside 0..12 writes past aiParams (+0x210) (all callers use 0..11).
      this.aiParams[index] = value | 0;
      return value;                                         // eax = s1 at ret 0x46247a
    }

    // Original: sub_462480 at 0x462480
    // vtable slot +0x24 (0x4911bc). __thiscall (ecx = this), plain `ret` (0x46258a), no stack slots.
    // Calls the CPlayer slot-0x24 base, then schedules events 0x44d..0x450 at world time + 60/120/180/180.
    onAddedToWorld(): any {
      const timeA = new CPtr();                // [ebp-0x24] stack CPtr (decision X2 / X3)
      const dueA = new CPtr();                // [ebp-0x20]
      const timeB = new CPtr();                // [ebp-0x1c]
      const dueB = new CPtr();                // [ebp-0x18]
      const timeC = new CPtr();                // [ebp-0x14]
      const dueC = new CPtr();                // [ebp-0x10]
      const timeD = new CPtr();                 // [ebp-0xc]
      const dueD = new CPtr();                 // [ebp-0x8]
      super.onAddedToWorld();                                    // 0x462489..0x46248b: ecx = ebx; call sub_430980 (CPlayer slot 0x24)
      // 0x462490..0x46249c: push &[ebp-0x24]; lea eax, [ebx+8]; ecx = [eax]; [ebp-0x4] = eax; call sub_43c150 (ret 4)
      // 0x4624a1..0x4624a3: mov ecx, eax; call sub_403430
      let time: any = this.world.copyGameTimeTo(timeA).getValue();
      // 0x4624a8..0x4624b1: push eax; call sub_416790; mov ecx, eax; pop eax; add eax, ecx
      let interval: any = getBaseTimeInterval();
      time = (time + interval) | 0;
      // 0x4624b3..0x4624bc: push eax; lea ecx, [ebp-0x20]; call sub_402cb0 (ret 4); push dword [eax]
      let dueTime: any = dueA.setValue(time).value;
      // 0x4624be..0x4624c9: push 0x44d; push ebx; ecx = [[ebp-0x4]] (world); call sub_43af10 (ret 0xc)
      this.world.scheduleEvent(this, 0x44d, dueTime);
      // 0x4624ce..0x4624de: push &[ebp-0x1c]; ecx = world; call sub_43c150; mov ecx, eax; call sub_403430
      time = this.world.copyGameTimeTo(timeB).getValue();
      // 0x4624e3..0x4624ec: push eax; call sub_416790; mov ecx, eax; pop eax; lea eax, [eax+2*ecx]
      interval = getBaseTimeInterval();
      time = (time + Math.imul(2, interval)) | 0;
      // 0x4624ef..0x4624f8: push eax; lea ecx, [ebp-0x18]; call sub_402cb0; push dword [eax]
      dueTime = dueB.setValue(time).value;
      // 0x4624fa..0x462505: push 0x44e; push ebx; ecx = world; call sub_43af10
      this.world.scheduleEvent(this, 0x44e, dueTime);
      // 0x46250a..0x46251a: push &[ebp-0x14]; ecx = world; call sub_43c150; mov ecx, eax; call sub_403430
      time = this.world.copyGameTimeTo(timeC).getValue();
      // 0x46251f..0x46252b: push eax; call sub_416790; mov ecx, eax; lea ecx, [ecx+2*ecx]; pop eax; add eax, ecx
      interval = getBaseTimeInterval();
      interval = Math.imul(3, interval);
      time = (time + interval) | 0;
      // 0x46252d..0x462536: push eax; lea ecx, [ebp-0x10]; call sub_402cb0; push dword [eax]
      dueTime = dueC.setValue(time).value;
      // 0x462538..0x462543: push 0x44f; push ebx; ecx = world; call sub_43af10
      this.world.scheduleEvent(this, 0x44f, dueTime);
      // 0x462548..0x462558: push &[ebp-0xc]; ecx = world; call sub_43c150; mov ecx, eax; call sub_403430
      time = this.world.copyGameTimeTo(timeD).getValue();
      // 0x46255d..0x462569: push eax; call sub_416790; mov ecx, eax; lea ecx, [ecx+2*ecx]; pop eax; add eax, ecx
      interval = getBaseTimeInterval();
      interval = Math.imul(3, interval);
      time = (time + interval) | 0;
      // 0x46256b..0x462574: push eax; lea ecx, [ebp-0x8]; call sub_402cb0; push dword [eax]
      dueTime = dueD.setValue(time).value;
      // 0x462576..0x462581: push 0x450; push ebx; ecx = world; call sub_43af10; eax = its result at ret 0x46258a
      return this.world.scheduleEvent(this, 0x450, dueTime);
    }

    // Original: sub_462590 at 0x462590
    // vtable slot +0x2c (0x4911bc, event handler). __thiscall (ecx = this, s0 = event code), ret 4.
    // Events 0x44d..0x450 run AI slots 0x130/0x134/0x138/0x148 (the first three reschedule themselves);
    // other codes go to the CPlayer base handler sub_430a58.
    onTimerEvent(eventCode: any): any {
      const timeA = new CPtr();                // [ebp-0x18] stack CPtr (decision X2 / X3)
      const dueA = new CPtr();                // [ebp-0x14]
      const timeB = new CPtr();                // [ebp-0x10]
      const dueB = new CPtr();                 // [ebp-0xc]
      const timeC = new CPtr();                 // [ebp-0x8]
      const dueC = new CPtr();                 // [ebp-0x4]
      // 0x46259a..0x46259e: movsx ebx, word [ebp+0x8]; sub ebx, 0x44d
      const eventIdx = (lo16s(eventCode) - 0x44d) | 0;
      // 0x4625a4..0x4625a7: cmp ebx, 0x3; ja 0x4626a3 (unsigned)
      if (ugt(eventIdx, 3)) {
        // ---- 0x4626a3 ----
        // 0x4626a3..0x4626a8: push dword [ebp+0x8]; ecx = esi; call sub_430a58 (ret 4); eax = its result at ret 0x4626b2
        return super.onTimerEvent(eventCode);
      }
      // 0x4625ad: jmp dword [4*ebx + 0x4911ac]; table (read-only, reko Capone_CRT_XIA_0000.asm 0x4911ac):
      //   [0] = 0x4625b4, [1] = 0x462605, [2] = 0x46264b, [3] = 0x462694
      switch (eventIdx) {
        case 0: {
          // ---- 0x4625b4 ----
          this.orderIdleUnits();                         // 0x4625b4..0x4625b8: ecx = esi; call [vt+0x130]
          // 0x4625be..0x4625cc: push &[ebp-0x18]; ecx = [esi+8]; call sub_43c150 (ret 4); mov ecx, eax; call sub_403430
          let time: any = this.world.copyGameTimeTo(timeA).getValue();
          // 0x4625d1..0x4625dd: push eax; call sub_416790; mov ecx, eax; lea ecx, [ecx+2*ecx]; pop eax; add eax, ecx
          let interval: any = getBaseTimeInterval();
          interval = Math.imul(3, interval);
          time = (time + interval) | 0;
          // 0x4625df..0x4625e8: push eax; lea ecx, [ebp-0x14]; call sub_402cb0 (ret 4); push dword [eax]
          const dueTime = dueA.setValue(time).value;
          // 0x4625ea..0x4625f3: push 0x44d; push esi; ecx = [esi+8]; call sub_43af10 (ret 0xc)
          this.world.scheduleEvent(this, 0x44d, dueTime);
          break;                                          // fall into 0x4625f8
        }
        case 1: {
          // ---- 0x462605 ----
          this.executePlan();                         // 0x462605..0x462609: ecx = esi; call [vt+0x134]
          // 0x46260f..0x46261d: push &[ebp-0x10]; ecx = [esi+8]; call sub_43c150; mov ecx, eax; call sub_403430
          let time: any = this.world.copyGameTimeTo(timeB).getValue();
          // 0x462622..0x46262e: push eax; call sub_416790; mov ecx, eax; lea ecx, [ecx+2*ecx]; pop eax; add eax, ecx
          let interval: any = getBaseTimeInterval();
          interval = Math.imul(3, interval);
          time = (time + interval) | 0;
          // 0x462630..0x462639: push eax; lea ecx, [ebp-0xc]; call sub_402cb0; push dword [eax]
          const dueTime = dueB.setValue(time).value;
          // 0x46263b..0x462644: push 0x44e; push esi; ecx = [esi+8]; call sub_43af10
          this.world.scheduleEvent(this, 0x44e, dueTime);
          break;                                          // 0x462649: jmp 0x4625f8
        }
        case 2: {
          // ---- 0x46264b ----
          this.updatePlan();                         // 0x46264b..0x46264f: ecx = esi; call [vt+0x138]
          // 0x462655..0x462663: push &[ebp-0x8]; ecx = [esi+8]; call sub_43c150; mov ecx, eax; call sub_403430
          let time: any = this.world.copyGameTimeTo(timeC).getValue();
          // 0x462668..0x462674: push eax; call sub_416790; mov ecx, eax; lea ecx, [ecx+2*ecx]; pop eax; add eax, ecx
          let interval: any = getBaseTimeInterval();
          interval = Math.imul(3, interval);
          time = (time + interval) | 0;
          // 0x462676..0x46267f: push eax; lea ecx, [ebp-0x4]; call sub_402cb0; push dword [eax]
          const dueTime = dueC.setValue(time).value;
          // 0x462681..0x46268a: push 0x44f; push esi; ecx = [esi+8]; call sub_43af10
          this.world.scheduleEvent(this, 0x44f, dueTime);
          break;                                          // 0x46268f: jmp 0x4625f8
        }
        case 3: {
          // ---- 0x462694 ----
          this.applyBribeAllocation();                         // 0x462694..0x462698: ecx = esi; call [vt+0x148]
          break;                                          // 0x46269e: jmp 0x4625f8
        }
      }
      // ---- 0x4625f8 ----
      return 1;                                           // 0x4625f8: mov eax, 0x1; ret 0x4 (0x462602)
    }

    // Original: sub_4626b5 at 0x4626b5
    // vtable slot +0x160 (0x4911bc). __thiscall (ecx = this, s0 = difficulty, low word read), ret 4 (0x462813).
    // Overwrites AI parameters through slot 0x15c (vt+0x15c(index, value)).
    /** Overwrite AI tuning parameters according to the difficulty level. */
    applyDifficulty(level: any): any {
      const difficulty = lo16u(level);                             // 0x4626bb: mov cx, word [ebp+0x8]
      if (difficulty === 0x1) {                                   // 0x4626bf..0x4626c3: cmp cx, 0x1; jne 0x46274c
        this.setAiParam(5, 0x64);                  // 0x4626c9..0x4626d1: push 0x64; push 0x5; call [vt+0x15c]
        this.setAiParam(6, 0);                     // 0x4626d7..0x4626df: push 0x0; push 0x6
        this.setAiParam(7, 0);                     // 0x4626e5..0x4626ed: push 0x0; push 0x7
        this.setAiParam(8, 0);                     // 0x4626f3..0x4626fb: push 0x0; push 0x8
        this.setAiParam(9, 0);                     // 0x462701..0x462709: push 0x0; push 0x9
        this.setAiParam(0, 0);                     // 0x46270f..0x462717: push 0x0; push 0x0
        this.setAiParam(1, 2);                     // 0x46271d..0x462725: push 0x2; push 0x1
        this.setAiParam(2, 0);                     // 0x46272b..0x462733: push 0x0; push 0x2
        // 0x462739..0x462741: push 0xa; push 0x3; call [vt+0x15c]; 0x462747: jmp 0x462811 (eax = its result)
        return this.setAiParam(3, 0xa);
      }
      if (difficulty === 0x2) {                                   // 0x46274c..0x462750: cmp cx, 0x2; je 0x462816
        // ---- 0x462816 ----
        this.setAiParam(5, 0x46);                  // 0x462816..0x46281e: push 0x46; push 0x5
        this.setAiParam(6, 0x1e);                  // 0x462824..0x46282c: push 0x1e; push 0x6
        this.setAiParam(7, 0);                     // 0x462832..0x46283a: push 0x0; push 0x7
        this.setAiParam(8, 0);                     // 0x462840..0x462848: push 0x0; push 0x8
        this.setAiParam(9, 0);                     // 0x46284e..0x462856: push 0x0; push 0x9
        this.setAiParam(0, 0);                     // 0x46285c..0x462864: push 0x0; push 0x0
        this.setAiParam(1, 2);                     // 0x46286a..0x462872: push 0x2; push 0x1
        this.setAiParam(2, 0);                     // 0x462878..0x462880: push 0x0; push 0x2
        // 0x462886..0x46288e: push 0x14; push 0x3; call [vt+0x15c]; 0x462894: jmp 0x462811
        return this.setAiParam(3, 0x14);
      }
      if (difficulty === 0x3) {                                   // 0x462756..0x46275a: cmp cx, 0x3; je 0x462899
        // ---- 0x462899 ----
        this.setAiParam(5, 0x46);                  // 0x462899..0x4628a1: push 0x46; push 0x5
        this.setAiParam(6, 0x1e);                  // 0x4628a7..0x4628af: push 0x1e; push 0x6
        this.setAiParam(7, 0);                     // 0x4628b5..0x4628bd: push 0x0; push 0x7
        this.setAiParam(8, 0);                     // 0x4628c3..0x4628cb: push 0x0; push 0x8
        this.setAiParam(9, 0);                     // 0x4628d1..0x4628d9: push 0x0; push 0x9
        this.setAiParam(0, 1);                     // 0x4628df..0x4628e7: push 0x1; push 0x0
        this.setAiParam(1, 5);                     // 0x4628ed..0x4628f5: push 0x5; push 0x1
        this.setAiParam(2, 1);                     // 0x4628fb..0x462903: push 0x1; push 0x2
        // 0x462909..0x462911: push 0x19; push 0x3; call [vt+0x15c]; 0x462917: jmp 0x462811
        return this.setAiParam(3, 0x19);
      }
      if (difficulty === 0x5) {                                   // 0x462760..0x462764: cmp cx, 0x5; je 0x46291c
        // ---- 0x46291c ----
        // 0x46291c..0x462927: push 0xffffb1e0 (-20000); push 0xb; call [vt+0x15c]; 0x46292d: jmp 0x462811
        return this.setAiParam(0xb, -20000);
      }
      if (difficulty !== 0x6) {                                   // 0x46276a..0x46276e: cmp cx, 0x6; jne 0x462811
        // 0x462811..0x462813: pop ebx; pop ebp; ret 0x4
        return;                                           // eax not set: original returns caller's stale eax
      }
      // ---- 0x462774 ----
      this.setAiParam(5, 0x46);                    // 0x462774..0x46277c: push 0x46; push 0x5
      this.setAiParam(6, 0x1e);                    // 0x462782..0x46278a: push 0x1e; push 0x6
      this.setAiParam(7, 0);                       // 0x462790..0x462798: push 0x0; push 0x7
      this.setAiParam(8, 0);                       // 0x46279e..0x4627a6: push 0x0; push 0x8
      this.setAiParam(9, 0);                       // 0x4627ac..0x4627b4: push 0x0; push 0x9
      this.setAiParam(0, 1);                       // 0x4627ba..0x4627c2: push 0x1; push 0x0
      this.setAiParam(1, 5);                       // 0x4627c8..0x4627d0: push 0x5; push 0x1
      this.setAiParam(2, 1);                       // 0x4627d6..0x4627de: push 0x1; push 0x2
      this.setAiParam(3, 0x19);                    // 0x4627e4..0x4627ec: push 0x19; push 0x3
      this.setAiParam(0xa, 1);                     // 0x4627f2..0x4627fa: push 0x1; push 0xa
      // 0x462800..0x46280b: push 0xffffb1e0 (-20000); push 0xb; call [vt+0x15c]; falls into 0x462811 (eax = its result)
      return this.setAiParam(0xb, -20000);
    }

    // Original: sub_462940 at 0x462940
    // vtable slot +0x88 (0x4911bc). __thiscall (ecx = this), plain `ret` (0x462956). Returns player index + 1.
    getPlayerNumber(): any {
      // 0x462944..0x46294a: [ebp-4] = ecx; eax = [ebp-4]; mov ax, word [eax+0xcc]; 0x462951: inc ax (16-bit)
      // UNVERIFIED: only ax is computed; the upper 16 bits of eax are the upper half of the `this` pointer
      // (_abi.json returns "eax"). The 16-bit value is returned; each caller extends ax itself.
      return ((this.playerIndex + 1) << 16) >> 16;
    }

    // Original: sub_461510 at 0x461510
    // CAIPlayer ctor: thiscall (ecx = this, s0..s2 forwarded to the CPlayer ctor sub_4305a0), ret 0xc (0x461657).
    /** Constructor (CAIPlayer). */
    initAIPlayer(cash: any, world: any, playerId: any): any {
      // 0x461517..0x461522: push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; ecx = ebx; call sub_4305a0 (ret 0xc)
      this.initPlayer(cash, world, playerId);
      setClass(this, CAIPlayer);                   // 0x461527: mov dword [ebx], 0x4911bc
      this.wantsRecruitThug = 0;                      // 0x46152d..0x46152f: xor ecx, ecx; mov [ebx+0x1d8], ecx
      this.wantsRecruitBest = 0;                      // 0x461535: mov [ebx+0x1d4], ecx
      this.isOutgunned = 0;                      // 0x46153b: mov [ebx+0x1e0], ecx
      this.wantsOpenBusiness = 0;                      // 0x461541: mov [ebx+0x1dc], ecx
      // 0x461547: call sub_46a388 (CRT clock(), crt-library.md §3.1 — NOT rand, see spec_gaps)
      const ticks = clock();
      // 0x46154c..0x461555: mov ecx, 3; cdq; idiv ecx; inc edx; mov [ebx+0x1f8], edx (signed remainder + 1)
      this.businessPreference = (((ticks | 0) % 3) + 1) | 0;
      const ticks2 = clock();               // 0x46155b: call sub_46a388 (clock)
      // 0x461560..0x461568: mov ecx, 0x270f; cdq; idiv ecx; mov [0x491178], edx (AI LCG seed, sub_461660)
      G.data_491178 = ((ticks2 | 0) % 0x270f) | 0;
      this.intruderTarget = 0;                      // 0x46156e..0x461570: xor ecx, ecx; mov [ebx+0x1f4], ecx
      this.rivalTarget = 0;                      // 0x461576: mov [ebx+0x1f0], ecx
      this.isAttackingIntruder = 0;                      // 0x46157c: mov [ebx+0x1e4], ecx
      this.isAttackingRival = 0;                      // 0x461582: mov [ebx+0x1e8], ecx
      this.isAttackingLocalPlayer = 0;                      // 0x461588: mov [ebx+0x1ec], ecx
      // 0x46158e..0x461596: push 0x3f19999a; push ecx (0); ecx = ebx; call sub_432d00 (ret 8)
      CPlayer.prototype.setBribeShare.call(this, 0, Math.fround(0.6));     // float32 bits 0x3f19999a = 0.6f
      // 0x46159b..0x4615a4: push 0x3e4ccccd; push 1; ecx = ebx; call sub_432d00
      CPlayer.prototype.setBribeShare.call(this, 1, Math.fround(0.2));     // float32 bits 0x3e4ccccd = 0.2f
      CPlayer.prototype.setBribeShare.call(this, 2, 0);                    // 0x4615a9..0x4615af: push 0; push 2; ecx = ebx; call sub_432d00 (0.0f)
      CPlayer.prototype.setBribeShare.call(this, 3, 0);                    // 0x4615b4..0x4615ba: push 0; push 3; ecx = ebx; call sub_432d00 (0.0f)
      // 0x4615bf..0x4615c8: push 0x3e4ccccd; push 4; ecx = ebx; call sub_432d00
      CPlayer.prototype.setBribeShare.call(this, 4, Math.fround(0.2));     // float32 bits 0x3e4ccccd = 0.2f
      let i: any = 0;                               // 0x4615cd: xor esi, esi
      do {
        // 0x4615cf..0x4615d4: xor ecx, ecx; movsx edx, si; mov [ebx+4*edx+0x210], ecx
        this.aiParams[i16(i)] = 0;
        i = (i + 1) & 0xffff;                 // 0x4615db: inc si
      } while (i < 0xd);                       // 0x4615dd..0x4615e1: cmp si, 0xd; jb 0x4615cf (unsigned 16-bit)
      this.aiParams[0] = 1;                   // 0x4615e3..0x4615e8: mov eax, 1; mov [ebx+0x210], eax
      this.aiParams[1] = 5;                   // 0x4615ee: mov dword [ebx+0x214], 5
      this.aiParams[2] = 1;                   // 0x4615f8: mov [ebx+0x218], eax
      this.aiParams[3] = 0x19;                // 0x4615fe: mov dword [ebx+0x21c], 0x19
      this.aiParams[4] = 0x61a80;             // 0x461608: mov dword [ebx+0x220], 0x61a80
      this.aiParams[10] = 0;                  // 0x461612: mov [ebx+0x238], ecx (0)
      this.aiParams[11] = 0;                  // 0x461618: mov [ebx+0x23c], ecx (0)
      this.aiParams[12] = 0xc;                // 0x46161e: mov dword [ebx+0x240], 0xc
      this.aiParams[5] = 0x3c;                // 0x461628: mov dword [ebx+0x224], 0x3c
      this.aiParams[6] = 0x1e;                // 0x461632: mov dword [ebx+0x228], 0x1e
      this.aiParams[7] = 0;                   // 0x46163c: mov [ebx+0x22c], ecx (0)
      this.aiParams[8] = 0;                   // 0x461642: mov [ebx+0x230], ecx (0)
      this.aiParams[9] = 0xa;                 // 0x461648: mov dword [ebx+0x234], 0xa
      return this;                               // 0x461652: mov eax, ebx; ret 0xc
    }




}
