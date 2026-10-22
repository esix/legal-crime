// CFactoryObject — vtable 0x475f30, base CGameObject 0x475f9c, adds no fields (GameObjectBase.md §2).
// <imports>
import { CGameObject, setClass } from "./classes.ts";
// </imports>

// vtable 0x475f30
export class CFactoryObject extends CGameObject {
    // Original: sub_404aa0 at 0x404aa0
    // vtable slot +0x0 (GetKind); no inputs; plain `ret` (0x404aa9). ecx param per §7a Q1 (vtable slot; unused).
    getKind(): any {
      return 7;
    }

    // Original: sub_4055e0 at 0x4055e0
    // vtable slot +0x64; no inputs; plain `ret` (0x4055e6). ecx param per §7a Q1 (vtable slot; unused).
    /** 1 if executed at once when issued (controls), 0 if scheduled to next hour. */
    executesImmediately(): any {
      return 0;
    }

    // Original: sub_4055e7 at 0x4055e7
    // vtable slot +0x60: empty, plain `ret` (0x4055eb); no inputs. ecx param per §7a Q1 (vtable slot; unused).
    /** Hook run when the world issues the command, before sending/executing it. */
    onBeforeIssue(): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_4055f0 at 0x4055f0
    // vtable slot +0x5c; no inputs; plain `ret` (0x4055f9). ecx param per §7a Q1 (vtable slot; unused).
    /** Checks the issuing player and referenced units still exist and are alive. */
    validateCommand(): any {
      return 1;
    }

    // Original: sub_405600 at 0x405600
    // vtable slot +0x68: empty, plain `ret` (0x405604); no inputs. ecx param per §7a Q1 (vtable slot; unused).
    /** Hook run after the command is issued (e.g. map-setup control issues sub-chunks). */
    onAfterIssue(): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_404ba0 at 0x404ba0
    // ctor (fastcall, ecx = this), plain `ret` (0x404bb7).
    /** Constructor (CFactoryObject). */
    initFactoryObject(): any {
      this.initGameObjectDefault();                       // CGameObject ctor
      setClass(this, CFactoryObject);
      return this;
    }




}

