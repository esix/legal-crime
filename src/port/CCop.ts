// CCop.js — CCop (vtable 0x480858, size 0x48; Mobiles.md §3). Batch B_423aa0.
// Strict port of: sub_423aa0, sub_423af1, sub_423b04, sub_423b22, sub_423b40, sub_423c50, sub_423c70,
// sub_423e20, sub_423e61, sub_423e74, sub_423e80, sub_423e90, sub_423fc0, sub_423fe0, sub_424000,
// sub_424020, sub_424030, sub_4240c0, sub_424160.
// Faithful port; see docs/specs/structs/_conventions.md.
// Fields (_layouts.json "CCop" + bases CMobileObject / CMapObject / CGameObject): field_0x8 (CWorld*),
// field_0x20 (u16), field_0x28 (host ptr), field_0x2c (packed int16 x @+0x2c / y @+0x2e, G1),
// field_0x3c (assigned object ptr), field_0x40 (CPoliceStation*), field_0x44 (i32 state).
//
// CCop — extra vtable method (vtable 0x480858). Batch B_extra.
// Faithful port; see docs/specs/structs/_conventions.md.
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
    // Port of sub_423af1 — PseudoC-result/sub_423af1.c; ghidra fcn.00423af1.c (absent); disasm 0x423af1
    // Vtable slot +0x24 of 0x480858; plain `ret` (0x423b03). _abi.json: params [ecx].
    onAddedToWorld(): any {
      // 0x423af5..0x423afb: [ebp-4] = ecx; ecx = [ebp-4]; call sub_4395c0 (eax = its result)
      return super.onAddedToWorld();
    }

    // Port of sub_423b04 — PseudoC-result/sub_423b04.c; ghidra fcn.00423b04.c (absent); disasm 0x423b04
    // Vtable slot +0x15c of 0x480858; `ret 4` (0x423b1f). _abi.json: params [ecx (Q1, unread), s0].
    /** Plays police sound 0x1a and triggers the building's raid handler (vt1b0). */
    raidBuilding(building: any): any {
      // 0x423b07..0x423b0b: push 0; push 0x1a; call sub_408a92 (cdecl; cleaned by `add esp, 8` at 0x423b1b)
      playGameSound(0x1a, 0);
      // 0x423b10..0x423b15: ecx = [ebp+8]; call [vt+0x1b0]. The two sub_408a92 slots are still on the stack;
      // the known slot +0x1b0 targets (CCharacter/CCadillac sub_42a438, CBusinessBuilding sub_422d82) take no
      // stack params (_abi.json), so they are not passed.
      return building.rerollBusinessType();          // eax = its result; 0x423b1b: add esp, 8; ret 4
    }

    // Port of sub_423b22 — PseudoC-result/sub_423b22.c; ghidra fcn.00423b22.c (absent); disasm 0x423b22
    // Vtable slot +0x160 of 0x480858; `ret 4` (0x423b3d). _abi.json: params [ecx (Q1, unread), s0].
    /** Plays police sound 0x1b and calls the target's arrest slot (vt1a0). */
    arrestTarget(target: any): any {
      // 0x423b25..0x423b29: push 0; push 0x1b; call sub_408a92 (cdecl; cleaned by `add esp, 8` at 0x423b39)
      playGameSound(0x1b, 0);
      // 0x423b2e..0x423b33: ecx = [ebp+8]; call [vt+0x1a0]. The two sub_408a92 slots are still on the stack
      // (§7a stack-sharing): the top slot is the 0x1b pushed @0x423b27, passed explicitly below.
      // UNVERIFIED: the leftover count depends on the runtime class of arg2. The only caller (sub_423b40
      // @0x423bd4) reaches here when arg2->vt[0x11c] != 0, i.e. CBusinessBuilding (sub_4237b0) or
      // CCharacter/CCadillac (sub_42e454 / sub_42f4e0). CCharacter/CCadillac slot +0x1a0 (sub_42e4c1, params
      // [ecx]) ignores the slot. CBusinessBuilding slot +0x1a0 (sub_420e70, params [ecx, s0], ret 4) takes 0x1b as
      // its float* out-param and stores through it (`fstp dword [ebx]` @0x420e94 / 0x420eab / 0x420ebc): an access
      // violation at address 0x1b, i.e. an original crash path (in JS `ebx.set` on the number throws). Both classes
      // are therefore ported exactly; which one occurs depends on the target of the field_0x3c command (runtime).
      return target.vt1a0(0x1b);    // eax = its result; 0x423b39: add esp, 8; ret 4
    }

    // Port of sub_423b40 — PseudoC-result/sub_423b40.c; ghidra fcn.00423b40.c (absent); disasm 0x423b40
    // Vtable slot +0x9c of 0x480858 (set assigned object); `ret 4` (0x423c15). _abi.json: params [ecx, s0].
    setCurrentCommand(command: any): any {
      if (command === 0) {                         // 0x423b48..0x423b4c: cmp dword [ebp+8], 0; jne 0x423c0a
        L_423c0a: {
          L_423bf3: {
            const eax_1 = this.assignedCommand;       // 0x423b52: mov eax, [ebx+0x3c]
            if (!eax_1) {                       // 0x423b55..0x423b57: test eax, eax; je 0x423bf3
              break L_423bf3;
            }
            // 0x423b5d..0x423b61: ecx = eax; call [vt+0x50]; 0x423b64: cmp al, 0x1c; jne 0x423bf3
            if ((eax_1.getFactoryId() & 0xff) !== 0x1c) {
              break L_423bf3;
            }
            // 0x423b6c..0x423b71: ecx = [ebx+0x3c]; call [vt+0x8c]; 0x423b77: mov esi, eax
            const esi = this.assignedCommand.getTargetObject();
            // [ebp-4]: float local written by the callee before it is read (CCop slot +0x100 = sub_4387f6:
            // `fstp dword [eax]` with eax = [ebp+8] @0x438865..0x438868, returns that pointer).
            const var_4 = localRef(0);          // UNVERIFIED: holds the caller's stale eax (`push eax` @0x423b43); never read before the callee writes it
            // 0x423b79..0x423b82: push esi; lea ecx,[ebp-4]; push ecx; ecx = ebx; call [vt+0x100]
            const eax_3 = this.getDistanceTo(var_4, esi);
            const st1 = fromDouble(eax_3.get()); // 0x423b88: fld dword [eax] (float32 value, exact; §12a)
            const st0 = fromInt32(1);           // 0x423b8a: fld1
            // 0x423b8c..0x423b90: fcompp (compare ST0 = 1.0 with ST1 = value, pop both); fnstsw ax; sahf
            const sw = fcomSW(st0, st1);
            if ((sw & 0x100) !== 0) {           // 0x423b91: jb 0x423bf3 (CF = C0: 1.0 < value, or unordered)
              break L_423bf3;
            }
            // 0x423b93..0x423b9b: ecx = esi; call [vt+0x0]; test eax, eax; jne 0x423bb6
            if (!esi.getKind()) {
              // 0x423b9d..0x423ba6: ecx = esi; call [vt+0x78]; test eax, eax; je 0x423bb6
              if (esi.getOwner()) {
                // 0x423ba8..0x423bb4: ecx = esi; call [vt+0x190]; test eax, eax; jne 0x423c18
                if (esi.getIllegalKind()) {
                  // 0x423c18..0x423c1d: push esi; ecx = ebx; call [vt+0x15c]
                  this.raidBuilding(esi);
                  // 0x423c23..0x423c2d: push 0; push 3; push ebx; ecx = [ebx+0x40]; call [vt+0x170]
                  this.policeStation.issueCopOrders(this, 3, 0);
                  break L_423c0a;               // 0x423c33: jmp 0x423c0a
                }
              }
            }
            // 0x423bb6..0x423bbf: ecx = esi; call [vt+0x0]; cmp eax, 0xb; je 0x423c35
            if (esi.getKind() === 0xb) {
              this.pursuitState = 0;               // 0x423c35: mov dword [ebx+0x44], 0
              // 0x423c3c..0x423c46: push 0; push 4; push ebx; ecx = [ebx+0x40]; call [vt+0x170]
              this.policeStation.issueCopOrders(this, 4, 0);
              break L_423c0a;                   // 0x423c4c: jmp 0x423c0a
            }
            // 0x423bc1..0x423bcd: ecx = esi; call [vt+0x11c]; test eax, eax; je 0x423bf3
            if (!esi.isUnderAttack()) {
              break L_423bf3;
            }
            // 0x423bcf..0x423bd4: push esi; ecx = ebx; call [vt+0x160]
            this.arrestTarget(esi);
            // 0x423bda..0x423be4: push 0; push 6; push ebx; ecx = [ebx+0x40]; call [vt+0x170]
            this.policeStation.issueCopOrders(this, 6, 0);
            this.pursuitState = 0;                 // 0x423bea: mov dword [ebx+0x44], 0
            break L_423c0a;                     // 0x423bf1: jmp 0x423c0a
          }
          // 0x423bf3..0x423bfd: push 0; push 1; push ebx; ecx = [ebx+0x40]; call [vt+0x170]
          this.policeStation.issueCopOrders(this, 1, 0);
          this.pursuitState = 0;                   // 0x423c03: mov dword [ebx+0x44], 0
        }
      }
      this.assignedCommand = command;                    // 0x423c0a..0x423c0d: eax = [ebp+8]; mov [ebx+0x3c], eax
      return command;                              // 0x423c15: ret 4 (eax = [ebp+8])
    }

    // Port of sub_423c50 — PseudoC-result/sub_423c50.c; ghidra fcn.00423c50.c (absent); disasm 0x423c50
    // Vtable slot +0x28 of 0x480858; plain `ret` (0x423c6d). _abi.json: params [ecx].
    onRemovedFromWorld(): any {
      CGameObject.prototype.onRemovedFromWorld.call(this);                          // 0x423c56..0x423c58: ecx = ebx; call sub_414f55
      const eax = this.assignedCommand;               // 0x423c5d: mov eax, [ebx+0x3c]
      if (!eax) {                               // 0x423c60..0x423c62: test eax, eax; je 0x423c6b
        return eax;                             // 0x423c6b: eax = 0
      }
      // 0x423c64..0x423c68: ecx = eax; call [vt+0x7c] (eax = its result)
      return eax.cancelCommand();
    }

    // Port of sub_423c70 — PseudoC-result/sub_423c70.c; ghidra fcn.00423c70.c (absent); disasm 0x423c70
    // Vtable slot +0x5c of 0x480858 (scan the 25x25 cells around the cop); plain `ret`. _abi.json: params [ecx].
    // Locals: [ebp-0x20] word = x iterator, [ebp-0x1e] word = y iterator; the dword at [ebp-0x20] (both words)
    // is pushed as one packed position argument (0x423d01, 0x423d13).
    scanSurroundings(): any {
      const ecx_1 = this.pursuitState;          // 0x423c7c..0x423c7f: eax = [ebp-0x24]; ecx = [eax+0x44]
      if (ecx_1 === 1) {                        // 0x423c82..0x423c85: cmp ecx, 1; je 0x423ded
        return this;                          // 0x423ded: eax = this (0x423c7c)
      }
      if (ecx_1 === 2) {                        // 0x423c8b..0x423c8e: cmp ecx, 2; je 0x423ded
        return this;                          // 0x423ded: eax = this
      }
      const x_1 = lo16s(this.mobileCellPos);     // 0x423c94: mov cx, word [eax+0x2c]
      // 0x423ca1..0x423ca8: dx = x + (-0xc) (16-bit add); mov word [ebp-0x20], dx
      let var_20: any = lo16s(x_1 - 0xc);
      // 0x423c9b..0x423cb1: movsx ecx, cx; add ecx, 0xc; movsx edx, dx; cmp ecx, edx; jl 0x423ded (signed)
      if (((x_1 + 0xc) | 0) < var_20) {
        return this;                          // 0x423ded: eax = this
      }
      let var_1e: any = 0;                           // [ebp-0x1e], written at 0x423cda before its first use
      let eax_end: any;
      do {
        // 0x423cc6..0x423cc9: eax = [ebp-0x14] (= this+0x2e); mov ax, word [eax]
        const y_1 = hi16s(this.mobileCellPos);
        // 0x423cd3..0x423cda: cx = y + (-0xc) (16-bit add); mov word [ebp-0x1e], cx
        var_1e = lo16s(y_1 - 0xc);
        // 0x423ccf..0x423ce3: cwde; add eax, 0xc; movsx ecx, cx; cmp eax, ecx; jl 0x423dd4 (signed)
        if (!(((y_1 + 0xc) | 0) < var_1e)) {
          // 0x423ce9..0x423cfe: esi = this+8; [ebp-0x1c] = this+0x2c; [ebp-0x18] = this+0x2e
          do {
            // 0x423d01..0x423d06: push dword [ebp-0x20]; ecx = [esi] (world); call sub_43bfb0 (ret 4)
            if (this.world.isCellInMapBounds(pack16(var_20, var_1e))) {   // 0x423d0b..0x423d0d: test eax; je 0x423dbb
              // 0x423d13..0x423d18: push dword [ebp-0x20]; ecx = [esi]; call sub_43ab00 (ret 4)
              const eax_2 = this.world.getCellObjectId(pack16(var_20, var_1e));
              // 0x423d1d..0x423d22: push eax; ecx = [esi]; call [vt+0x4]; 0x423d25: mov ebx, eax
              const ebx = this.world.getObjectById(eax_2);
              // 0x423d27..0x423d30: ecx = [ebp-0x1c]; push dword [ecx] (this->field_0x2c); ecx = ebx; call [vt+0x7c]
              // 0x423d33..0x423d35: test eax, eax; je 0x423d6c
              // 0x423d37..0x423d3f: ecx = ebx; call [vt+0x0]; test eax, eax; jne 0x423d6c
              // 0x423d41..0x423d4a: ecx = ebx; call [vt+0x78]; test eax, eax; je 0x423d6c
              // 0x423d4c..0x423d58: ecx = ebx; call [vt+0x190]; test eax, eax; je 0x423d6c
              // 0x423d5a..0x423d66: ecx = ebx; call [vt+0x1b8]; test eax, eax; jne 0x423df4
              if (ebx.isDistantFromCell(this.mobileCellPos) &&
                  !ebx.getKind() &&
                  ebx.getOwner() &&
                  ebx.getIllegalKind() &&
                  ebx.unusedQuery1b8()) {
                // 0x423df4..0x423e02: push ebx; push 2; push dword [ebp-0x24]; ecx = this->field_0x40; call [vt+0x170]
                this.policeStation.issueCopOrders(this, 2, ebx);
                this.pursuitState = 1;          // 0x423e08..0x423e0b: mov dword [eax+0x44], 1
                return this;                  // 0x423e18: ret (eax = this, 0x423e08)
              }
              // 0x423d6c..0x423d70: ecx = ebx; call [vt+0x130]; 0x423d76: mov edi, eax
              const edi = ebx.getFirstOccupant();
              if (edi) {                        // 0x423d78..0x423d7a: test edi, edi; je 0x423dbb
                // 0x423d7c..0x423d88: ecx = edi; call [vt+0x11c]; test eax, eax; je 0x423dbb
                if (edi.isUnderAttack()) {
                  // 0x423d8a..0x423d98: push edi; push 5; push dword [ebp-0x24]; ecx = this->field_0x40; call [vt+0x170]
                  this.policeStation.issueCopOrders(this, 5, edi);
                  this.pursuitState = 2;        // 0x423d9e..0x423da1: mov dword [eax+0x44], 2
                  // 0x423da8..0x423dac: push 0; push 0x1b; call sub_408a92; add esp, 8
                  playGameSound(0x1b, 0);
                  // 0x423dba: ret. UNVERIFIED: eax is whatever sub_408a92 leaves (this, from 0x423d9e, when
                  // G.data_477994 == 0; otherwise sub_41d670's result); sub_408a92 is "returns: none" in _abi.json.
                  return;                       // eax not set: original returns caller's stale eax
                }
              }
            }
            var_1e = lo16s(var_1e + 1);         // 0x423dbb: inc word [ebp-0x1e]
            // 0x423dbf..0x423dce: eax = movsx word [this+0x2e] + 0xc; ecx = movsx [ebp-0x1e]; cmp; jge 0x423d01 (signed)
          } while (((hi16s(this.mobileCellPos) + 0xc) | 0) >= var_1e);
        }
        var_20 = lo16s(var_20 + 1);             // 0x423dd4: inc word [ebp-0x20]
        // 0x423dd8..0x423de7: eax = movsx word [this+0x2c] + 0xc; ecx = movsx [ebp-0x20]; cmp; jge 0x423cc6 (signed)
        eax_end = (lo16s(this.mobileCellPos) + 0xc) | 0;
      } while (eax_end >= var_20);
      return eax_end;                           // 0x423ded..0x423df3: ret (eax = movsx [this+0x2c] + 0xc)
    }

    // Port of sub_423e20 — PseudoC-result/sub_423e20.c; ghidra fcn.00423e20.c (absent); disasm 0x423e20
    // Vtable slot +0x10 of 0x480858; `ret 8` (0x423e5e). _abi.json: params [ecx, s0, s1] (s1 never read).
    drawInfoPanel(surface: any, shiftHeld: any): any {
      let ebx: any = 0;                              // 0x423e2c: xor ebx, ebx
      do {
        // 0x423e2e..0x423e31: push ebx; ecx = esi (not read by sub_437760, _abi.json); call sub_437760 (ret 4)
        clearGameHudButton(ebx);
        ebx = (ebx + 1) | 0;                    // 0x423e36: inc ebx
      } while ((ebx >>> 0) < 9);                // 0x423e37..0x423e3a: cmp ebx, 9; jb 0x423e2e (unsigned)
      // 0x423e3c..0x423e43: push -1; push 0x1e8; push 0x113 (arguments of sub_437780 below)
      // 0x423e48..0x423e4d: ecx = [ebp-4]; call [vt+0x68] (CCop slot +0x68 = sub_424030, no stack params)
      const eax_1 = this.getSpriteId();
      // 0x423e50..0x423e54: cwde; push eax; ecx = esi; call sub_437780 (ret 0x10; eax = its result)
      return surface.drawSprite(lo16s(eax_1), 0x113, 0x1e8, -1);
    }

    // Port of sub_423e61 — PseudoC-result/sub_423e61.c; ghidra fcn.00423e61.c (absent); disasm 0x423e61
    // Vtable slot +0xfc of 0x480858; `ret 4` (0x423e71). _abi.json: params [ecx (Q1, unread), s0 (unread)];
    // returns none.
    onDestroyed(killer: any): any {
      // 0x423e64..0x423e68: push 0; push 2; call sub_408a92; 0x423e6d: add esp, 8
      playGameSound(2, 0);
      return;                                   // eax not set: original returns caller's stale eax
    }

    // Port of sub_423e74 — PseudoC-result/sub_423e74.c; ghidra fcn.00423e74.c (absent); disasm 0x423e74
    // Vtable slot +0x108 of 0x480858; plain `ret`. _abi.json: params [ecx (Q1, unread)].
    getShotsPerAttack(): any {
      return 3;                                 // 0x423e77: mov eax, 3; 0x423e7d: ret
    }

    // Port of sub_423e80 — PseudoC-result/sub_423e80.c; ghidra fcn.00423e80.c (absent); disasm 0x423e80
    // Vtable slot +0x164 of 0x480858; plain `ret`. _abi.json: params [ecx (Q1, unread)].
    /** Constant stub returning 5. */
    getCopTypeCode(): any {
      return 5;                                 // 0x423e83: mov eax, 5; 0x423e89: ret
    }

    // Port of sub_423e90 — PseudoC-result/sub_423e90.c; ghidra fcn.00423e90.c (absent); disasm 0x423e90
    // Vtable slot +0x114 of 0x480858; `ret 4` (0x423e99). _abi.json: params [ecx (Q1, unread), s0 (unread)].
    getHitChance(distance: any): any {
      return 0x32;                              // 0x423e93: mov eax, 0x32; 0x423e99: ret 4
    }

    // Port of sub_423fc0 — PseudoC-result/sub_423fc0.c; ghidra fcn.00423fc0.c (absent); disasm 0x423fc0
    // Vtable slot +0x0 of 0x480858 (GetKind); plain `ret`. _abi.json: params [ecx (Q1, unread)].
    getKind(): any {
      return 0xc;                               // 0x423fc3: mov eax, 0xc; 0x423fc9: ret
    }

    // Port of sub_423fe0 — PseudoC-result/sub_423fe0.c; ghidra fcn.00423fe0.c (absent); disasm 0x423fe0
    // Vtable slot +0x18 of 0x480858 (GetName); plain `ret`. _abi.json: params [ecx (Q1, unread)].
    getTypeName(): any {
      // 0x423fe3..0x423fec: push 0; push 0x20; ecx = 0x4a0cc0 (string table); call sub_467000 (ret 8)
      return G.data_4a0cc0.getString(0x20, 0);   // eax = its result; 0x423ff2: ret
    }

    // Port of sub_424000 — PseudoC-result/sub_424000.c; ghidra fcn.00424000.c (absent); disasm 0x424000
    // Vtable slot +0x60 of 0x480858 (GetPos); plain `ret`. _abi.json: params [ecx].
    getPosition(): any {
      return this.mobileCellPos;                   // 0x424004..0x42400a: eax = [ecx+0x2c] (32-bit); 0x424010: ret
    }

    // Port of sub_424020 — PseudoC-result/sub_424020.c; ghidra fcn.00424020.c (absent); disasm 0x424020
    // Vtable slot +0x64 of 0x480858; plain `ret`. _abi.json: params [ecx (Q1, unread)].
    getFootprintSize(): any {
      return 0;                                 // 0x424023: xor eax, eax; 0x424026: ret
    }

    // Port of sub_424030 — PseudoC-result/sub_424030.c; ghidra fcn.00424030.c (absent); disasm 0x424030
    // Vtable slot +0x68 of 0x480858 (sprite index); plain `ret`. _abi.json: params [ecx (Q1, unread)].
    getSpriteId(): any {
      return 0x9dc;                             // 0x424033: mov eax, 0x9dc; 0x424039: ret
    }

    // Port of sub_4240c0 — PseudoC-result/sub_4240c0.c; ghidra fcn.004240c0.c (absent); disasm 0x4240c0
    // Vtable slot +0xa0 of 0x480858 (get assigned object); plain `ret`. _abi.json: params [ecx].
    getCurrentCommand(): any {
      return this.assignedCommand;                   // 0x4240c4..0x4240ca: eax = [ecx+0x3c]; 0x4240d0: ret
    }

    // Port of sub_424160 — PseudoC-result/sub_424160.c; ghidra fcn.00424160.c (absent); disasm 0x424160
    // Vtable slot +0x134 of 0x480858 (SetPos); `ret 4` (0x424173). _abi.json: params [ecx, s0].
    setCellPosition(packedPos: any): any {
      // 0x424167..0x42416d: eax = [ebp+8]; ecx = [ebp-4]; mov [ecx+0x2c], eax
      this.mobileCellPos = packedPos | 0;
      return packedPos;                              // 0x424173: ret 4 (eax = [ebp+8])
    }

    // Port of sub_423ea0 — PseudoC-result/sub_423ea0.c (absent); ghidra fcn.00423ea0.c (absent); disasm 0x423ea0
    // Vtable slot +0xf8 of 0x480858. No stack args (ret at 0x423ea9); ecx not read.
    // _abi.json: params [ecx] (Q1).
    getMaxHitPoints(): any {
      return 0xa; // 0x423ea3: mov eax, 0xa; 0x423ea9: ret
    }

    // Port of sub_423aa0 — PseudoC-result/sub_423aa0.c; ghidra fcn.00423aa0.c; disasm 0x423aa0
    // CCop ctor (this, world, host, station); `ret 0xc` (0x423aee). _abi.json: params [ecx, s0, s1, s2].
    /** Constructor (CCop). */
    initCop(world: any, host: any, station: any): any {
      // 0x423aa6..0x423aae: push [ebp+0xc]; push [ebp+8]; ecx = ebx; call sub_423f80 (CMobileObject ctor, ret 8)
      this.initMobileObject(world, host);
      setClass(this, CCop);                   // 0x423ab3: mov dword [ebx], 0x480858
      this.assignedCommand = 0;                       // 0x423ab9: mov dword [ebx+0x3c], 0
      this.policeStation = station;                    // 0x423ac0..0x423ac3: eax = [ebp+0x10]; mov [ebx+0x40], eax
      // 0x423ac6..0x423acb: ecx = [ebx+0x28] (host); call [vt+0x60] (GetPos)
      this.mobileCellPos = this.hostObject.getPosition() | 0;   // 0x423ace: mov [ebx+0x2c], eax
      // 0x423ad1..0x423ad7: push ebx; ecx = [ebx+0x28]; call [vt+0x80] (attach mobile)
      this.hostObject.addOccupant(this);
      this.hitPoints = 0xa;                     // 0x423add: mov word [ebx+0x20], 0xa
      this.pursuitState = 0;                       // 0x423ae3: mov dword [ebx+0x44], 0
      return this;                               // 0x423aea: mov eax, ebx; ret 0xc
    }
}
