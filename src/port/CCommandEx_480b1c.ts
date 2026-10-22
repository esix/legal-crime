// CCommandEx_480b1c — vtable 0x480b1c, base CCommandEx 0x480bac, size 0x5c (ControlsCommands.md §3.3).
// No own fields: +0x28 = actor, +0x2c = destination (CCommandEx fields). Slot +0x50 reports 0x1c.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { CCommandEx, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x480b1c
export class CCommandEx_480b1c extends CCommandEx {
    // Port of sub_423ee0 — PseudoC-result/sub_423ee0.c; ghidra fcn.00423ee0.c (absent); disasm 0x423ee0
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x423f32 / 0x423f46).
    onTimerEvent(eventCode: any): any {
      if (((eventCode << 16) >> 16) === 1) {       // 0x423ee6..0x423eeb: cmp word [ebp+8], 1; jne 0x423f1a
        // 0x423eed..0x423ef2: ecx = [ebx+0x28] (actor); call [vt+0xa0] (get assigned command, no stack args)
        if (this.field_0x28.getCurrentCommand()) {   // 0x423ef8..0x423efa: test eax, eax; je 0x423f0e
          // 0x423efc..0x423f01: ecx = [ebx+0x28]; call [vt+0xa0] (called again)
          const eax_1 = this.field_0x28.getCurrentCommand();
          // 0x423f07..0x423f0b: ecx = eax; call [vt+0x7c] — no argument pushed; the object is a command
          // (Mobiles.md +0xa8 / CCop +0x3c), whose slot +0x7c (sub_428470 / sub_426f24 / ...) is plain `ret`.
          eax_1.cancelCommand();
        }
        // 0x423f0e..0x423f14: push ebx; ecx = [ebx+0x28]; call [vt+0x9c] (assign this command)
        this.field_0x28.setCurrentCommand(this);
      }
      // 0x423f1a..0x423f1f: ecx = [ebx+0x2c] (dest); call [vt+0x54]
      if (this.field_0x2c.isAlive()) {     // 0x423f22..0x423f24: test eax, eax; je 0x423f35
        // 0x423f26..0x423f2b: push dword [ebp+8]; ecx = ebx; call sub_4279e7 (ret 4); eax = its result
        return super.onTimerEvent(eventCode);
      }
      this.finishCommand();                // 0x423f35..0x423f39: ecx = ebx; call [vt+0x88]
      return 1;                               // 0x423f3f: mov eax, 1
    }

    // Port of sub_423f50 — PseudoC-result/sub_423f50.c; ghidra fcn.00423f50.c (absent); disasm 0x423f50
    // vtable slot +0x88; fastcall (ecx = this), plain `ret` (0x423f70).
    finishCommand(): any {
      // 0x423f56..0x423f5c: push 0xf; push ebx; ecx = [ebx+8] (world); call sub_43ae61 (ret 8)
      this.field_0x8.addToCategoryList(this, 0xf);
      // 0x423f61..0x423f68: push 0; ecx = [ebx+0x28] (actor); call [vt+0x9c]; eax = its result
      return this.field_0x28.setCurrentCommand(0);
    }

    // Port of sub_424270 — PseudoC-result/sub_424270.c; ghidra fcn.00424270.c (absent); disasm 0x424270
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x1c;                            // 0x424273: mov al, 0x1c
    }

    // Port of sub_424290 — PseudoC-result/sub_424290.c; ghidra fcn.00424290.c (absent); disasm 0x424290
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x4242c0).
    destroyCommand(flags: any): any {
      if (this) {                             // 0x424296..0x424298: test ebx, ebx; je 0x4242bc
        setClass(this, CCommandEx_480b1c);              // 0x42429a: mov dword [ebx], 0x480b1c
        setClass(this, CCommandEx);              // 0x4242a0: mov dword [ebx], 0x480bac (CCommandEx, inlined)
        this.destructCommand();                     // 0x4242a6..0x4242a8: ecx = ebx; CCommand dtor
        if (flags & 0x1) {                     // 0x4242ad..0x4242b1: test byte [ebp+8], 1; je 0x4242bc
          crtOperatorDelete(this);                   // 0x4242b3..0x4242b9: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                            // 0x4242bc: mov eax, ebx
    }

    // Port of sub_423eb0 — PseudoC-result/sub_423eb0.c; ghidra fcn.00423eb0.c; disasm 0x423eb0
    // ctor: thiscall (this, world, dest, actor), ret 0xc (0x423ed6).
    /** Constructor (CCommandEx_480b1c). */
    initCommandEx480b1c(world: any, dest: any, actor: any): any {
      this.initCommandEx(world);                 // 0x423eb6..0x423ebb: push [ebp+8]; ecx = ebx; call sub_4278e0 (CCommandEx ctor, ret 4)
      setClass(this, CCommandEx_480b1c);                // 0x423ec0: mov dword [ebx], 0x480b1c
      this.field_0x28 = actor;                 // 0x423ec6..0x423ec9: eax = [ebp+0x10]; mov [ebx+0x28], eax (actor)
      this.field_0x2c = dest;                 // 0x423ecc..0x423ecf: eax = [ebp+0xc]; mov [ebx+0x2c], eax (dest)
      return this;                            // 0x423ed2: mov eax, ebx
    }
}
