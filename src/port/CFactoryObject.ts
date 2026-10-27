// Base class of the command and control objects that the world issues and schedules. Extends CGameObject and adds
// no fields.
// Original: vtable 0x475f30.
// <imports>
import { CGameObject, setClass } from "./classes.ts";
import { KIND } from "./ids.ts";
// </imports>

/** Timer event codes of commands and controls. */
export const FACTORY_EVENT = {
    /** Execute: CWorld runs an issued command or control with this code, at once or scheduled to the next hour. */
    EXECUTE: 1,
} as const;

// vtable 0x475f30
export class CFactoryObject extends CGameObject {
    // Original: sub_404aa0 at 0x404aa0
    // Returns the object kind.
    getKind() {
      return KIND.FACTORY_OBJECT;
    }

    // Original: sub_4055e0 at 0x4055e0
    /** 1 if executed at once when issued (controls), 0 if scheduled to next hour. */
    executesImmediately() {
      return 0;
    }

    // Original: sub_4055e7 at 0x4055e7
    /** Hook run when the world issues the command, before sending/executing it. */
    onBeforeIssue() {
      return; // the original returns a stale, unset value
    }

    // Original: sub_4055f0 at 0x4055f0
    /** Checks the issuing player and referenced units still exist and are alive. */
    validateCommand() {
      return 1;
    }

    // Original: sub_405600 at 0x405600
    /** Hook run after the command is issued (e.g. map-setup control issues sub-chunks). */
    onAfterIssue() {
      return; // the original returns a stale, unset value
    }

    // Original: sub_404ba0 at 0x404ba0
    /** Constructor (CFactoryObject). */
    initFactoryObject(): this {
      this.initGameObjectDefault();                       // base constructor
      setClass(this, CFactoryObject);
      return this;
    }

}

