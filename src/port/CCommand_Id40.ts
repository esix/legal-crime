// CCommand_Id40 — vtable 0x4855a8, base CCommand_Id23 0x483a60, size 0x60, factory id 0x28
// (ControlsCommands.md §3.9). No own fields (size 0x60 = CCommand_Id23). Execute (+0x2c) is the inherited
// sub_428500; its own slot +0x88 (sub_42f6e0) reads only +0x28 (actor) and +0x2c (target).
// Faithful port; see docs/specs/structs/_conventions.md.
// sub_42f6e0 notes:
// [ebp-0x10] = &this->field_0x28 and [ebp-0x8] / [ebp-0x4] = &this->field_0x2c / &this->field_0x28: only
// dereferenced (field_0x28 = actor, field_0x2c = target below). Locals: [ebp-0x314] float (distance out-param),
// [ebp-0x110], [ebp-0x210], [ebp-0x310] char[0x100] sprintf buffers.
// Virtual slot targets used (stack slots per _abi.json):
//   actor (CCharacter 0x485320 / CCadillac 0x48563c): +0x54 sub_4387a2 (0), +0x78 sub_402950 (0),
//     +0x100 sub_4387f6 (2, ret 8, returns its out-param), +0x18 sub_42fa00 / sub_42fd30 (0),
//     +0x1cc sub_42fb60 (0), +0x1d0 sub_42fb80 (1), +0x1d4 sub_42fba0 (0).
//   target: +0 type id (CBusinessBuilding 0, CHotelHQ 9), +0x60 sub_402910 / sub_424230 (0), +0x78 sub_402950 (0),
//     +0x184 CBusinessBuilding sub_422224 (0), +0x1a8 CBusinessBuilding sub_423861 (0).
//   player (CPlayer / CLocalPlayer / CAIPlayer): +0x60 sub_432b80 (0), +0x68 sub_430790 (1), +0x6c sub_430860 (1),
//     +0x74 sub_432ba0 (0). (CNetPlayerSlot 0x48df50 has different slot shapes — network deferred.)
// The `stack depth disagrees at 0x42f849` note in _abi.json: every path restores esp with `mov esp, ebp` (0x42f853).
// <imports>
import { G } from "../runtime/globals.js";
import { localRef } from "../runtime/mem.js";
import { fcomSW, fromDouble, fromInt32 } from "../runtime/x87.js";
import { CCommandEx, CCommand_Id23, setClass } from "./classes.ts";
import { sprintf, crtOperatorDelete } from "./crt.js";
import { postGameMessage, playGameSound, formatNumberWithSpaces } from "./free_407e51.js";
// </imports>

// vtable 0x4855a8
export class CCommand_Id40 extends CCommand_Id23 {
    // Port of sub_42f6e0 — PseudoC-result/sub_42f6e0.c; ghidra fcn.0042f6e0.c (absent); disasm 0x42f6e0
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x42f856), no stack slots.
    finishCommand(): any {
      end: {
        // 0x42f6ee..0x42f6fd: eax = &[ebx+0x28]; ecx = [eax]; [ebp-0x10] = eax; call [vt+0x54]; test eax; je 0x42f849
        if (!this.field_0x28.isAlive()) {
          break end;
        }
        const eax_1 = this.field_0x2c;         // 0x42f703: eax = [ebx+0x2c]
        if (!eax_1) {                         // 0x42f706..0x42f708: test eax, eax; je 0x42f849
          break end;
        }
        // [ebp-0x314]: uninitialised float local, written by the callee (sub_4387f6: `fstp dword [eax]` with
        // eax = [ebp+8] @0x438865..0x438868, returns that pointer).
        const var_314 = localRef(0);
        // 0x42f70e..0x42f71d: push eax (target); lea eax,[ebp-0x314]; push eax; ecx = [[ebp-0x10]]; call [vt+0x100]
        const eax_2 = this.field_0x28.getDistanceTo(var_314, eax_1);
        const st1 = fromDouble(eax_2.get());  // 0x42f723: fld dword [eax] (float32 value, exact; §12a)
        const st0 = fromInt32(1);             // 0x42f725: fld1
        // 0x42f727..0x42f72b: fcompp (compare ST0 = 1.0 with ST1 = distance, pop both); fnstsw ax; sahf
        const sw = fcomSW(st0, st1);
        // 0x42f72c: jb 0x42f849 — CF = C0, set when 1.0 < distance or unordered.
        if ((sw & 0x100) !== 0) {
          break end;
        }
        l857: {
          // 0x42f732..0x42f741: eax = &[ebx+0x2c]; [ebp-8] = eax; ecx = target; call [vt+0x78]; test eax; je 0x42f763
          if (this.field_0x2c.getOwner()) {
            const eax_3 = this.field_0x2c.getOwner();   // 0x42f743..0x42f74a: target->vt[0x78]()
            // 0x42f74d: push eax (saved); 0x42f74e..0x42f755: ecx = actor; call [vt+0x78]; 0x42f758..0x42f75a: ecx = eax; pop eax
            const ecx_3 = this.field_0x28.getOwner();
            if (eax_3 !== ecx_3) {            // 0x42f75b..0x42f75d: cmp eax, ecx; jne 0x42f857
              break l857;
            }
          }
          const eax_4 = this.field_0x2c.getOwner();     // 0x42f763..0x42f76a: target->vt[0x78]()
          // 0x42f76d: push eax (saved); 0x42f76e..0x42f775: ecx = actor; call [vt+0x78]; 0x42f778..0x42f77a: ecx = eax; pop eax
          const ecx_4 = this.field_0x28.getOwner();
          if (eax_4 !== ecx_4) {              // 0x42f77b..0x42f77d: cmp eax, ecx; jne 0x42f849
            break end;
          }
          // 0x42f783..0x42f78f: ecx = target; call [vt+0]; cmp eax, 9; je 0x42f7b8
          if (this.field_0x2c.getKind() !== 9) {
            // 0x42f791..0x42f79c: ecx = target; call [vt+0]; test eax, eax; jne 0x42f849
            if (this.field_0x2c.getKind()) {
              break end;
            }
            // 0x42f7a2..0x42f7b2: ecx = target; call [vt+0x1a8]; cmp eax, 3; jne 0x42f849
            if (this.field_0x2c.getBusinessCategory() !== 3) {
              break end;
            }
          }
          // 0x42f7b8..0x42f7c5: ecx = actor; call [vt+0x1cc]; esi = eax
          const esi_1 = this.field_0x28.getCarriedMoney();
          // 0x42f7c7: push esi — left on the stack by actor->vt[0x78] (plain `ret`) and consumed as the
          // stack argument of player->vt[0x68] (sub_430790, ret 4) @0x42f7d8 (stack sharing, §7a).
          // 0x42f7c8..0x42f7d2: ecx = actor; call [vt+0x78]; edi = eax
          const edi_1 = this.field_0x28.getOwner();
          edi_1.addIncome(esi_1);     // 0x42f7d4..0x42f7d8: ecx = edi; call [vt+0x68]
          this.field_0x28.clearCarriedMoney();   // 0x42f7db..0x42f7e2: ecx = actor; call [vt+0x1d4]
          const eax_5 = this.field_0x28.getOwner();     // 0x42f7e8..0x42f7ef: actor->vt[0x78]()
          // 0x42f7f2: push eax (saved); 0x42f7f3..0x42f7f6: ecx = [ebx+8] (world); call sub_43c184; ecx = eax; pop eax
          const ecx_5 = this.field_0x8.getLocalPlayer();
          if (eax_5 !== ecx_5) {              // 0x42f7fe..0x42f800: cmp eax, ecx; jne 0x42f849
            break end;
          }
          if (esi_1 <= 0) {                     // 0x42f802..0x42f804: test esi, esi; jle 0x42f849 (signed)
            break end;
          }
          // 0x42f806: push esi — actor->vt[0x18] (plain `ret`) does not consume it; it stays on the stack as
          // sprintf's 4th argument (stack sharing, §7a). Format = string group 0x1d entry 0x16 ("%s ... $%ld").
          // 0x42f807..0x42f80e: ecx = actor; call [vt+0x18] (name pointer)
          const eax_6 = this.field_0x28.getTypeName();
          // 0x42f811..0x42f81b: push eax; push 0x16; push 0x1d; ecx = 0x4a0cc0; call sub_467000 (ret 8)
          const eax_7 = G.data_4a0cc0.getString(0x1d, 0x16);
          const var_110 = new Int8Array(0x100);   // stack char [ebp-0x110..ebp-0x11]; written by sprintf below
          // 0x42f820..0x42f828: push eax; lea ecx,[ebp-0x110]; push ecx; call sub_46956c (sprintf, caller cleanup)
          sprintf(var_110, eax_7, eax_6, esi_1);
          // 0x42f82d..0x42f833: lea ecx,[ebp-0x110]; push ecx
          // 0x42f834..0x42f83b: ecx = [[ebp-8]] (target); call [vt+0x60]
          const eax_8 = this.field_0x2c.getPosition();
          // 0x42f83e..0x42f841: push eax; push 0; call sub_408a70 (reads its 3 own slots)
          postGameMessage(0, eax_8, var_110);
          // 0x42f846: add esp, 0x1c (esi, name, fmt, buf, buf, position, 0)
          break end;
        }
        // 0x42f857: xor esi, esi
        let esi: any = 0;
        // 0x42f859..0x42f862: ecx = [ebx+0x2c]; call [vt+0]; test eax, eax; jne 0x42f873
        if (!this.field_0x2c.getKind()) {
          // 0x42f864..0x42f86f: ecx = [ebx+0x2c]; call [vt+0x184]; esi = eax (CBusinessBuilding sub_422224)
          esi = this.field_0x2c.collectIncome();
        } else if (this.field_0x2c.getKind() === 9) {   // 0x42f873..0x42f87d: call [vt+0]; cmp eax, 9; jne 0x42f8ae
          // 0x42f87f..0x42f887: ecx = [ebx+0x2c]; call [vt+0x78]; edi = eax
          let edi_2: any = this.field_0x2c.getOwner();
          esi = edi_2.getCash();    // 0x42f889..0x42f890: ecx = edi; call [vt+0x60]; esi = eax
          const ecx_6 = 0;                    // 0x42f892: xor ecx, ecx
          if (esi > ecx_6) {                  // 0x42f894..0x42f896: cmp esi, ecx; jg 0x42f89c (signed)
            // 0x42f89c: push esi — left on the stack by target->vt[0x78] (plain `ret`) and consumed by
            // player->vt[0x6c] (sub_430860, ret 4) @0x42f8ab (stack sharing, §7a).
            // 0x42f89d..0x42f8a5: ecx = [ebx+0x2c]; call [vt+0x78]; edi = eax
            edi_2 = this.field_0x2c.getOwner();
            edi_2.spendMoney(esi);   // 0x42f8a7..0x42f8ab: ecx = edi; call [vt+0x6c]
          } else {
            esi = ecx_6;                      // 0x42f898..0x42f89a: mov esi, ecx; jmp 0x42f8ae
          }
        }
        if (!esi) {                           // 0x42f8ae..0x42f8b0: test esi, esi; je 0x42f849
          break end;
        }
        // 0x42f8b2..0x42f8bd: push esi; lea ecx,[ebx+0x28]; [ebp-4] = ecx; ecx = actor; call [vt+0x1d0] (ret 4)
        this.field_0x28.addCarriedMoney(esi);
        const eax_9 = this.field_0x28.getOwner();       // 0x42f8c3..0x42f8ca: actor->vt[0x78]()
        // 0x42f8cd: push eax (saved); 0x42f8ce..0x42f8d1: ecx = [ebx+8] (world); call sub_43c184; ecx = eax; pop eax
        const ecx_9 = this.field_0x8.getLocalPlayer();
        if (eax_9 !== ecx_9) {                // 0x42f8d9..0x42f8db: cmp eax, ecx; je 0x42f95a
          const eax_10 = this.field_0x2c.getOwner();    // 0x42f8dd..0x42f8e2: target->vt[0x78]()
          // 0x42f8e5: push eax (saved); 0x42f8e6..0x42f8e9: ecx = [ebx+8] (world); call sub_43c184; ecx = eax; pop eax
          const ecx_10 = this.field_0x8.getLocalPlayer();
          if (eax_10 !== ecx_10) {            // 0x42f8f1..0x42f8f3: cmp eax, ecx; jne 0x42f849
            break end;
          }
          // 0x42f8f9..0x42f8ff: push esi; call sub_408ad0 (cdecl); add esp, 4
          const eax_11 = formatNumberWithSpaces(esi);
          // 0x42f902: push eax (sprintf's 4th argument)
          // 0x42f903..0x42f90d: ecx = [[ebp-4]] (actor); call [vt+0x78]; edi = eax
          const edi_3 = this.field_0x28.getOwner();
          const eax_12 = edi_3.getName();   // 0x42f90f..0x42f913: ecx = edi; call [vt+0x74] (player name)
          // 0x42f916..0x42f920: push eax; push 0x15; push 0x1d; ecx = 0x4a0cc0; call sub_467000 (ret 8)
          const eax_13 = G.data_4a0cc0.getString(0x1d, 0x15);
          const var_210 = new Int8Array(0x100);   // stack char [ebp-0x210..ebp-0x111]; written by sprintf below
          // 0x42f925..0x42f92d: push eax; lea ecx,[ebp-0x210]; push ecx; call sub_46956c (sprintf, caller cleanup)
          sprintf(var_210, eax_13, eax_12, eax_11);
          playGameSound(0x35, 0);                // 0x42f932..0x42f936: push 0; push 0x35; call sub_408a92 (caller cleanup)
          // 0x42f93b..0x42f941: lea ecx,[ebp-0x210]; push ecx
          // 0x42f942..0x42f947: ecx = [ebx+0x2c]; call [vt+0x60]
          const eax_14 = this.field_0x2c.getPosition();
          // 0x42f94a..0x42f94d: push eax; push 1; call sub_408a70 (reads its 3 own slots)
          postGameMessage(1, eax_14, var_210);
          // 0x42f952: add esp, 0x24 (money string, name, fmt, buf, 0x35, 0, buf, position, 1); 0x42f955: jmp 0x42f849
          break end;
        }
        // 0x42f95a..0x42f960: push esi; call sub_408ad0 (cdecl); add esp, 4
        const eax_15 = formatNumberWithSpaces(esi);
        // 0x42f963: push eax (sprintf's 4th argument)
        // 0x42f964..0x42f96c: ecx = [ebx+0x2c] (target); call [vt+0x78]; edi = eax
        const edi_4 = this.field_0x2c.getOwner();
        const eax_16 = edi_4.getName();   // 0x42f96e..0x42f972: ecx = edi; call [vt+0x74] (player name)
        // 0x42f975..0x42f97f: push eax; push 0x14; push 0x1d; ecx = 0x4a0cc0; call sub_467000 (ret 8)
        const eax_17 = G.data_4a0cc0.getString(0x1d, 0x14);
        const var_310 = new Int8Array(0x100);     // stack char [ebp-0x310..ebp-0x211]; written by sprintf below
        // 0x42f984..0x42f98c: push eax; lea ecx,[ebp-0x310]; push ecx; call sub_46956c (sprintf, caller cleanup)
        sprintf(var_310, eax_17, eax_16, eax_15);
        playGameSound(0x35, 0);                  // 0x42f991..0x42f995: push 0; push 0x35; call sub_408a92 (caller cleanup)
        // 0x42f99a..0x42f9a0: lea ecx,[ebp-0x310]; push ecx
        // 0x42f9a1..0x42f9a6: ecx = [ebx+0x2c]; call [vt+0x60]
        const eax_18 = this.field_0x2c.getPosition();
        // 0x42f9a9..0x42f9ac: push eax; push 0; call sub_408a70 (reads its 3 own slots)
        postGameMessage(0, eax_18, var_310);
        // 0x42f9b1: add esp, 0x24; 0x42f9b4: jmp 0x42f849
      }
      return super.finishCommand();                 // 0x42f849..0x42f84b: ecx = ebx; call sub_4286f0 (eax = its result)
    }

    // Port of sub_42fce0 — PseudoC-result/sub_42fce0.c; ghidra fcn.0042fce0.c (absent); disasm 0x42fce0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x28;                            // 0x42fce3: mov al, 0x28
    }

    // Port of sub_42fcf0 — PseudoC-result/sub_42fcf0.c; ghidra fcn.0042fcf0.c (absent); disasm 0x42fcf0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42fd26).
    destroyCommand(flags: any): any {
      if (this) {                              // 0x42fcf6..0x42fcf8: test ebx, ebx; je 0x42fd22
        setClass(this, CCommand_Id40);               // 0x42fcfa: mov dword [ebx], 0x4855a8
        setClass(this, CCommand_Id23);               // 0x42fd00: mov dword [ebx], 0x483a60 (CCommand_Id23, inlined)
        setClass(this, CCommandEx);               // 0x42fd06: mov dword [ebx], 0x480bac (CCommandEx, inlined)
        this.destructCommand();                      // 0x42fd0c..0x42fd0e: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x42fd13..0x42fd17: test byte [ebp+8], 1; je 0x42fd22
          crtOperatorDelete(this);                    // 0x42fd19..0x42fd1f: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                             // 0x42fd22: mov eax, ebx
    }

    // Port of sub_42fc60 — PseudoC-result/sub_42fc60.c; ghidra fcn.0042fc60.c; disasm 0x42fc60
    // ctor: thiscall (this, world, target, actor, s3), ret 0x10 (0x42fc82). The 4th stack slot (s3, [ebp+0x14])
    // is popped but never read (_abi.json: 4 slots; ghidra/PseudoC show 3).
    /** Constructor (CCommand_Id40). */
    initCommandId40(world: any, target: any, actor: any, arg5: any): any {
      // 0x42fc66..0x42fc73: push 0; push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; ecx = ebx;
      // call sub_4284b0 (CCommand_Id23 ctor, ret 0x10) -> mode 0
      this.initCommandId23(world, target, actor, 0);
      setClass(this, CCommand_Id40);                 // 0x42fc78: mov dword [ebx], 0x4855a8
      return this;                             // 0x42fc7e: mov eax, ebx
    }

    // Port of sub_430470 — PseudoC-result/sub_430470.c; ghidra fcn.00430470.c; disasm 0x430470
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430487).
    /** Default constructor (CCommand_Id40). */
    initCommandId40Default(): any {
      this.initCommandId23Default();                        // 0x430476..0x430478: ecx = ebx; CCommand_Id23 default ctor
      setClass(this, CCommand_Id40);                 // 0x43047d: mov dword [ebx], 0x4855a8
      return this;                             // 0x430483: mov eax, ebx
    }
}

