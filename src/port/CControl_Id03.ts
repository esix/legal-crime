// CControl_Id03 — vtable 0x4761ac, base CControl 0x475ec4, size 0x10, factory id 3 (ControlsCommands.md §2.6).
// No fields beyond the CGameObject header.
// <imports>
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x4761ac
export class CControl_Id03 extends CControl {
    // Original: sub_404622 at 0x404622
    // vtable slot +0x50 (type id). No register/stack inputs. Returns al only. ecx param per §7a Q1 (vtable slot; unused).
    getFactoryId(): any {
      return 0x3;                             // 0x404625: mov al, 0x3
    }

    // Original: sub_404630 at 0x404630
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x40464a). s0 is never read.
    onTimerEvent(eventCode: any): any {
      this.world.showWelcomeMessageAtLocalHq();             // 0x404634..0x40463d: ecx = [this+8] (world); call sub_43bee0
      return 1;                               // 0x404642: mov eax, 0x1
    }

    // Original: sub_404650 at 0x404650
    // vtable slot +0x4c (Write): empty, ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    writeToStream(stream: any): any {
      // 0x404653..0x404654: pop ebp; ret 0x4
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_404657 at 0x404657
    // vtable slot +0x48 (Read): empty, ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    readFromStream(stream: any): any {
      // 0x40465a..0x40465b: pop ebp; ret 0x4
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_404660 at 0x404660
    // ctor (fastcall, ecx = this), plain `ret` (0x40467d).
    /** Constructor (CControl_Id03). */
    initControlId03(): any {
      this.initFactoryObject();                       // 0x404664..0x404668: ecx = this; CFactoryObject ctor
      setClass(this, CControl);                // 0x40466d: mov dword [ebx], 0x475ec4 (CControl, inlined)
      setClass(this, CControl_Id03);                // 0x404673: mov dword [ebx], 0x4761ac
      return this;                            // 0x404679: mov eax, ebx
    }
}

