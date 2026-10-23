// CStartGameControl — vtable 0x4761ac, base CControl 0x475ec4, size 0x10, factory id 3 (ControlsCommands.md §2.6).
// No fields beyond the CGameObject header.
// <imports>
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x4761ac
export class CStartGameControl extends CControl {
    // Original: sub_404622 at 0x404622
    // vtable slot +0x50 (type id). No register/stack inputs. Returns al only. ecx param per §7a Q1 (vtable slot; unused).
    getFactoryId() {
      return 3;
    }

    // Original: sub_404630 at 0x404630
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x40464a). s0 is never read.
    onTimerEvent(eventCode: number) {
      this.world.showWelcomeMessageAtLocalHq();
      return 1;
    }

    // Original: sub_404650 at 0x404650
    // vtable slot +0x4c (Write): empty, ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    writeToStream(stream: any) {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_404657 at 0x404657
    // vtable slot +0x48 (Read): empty, ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    readFromStream(stream: any) {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_404660 at 0x404660
    // ctor (fastcall, ecx = this), plain `ret` (0x40467d).
    /** Constructor (CStartGameControl). */
    initStartGameControl(): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);                // CControl, inlined
      setClass(this, CStartGameControl);
      return this;
    }
}

