// CControl_Id50 — vtable 0x4763c8, base CControl 0x475ec4, size 0x10, factory id 50 (ControlsCommands.md §2.12).
// No fields beyond the CGameObject header.
// Vtable-slot targets take ecx (arg1) first even when it is not read (§7a Q1, decided 2026-10-12).
// <imports>
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x4763c8
export class CControl_Id50 extends CControl {
    // Original: sub_404a56 at 0x404a56
    // vtable slot +0x50 (type id). No register/stack inputs; plain `ret` (0x404a5c). Returns al only (§7a al-only).
    getFactoryId(): any {
      return 0x32;                            // 0x404a59: mov al, 0x32
    }

    // Original: sub_404a60 at 0x404a60
    // vtable slot +0x2c (Execute); ret 4 (0x404a69): one stack slot s0, never read. ecx not read.
    onTimerEvent(eventCode: any): any {
      return 1;                               // 0x404a63: mov eax, 0x1
    }

    // Original: sub_404a70 at 0x404a70
    // vtable slot +0x4c (Write): empty, ret 4 (0x404a74): one stack slot s0, never read. ecx not read.
    writeToStream(stream: any): any {
      // 0x404a73..0x404a74: pop ebp; ret 0x4
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_404a77 at 0x404a77
    // vtable slot +0x48 (Read): empty, ret 4 (0x404a7b): one stack slot s0, never read. ecx not read.
    readFromStream(stream: any): any {
      // 0x404a7a..0x404a7b: pop ebp; ret 0x4
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_404a80 at 0x404a80
    // ctor (fastcall, ecx = this), plain `ret` (0x404a9d).
    /** Constructor (CControl_Id50). */
    initControlId50(): any {
      this.initFactoryObject();                       // 0x404a84..0x404a88: ebx = ecx; ecx = ebx; call sub_404ba0 (CFactoryObject ctor)
      setClass(this, CControl);                // 0x404a8d: mov dword [ebx], 0x475ec4 (CControl, inlined)
      setClass(this, CControl_Id50);                // 0x404a93: mov dword [ebx], 0x4763c8
      return this;                            // 0x404a99: mov eax, ebx
    }
}

