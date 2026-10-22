// CCommand_Id38 — vtable 0x485514, base CCommand_Id23 0x483a60, size 0x60, factory id 0x26
// (ControlsCommands.md §3.8). No own fields (size 0x60 = CCommand_Id23). Execute (+0x2c) is the inherited
// sub_428500; its own slot +0x88 (sub_42ed10) reads only +0x28 (actor).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { lo16u } from "../runtime/mem.js";
import { CCommandEx, CCommand_Id23, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x485514
export class CCommand_Id38 extends CCommand_Id23 {
    // Port of sub_42ed10 — PseudoC-result/sub_42ed10.c; ghidra fcn.0042ed10.c (absent); disasm 0x42ed10
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x42ede8), no stack slots.
    // [ebp-8] = this; [ebp-4] = &this->field_0x28 (only dereferenced: field_0x28 below).
    // Actor slots: CCharacter/CCadillac +0x12c = sub_424120 (returns +0x28 host, plain `ret`); the host's +0x88 =
    // sub_402980 (&embedded CObList) for buildings; CObList slot +0 = sub_4169b0 (ecx, s0, s1), ret 8.
    finishCommand(): any {
      // 0x42ed1c..0x42ed26: eax = [ebp-8] + 0x28; ecx = [eax]; test ecx, ecx; [ebp-4] = eax
      const ecx = this.field_0x28;
      if (ecx) {                              // 0x42ed29: je 0x42edda
        if (ecx.isAlive()) {          // 0x42ed2f..0x42ed36: call [vt+0x54]; test eax, eax; je 0x42edda
          // 0x42ed3c..0x42ed49: ecx = [[ebp-4]]; call [vt+0x12c]; ebx = eax
          let ebx: any = this.field_0x28.getHostObject();
          // 0x42ed4b..0x42ed54: ecx = ebx; call [vt+0]; cmp eax, 5; je 0x42edda
          if (ebx.getKind() !== 5) {
            // 0x42ed5a..0x42ed67: ecx = [[ebp-4]]; call [vt+0x12c]; ebx = eax
            ebx = this.field_0x28.getHostObject();
            const esi = ebx.getOccupantList();   // 0x42ed69..0x42ed73: ecx = ebx; call [vt+0x88]; esi = eax
            if (esi) {                        // 0x42ed75..0x42ed77: test esi, esi; je 0x42edda
              let edi: any = 0;                    // 0x42ed79: xor edi, edi
              // 0x42ed7b..0x42ed84: push edi (0); push 4; ecx = esi; call [vt+0]; ebx = eax
              ebx = esi.seek(4, edi);
              if (ebx) {                      // 0x42ed86..0x42ed88: test ebx, ebx; je 0x42edda
                do {
                  // 0x42ed8a..0x42ed97: ecx = ebx; call [vt+0]; ecx = 5; cmp eax, ecx; jne 0x42edc5
                  if (ebx.getKind() === 5) {
                    // 0x42ed99..0x42edaa: ecx = ebx; call [vt+0x18c]; ecx = 5; cmp eax, ecx; jne 0x42edc5
                    if (ebx.getUnitType() === 5) {
                      // 0x42edac..0x42edb6: ecx = [ebp-8]; push dword [ecx+0x28]; ecx = ebx; call [vt+0x1fc]
                      // Slot +0x1fc exists only in the CCadillac vtable 0x48563c (sub_42ee90, ret 4); +0x18c is
                      // sub_42fac0 = unit type (+0xb0). Only CCadillac reaches here: of the vtables with a slot +0x18c
                      // (_vtables.json), slot +0 returns 5 only for CCharacter / CCadillac (sub_42f9f0 @0x42f9f3: mov eax, 5;
                      // CFootprintObject / CBlockBase / CCityBlock return 3, CBusinessBuilding 0), and a CCharacter's +0xb0
                      // is the type its ctor sub_42a150 stores @0x42a2a6 (the other +0xb0 stores, 0x420cf2 CBusinessBuilding
                      // ctor, 0x45eca3 = 1, 0x45eef6 net peer, 0x466e3a = 3, byte 0/1 @0x449c11 / 0x44f813, never make it 5),
                      // which is never 5 at the nine non-CCadillac call sites (0x4041b1 / 0x4044ec: 0;
                      // 0x4041f1 / 0x40452c: 1; 0x41fcc7 / 0x420097: 7; 0x467fb6: 2; 0x427609 only when the type != 5 by
                      // 0x4275c8; 0x4675da only when the word != 5 by 0x46758a); CCadillac's ctor passes 5 (0x42edfa).
                      if (ebx.boardPassenger(this.field_0x28)) {   // 0x42edbc..0x42edbe: test eax, eax; je 0x42edc5
                        edi = 1;              // 0x42edc0: mov edi, 1
                      }
                    }
                  }
                  // 0x42edc5..0x42edcf: push 0; push 5; ecx = esi; call [vt+0]; ebx = eax
                  ebx = esi.seek(5, 0);
                  if (!ebx) {                 // 0x42edd1..0x42edd3: test ebx, ebx; je 0x42edda
                    break;
                  }
                } while (lo16u(edi) === 0);   // 0x42edd5..0x42edd8: test di, di; je 0x42ed8a
              }
            }
          }
        }
      }
      return super.finishCommand();               // 0x42edda..0x42eddd: ecx = [ebp-8]; call sub_4286f0 (eax = its result)
    }

    // Port of sub_42fc90 — PseudoC-result/sub_42fc90.c; ghidra fcn.0042fc90.c (absent); disasm 0x42fc90
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x26;                            // 0x42fc93: mov al, 0x26
    }

    // Port of sub_42fca0 — PseudoC-result/sub_42fca0.c; ghidra fcn.0042fca0.c (absent); disasm 0x42fca0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x42fcd6).
    destroyCommand(flags: any): any {
      if (this) {                              // 0x42fca6..0x42fca8: test ebx, ebx; je 0x42fcd2
        setClass(this, CCommand_Id38);               // 0x42fcaa: mov dword [ebx], 0x485514
        setClass(this, CCommand_Id23);               // 0x42fcb0: mov dword [ebx], 0x483a60 (CCommand_Id23, inlined)
        setClass(this, CCommandEx);               // 0x42fcb6: mov dword [ebx], 0x480bac (CCommandEx, inlined)
        this.destructCommand();                      // 0x42fcbc..0x42fcbe: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x42fcc3..0x42fcc7: test byte [ebp+8], 1; je 0x42fcd2
          crtOperatorDelete(this);                    // 0x42fcc9..0x42fccf: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                             // 0x42fcd2: mov eax, ebx
    }

    // Port of sub_42fc30 — PseudoC-result/sub_42fc30.c; ghidra fcn.0042fc30.c; disasm 0x42fc30
    // ctor: thiscall (this, world, target, actor, mode), ret 0x10 (0x42fc53).
    /** Constructor (CCommand_Id38). */
    initCommandId38(world: any, target: any, actor: any, mode: any): any {
      // 0x42fc36..0x42fc44: push [ebp+0x14]; push [ebp+0x10]; push [ebp+0xc]; push [ebp+8]; ecx = ebx;
      // call sub_4284b0 (CCommand_Id23 ctor, ret 0x10)
      this.initCommandId23(world, target, actor, mode);
      setClass(this, CCommand_Id38);                 // 0x42fc49: mov dword [ebx], 0x485514
      return this;                             // 0x42fc4f: mov eax, ebx
    }

    // Port of sub_430430 — PseudoC-result/sub_430430.c; ghidra fcn.00430430.c; disasm 0x430430
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x430447).
    /** Default constructor (CCommand_Id38). */
    initCommandId38Default(): any {
      this.initCommandId23Default();                        // 0x430436..0x430438: ecx = ebx; CCommand_Id23 default ctor
      setClass(this, CCommand_Id38);                 // 0x43043d: mov dword [ebx], 0x485514
      return this;                             // 0x430443: mov eax, ebx
    }
}

