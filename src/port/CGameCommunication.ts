// Abstract base of the network transports (CCTCPGameCommunication, CCUDPGameCommunication). No fields; the
// methods here are the defaults the transports inherit or override.
// Original: vtable 0x48d86c, size 0x4.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x48d86c
export class CGameCommunication {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4447c0 at 0x4447c0
    /** Return max players (base 0x100; UDP reads its stored value under the mutex). */
    getMaxPlayers() {
      return 0x100;
    }

    // Original: sub_4447d0 at 0x4447d0
    /** Return average round-trip time of the given player's slot, or 0. */
    getPlayerPing(playerId: any) {
      return 0;
    }

    // Original: sub_4447e0 at 0x4447e0
    /** Store the max-player count under the mutex (base: no-op). */
    setMaxPlayers(count: any) {
      return; // the original returns a stale value here
    }

    // Original: sub_4447f0 at 0x4447f0
    /** Stub that always returns 0. */
    getCommStatus() {
      return 0;
    }

    // Original: sub_444800 at 0x444800
    /** Stub that always returns 0. */
    getCommError() {
      return 0;
    }

    // Original: sub_444810 at 0x444810
    /** Deleting destructor; frees memory when flags bit 0 set. */
    destroy(flags: any) {
        this.destructGameCommunication();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_444770 at 0x444770
    /** Constructor (CGameCommunication). */
    initGameCommunication(): any {
      setClass(this, CGameCommunication);
      return this;
    }

    // Original: sub_444840 at 0x444840
    /** Destructor (CGameCommunication); does not free the object. */
    destructGameCommunication(): any {
      setClass(this, CGameCommunication);
      return this;
    }

    vt8(...args: any[]): any { return (this as any).getPlayerPing(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).isOpen(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).start(...args); }   // call sites not yet resolved

    vt30(...args: any[]): any { return (this as any).setKeepAliveInterval(...args); }   // call sites not yet resolved

    vt34(...args: any[]): any { return (this as any).setMaxPlayers(...args); }   // call sites not yet resolved

    vt38(...args: any[]): any { return (this as any).setSendWindow(...args); }   // call sites not yet resolved

    vt3c(...args: any[]): any { return (this as any).deactivatePlayer(...args); }   // call sites not yet resolved

    vt40(...args: any[]): any { return (this as any).getCommStatus(...args); }   // call sites not yet resolved

    vt44(...args: any[]): any { return (this as any).getCommError(...args); }   // call sites not yet resolved
}

