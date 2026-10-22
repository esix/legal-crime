// CCommand_Id23 — vtable 0x483a60, base CCommandEx 0x480bac, size 0x60, factory id 0x17
// (ControlsCommands.md §3.4 / §3.1.1). Own field: +0x5c int32 = mode (copied from +0x1c[0] in Execute(1)).
// Heap buffers (sub_4284b0): +0x14 int16[1] = actor id, +0x18 int16[1] = target id, +0x1c int32[1] = mode.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { ugt } from "../runtime/mem.js";
import { CCommand, CCommandEx, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x483a60
export class CCommand_Id23 extends CCommandEx {
    // Port of sub_428500 — PseudoC-result/sub_428500.c (fragment sub_428686 only); ghidra fcn.00428500.c; disasm 0x428500
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x428598 / 0x4286d2 / 0x4286e9).
    // Jump table 0x483808 (reko Capone_CRT_XIA_0000.asm l.4212-4213): 0x42864d, 0x428630, 0x42864d, 0x428669, 0x428686.
    onTimerEvent(eventCode: any): any {
      if (((eventCode << 16) >> 16) === 1) {       // 0x42850a..0x42850f: cmp word [ebp+8], 1; jne 0x4286a5
        // 0x428515..0x428524: eax = [esi+0x14]; push dword [eax] (int16 element, argument-widening read);
        //                     [ebp-0xc] = &esi->field_0x8; ecx = [esi+8] (world); call [vt+0x4]
        this.field_0x28 = this.field_0x8.getObjectById(this.field_0x14[0]);   // 0x428527..0x42852a: mov [esi+0x28], eax
        // 0x42852c..0x42853b: eax = [esi+0x18]; push dword [eax]; [ebp-8] = &esi->field_0x28; ecx = world; call [vt+0x4]
        this.field_0x2c = this.field_0x8.getObjectById(this.field_0x18[0]);   // 0x42853e: mov [esi+0x2c], eax
        this.field_0x5c = this.field_0x1c[0] | 0; // 0x428541..0x428546: eax = [esi+0x1c]; eax = [eax]; mov [esi+0x5c], eax
        if (!this.field_0x28) {                // 0x428549..0x42854f: eax = [ebp-8]; cmp dword [eax], 0; je 0x42858e
          return 1;                           // 0x42858e: mov eax, 1
        }
        if (!this.field_0x2c) {                // 0x428551..0x428555: cmp dword [esi+0x2c], 0; je 0x42858e
          return 1;                           // 0x42858e
        }
        // 0x428557..0x42855c: ecx = [[ebp-0xc]] (world); call sub_414da0
        if (this.field_0x8.isCommandRelayEnabled() === 0) { // 0x428561..0x428563: test eax, eax; jne 0x42859b
          // 0x428565..0x42856c: ecx = [[ebp-8]] (field_0x28); call [vt+0x12c]
          const ebx = this.field_0x28.getHostObject();   // 0x428572: mov ebx, eax
          if (ebx) {                          // 0x428574..0x428576: test ebx, ebx; je 0x42859b
            // 0x428578..0x42857c: ecx = ebx; call [vt+0x0]
            if (ebx.getKind() === 0xc) { // 0x42857e..0x428581: cmp eax, 0xc; je 0x42858e
              return 1;                       // 0x42858e
            }
            // 0x428583..0x428587: ecx = ebx; call [vt+0x0]
            if (ebx.getKind() === 5) { // 0x428589..0x42858c: cmp eax, 5; jne 0x42859b
              return 1;                       // 0x42858e
            }
          }
        }
        // 0x42859b..0x4285a0: ecx = [esi+0x28]; call [vt+0xa0]
        if (this.field_0x28.getCurrentCommand()) {   // 0x4285a6..0x4285a8: test eax, eax; je 0x428610
          // 0x4285aa..0x4285af: ecx = [esi+0x28]; call [vt+0xa0]
          let ebx: any = this.field_0x28.getCurrentCommand();   // 0x4285b5: mov ebx, eax
          // 0x4285b7..0x4285bb: ecx = ebx; call [vt+0x50]; 0x4285be..0x4285c2: mov cl, 0x22; cmp al, cl; jne 0x4285f5
          if ((ebx.getFactoryId() & 0xff) === 0x22) {
            // 0x4285c4..0x4285c8: ecx = esi; call [vt+0x50]; 0x4285cb..0x4285cf: mov cl, 0x22; cmp al, cl; jne 0x4285f5
            if ((this.getFactoryId() & 0xff) === 0x22) {
              // 0x4285d1..0x4285d5: ecx = ebx; call [vt+0x8c]; 0x4285db..0x4285de: cmp eax, [esi+0x2c]; jne 0x4285f5
              if (ebx.getTargetObject() === this.field_0x2c) {
                // 0x4285e0..0x4285e4: ecx = ebx; call [vt+0x94]
                const eax_1 = ebx.getAttemptCount();
                this.setAttemptCount(eax_1); // 0x4285ea..0x4285ef: push eax; ecx = esi; call [vt+0x98]
              }
            }
          }
          // 0x4285f5..0x4285fa: ecx = [esi+0x28]; call [vt+0xa0]
          ebx = this.field_0x28.getCurrentCommand();   // 0x428600: mov ebx, eax
          ebx.cancelCommand();              // 0x428602..0x428606: ecx = ebx; call [vt+0x7c]
          this.field_0x58 = 1;                 // 0x428609: mov dword [esi+0x58], 1
        }
        // 0x428610..0x42861b: push esi; [ebp-4] = &esi->field_0x28; ecx = [esi+0x28]; call [vt+0x9c]
        this.field_0x28.setCurrentCommand(this);
        const ebx_2 = this.field_0x5c;         // 0x428621: mov ebx, [esi+0x5c]
        if (!ugt(ebx_2, 4)) {                 // 0x428624..0x428627: cmp ebx, 4; ja 0x4286a5 (unsigned)
          switch (ebx_2) {                    // 0x428629: jmp dword [4*ebx + 0x483808]
            case 1:                           // table[1] = 0x428630
              // 0x428630..0x428638: push dword [esi+0x2c]; ecx = [esi+0x28]; call [vt+0x1a4]
              this.field_0x28.setOrderTarget(this.field_0x2c);
              // 0x42863e..0x428645: push 1; ecx = [esi+0x28]; call [vt+0x194]
              this.field_0x28.setOrderMode(1);
              break;                          // 0x42864b: jmp 0x4286a5
            case 0:                           // table[0] = 0x42864d
            case 2:                           // table[2] = 0x42864d
              // 0x42864d..0x428654: push 0; ecx = [esi+0x28]; call [vt+0x1a4]
              this.field_0x28.setOrderTarget(0);
              // 0x42865a..0x428661: push 1; ecx = [esi+0x28]; call [vt+0x194]
              this.field_0x28.setOrderMode(1);
              break;                          // 0x428667: jmp 0x4286a5
            case 3:                           // table[3] = 0x428669
              // 0x428669..0x428671: push dword [esi+0x2c]; ecx = [esi+0x28]; call [vt+0x1a4]
              this.field_0x28.setOrderTarget(this.field_0x2c);
              // 0x428677..0x42867e: push 2; ecx = [esi+0x28]; call [vt+0x194]
              this.field_0x28.setOrderMode(2);
              break;                          // 0x428684: jmp 0x4286a5
            case 4:                           // table[4] = 0x428686
              // 0x428686..0x428690: push dword [esi+0x2c]; ecx = [[ebp-4]] (= [esi+0x28]); call [vt+0x1a4]
              this.field_0x28.setOrderTarget(this.field_0x2c);
              // 0x428696..0x42869f: push 4; ecx = [[ebp-4]]; call [vt+0x194]
              this.field_0x28.setOrderMode(4);
              break;                          // falls through to 0x4286a5
          }
        }
      }
      const eax_2 = this.field_0x2c;           // 0x4286a5: mov eax, [esi+0x2c]
      if (eax_2) {                            // 0x4286a8..0x4286aa: test eax, eax; je 0x4286d5
        // 0x4286ac..0x4286b0: ecx = eax; call [vt+0x54]
        if (eax_2.isAlive()) {      // 0x4286b3..0x4286b5: test eax, eax; je 0x4286d5
          // 0x4286b7..0x4286bc: ecx = [esi+0x28]; call [vt+0x54]
          if (this.field_0x28.isAlive()) {   // 0x4286bf..0x4286c1: test eax, eax; je 0x4286d5
            // 0x4286c3..0x4286c8: push dword [ebp+8]; ecx = esi; call sub_4279e7 (ret 4)
            return super.onTimerEvent(eventCode);     // 0x4286cd..0x4286d2: eax = sub_4279e7's result
          }
        }
      }
      this.finishCommand();                  // 0x4286d5..0x4286d9: ecx = esi; call [vt+0x88]
      return 1;                               // 0x4286df: mov eax, 1
    }

    // Port of sub_4286f0 — PseudoC-result/sub_4286f0.c; ghidra fcn.004286f0.c; disasm 0x4286f0
    // vtable slot +0x88; fastcall (ecx = this), plain ret (0x428710).
    finishCommand(): any {
      // 0x4286f6..0x4286fc: push 0xf; push ebx; ecx = [ebx+8] (world); call sub_43ae61 (ret 8)
      this.field_0x8.addToCategoryList(this, 0xf);
      // 0x428701..0x428708: push 0; ecx = [ebx+0x28]; call [vt+0x9c]
      return this.field_0x28.setCurrentCommand(0);   // 0x42870e..0x428710: eax = its result
    }

    // Port of sub_428711 — PseudoC-result/sub_428711.c; ghidra fcn.00428711.c (absent); disasm 0x428711
    // vtable slot +0x60; fastcall (ecx = this), plain ret (0x428751).
    onBeforeIssue(): any {
      // 0x428718..0x428722: ecx = [esi+0x14]; push dword [ecx] (int16 element, argument-widening read);
      //                     ecx = [esi+8] (world); call [vt+0x4]
      const ebx = this.field_0x8.getObjectById(this.field_0x14[0]);   // 0x428725: mov ebx, eax
      if (!ebx) {                             // 0x428727..0x428729: test ebx, ebx; je 0x42874e
        return ebx;                           // 0x42874e..0x428751: eax = world vt[+4] result (0)
      }
      const eax_1 = ebx.getOwner();    // 0x42872b..0x42872f: ecx = ebx; call [vt+0x78]; 0x428732: push eax
      // 0x428733..0x428736: ecx = [esi+8]; call sub_43c184; 0x42873b..0x42873d: mov ecx, eax; pop eax
      const ecx_1 = this.field_0x8.getLocalPlayer();
      if (eax_1 !== ecx_1) {                  // 0x42873e..0x428740: cmp eax, ecx; jne 0x42874e
        return eax_1;                         // 0x42874e..0x428751: eax = popped vt[+0x78] result
      }
      // 0x428742..0x428748: push 2; ecx = ebx; call [vt+0xd0]
      return ebx.playEventSound(2);        // 0x42874e..0x428751: eax = its result
    }

    // Port of sub_4298e0 — PseudoC-result/sub_4298e0.c; ghidra fcn.004298e0.c (absent); disasm 0x4298e0
    // vtable slot +0x50 (type id). No stack inputs; ecx (arg1) not read (Q1: vtable-slot target takes ecx).
    // Returns al only.
    getFactoryId(): any {
      return 0x17;                            // 0x4298e3: mov al, 0x17
    }

    // Port of sub_4298f0 — PseudoC-result/sub_4298f0.c; ghidra fcn.004298f0.c (absent); disasm 0x4298f0
    // vtable slot +0x74 (deleting dtor); thiscall (this, flags), ret 4 (0x429920).
    destroyCommand(flags: any): any {
      if (this) {                              // 0x4298f6..0x4298f8: test ebx, ebx; je 0x42991c
        setClass(this, CCommand_Id23);               // 0x4298fa: mov dword [ebx], 0x483a60
        setClass(this, CCommandEx);               // 0x429900: mov dword [ebx], 0x480bac (CCommandEx dtor inlined)
        this.destructCommand();                      // 0x429906..0x429908: ecx = ebx; call sub_426af5 (CCommand dtor)
        if (flags & 0x1) {                     // 0x42990d..0x429911: test byte [ebp+8], 1; je 0x42991c
          crtOperatorDelete(this);                    // 0x429913..0x429919: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      }
      return this;                             // 0x42991c: mov eax, ebx
    }

    // Port of sub_429930 — PseudoC-result/sub_429930.c; ghidra fcn.00429930.c (absent); disasm 0x429930
    // vtable slot +0x90; fastcall (ecx = this), plain ret (0x429940). Returns +0x5c (mode).
    /** Returns the action mode (+0x5c) copied from the param list at execute. */
    getActionMode(): any {
      return this.field_0x5c;                 // 0x429934..0x42993a: [ebp-4] = ecx; eax = [[ebp-4]+0x5c]
    }

    // Port of sub_4298b0 — PseudoC-result/sub_4298b0.c; ghidra fcn.004298b0.c; disasm 0x4298b0
    // __thiscall (ecx = this, a CCommandEx-derived object; field_0x54 is a CPtr), ret 4: s0 = out CPtr.
    // *out = this->field_0x54; returns out.
    /** Copies the command's timestamp CPtr (+0x54) into outTime and returns it. */
    getTimestamp(outTime: any): any {
        const eax = this.field_0x54.field_0x0;              // 0x4298b7..0x4298ba: mov eax, [eax+0x54] (CPtr dword)
        outTime.field_0x0 = eax >>> 0;                            // 0x4298bd..0x4298c0: mov ecx, [ebp+0x8]; mov [ecx], eax (u32)
        return outTime;                                           // 0x4298c2: mov eax, ecx
    }

    // Port of sub_4284b0 — PseudoC-result/sub_4284b0.c; ghidra fcn.004284b0.c; disasm 0x4284b0
    // ctor: thiscall (this, world, target, actor, mode), ret 0x10 (0x4284fb).
    /** Constructor (CCommand_Id23). */
    initCommandId23(world: any, target: any, actor: any, mode: any): any {
      this.initCommandEx(world);                  // 0x4284b6..0x4284bb: push [ebp+8]; ecx = ebx; call sub_4278e0 (CCommandEx ctor, ret 4)
      setClass(this, CCommand_Id23);                 // 0x4284c0: mov dword [ebx], 0x483a60
      CCommand.prototype.allocArgLists.call(this, 1, 1, 1);               // 0x4284c6..0x4284ce: push 1; push 1; push 1; ecx = ebx (AllocBuffers n14=1, n18=1, n1c=1)
      // 0x4284d3..0x4284d8: ecx = [ebp+0x10] (actor); call [vt+0x8] (id, returns ax)
      const ax_1 = actor.getObjectId();
      this.field_0x14[0] = (ax_1 << 16) >> 16; // 0x4284db..0x4284de: ecx = [ebx+0x14]; mov word [ecx], ax (int16 element)
      // 0x4284e1..0x4284e6: ecx = [ebp+0xc] (target); call [vt+0x8]
      const ax_2 = target.getObjectId();
      this.field_0x18[0] = (ax_2 << 16) >> 16; // 0x4284e9..0x4284ec: ecx = [ebx+0x18]; mov word [ecx], ax (int16 element)
      this.field_0x1c[0] = mode | 0;           // 0x4284ef..0x4284f5: eax = [ebp+0x14]; ecx = [ebx+0x1c]; mov dword [ecx], eax
      return this;                             // 0x4284f7: mov eax, ebx
    }

    // Port of sub_429ae0 — PseudoC-result/sub_429ae0.c; ghidra fcn.00429ae0.c; disasm 0x429ae0
    // factory default ctor (fastcall, ecx = this), plain ret (0x429af7).
    /** Default constructor (CCommand_Id23). */
    initCommandId23Default(): any {
      this.initCommandExDefault();                        // 0x429ae6..0x429ae8: ecx = ebx; call sub_4278b5 (CCommandEx default ctor)
      setClass(this, CCommand_Id23);                 // 0x429aed: mov dword [ebx], 0x483a60
      return this;                             // 0x429af3: mov eax, ebx
    }

    vt90(...args: any[]): any { return (this as any).getActionMode(...args); }   // call sites not yet resolved
}

