// CGameCommunication — vtable 0x48d86c, size 0x4 (docs/specs/structs/Network.md §CGameCommunication;
// _layouts.json "CGameCommunication"). Abstract root of CCTCPGameCommunication (0x48d824) and
// CCUDPGameCommunication (0x48dee4): vtable only. Slots defined here: +0x00 sub_444810 (deleting dtor),
// +0x04 sub_4447c0, +0x08 sub_4447d0, +0x34 sub_4447e0, +0x40 sub_4447f0, +0x44 sub_444800.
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
    // Vtable slot +0x04 (0x48d824, 0x48d86c). ecx not read (Q1: takes ecx). No stack slots (plain ret).
    /** Return max players (base 0x100; UDP reads word +0x2bc under mutex). */
    getMaxPlayers(): any {
      return 0x100;
    }

    // Original: sub_4447d0 at 0x4447d0
    // Vtable slot +0x08 (0x48d824, 0x48d86c). ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    /** Return average round-trip time of the given player's slot, or 0. */
    getPlayerPing(playerId: any): any {
      return 0;
    }

    // Original: sub_4447e0 at 0x4447e0
    // Vtable slot +0x34 (0x48d824, 0x48d86c). Empty body. ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    /** Store max-player word +0x2bc under the mutex (base: no-op). */
    setMaxPlayers(count: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_4447f0 at 0x4447f0
    // Vtable slot +0x40 (0x48d824, 0x48d86c, 0x48dee4). ecx not read (Q1: takes ecx). No stack slots (plain ret).
    /** Stub that always returns 0. */
    getCommStatus(): any {
      return 0;
    }

    // Original: sub_444800 at 0x444800
    // Vtable slot +0x44 (0x48d824, 0x48d86c, 0x48dee4). ecx not read (Q1: takes ecx). No stack slots (plain ret).
    /** Stub that always returns 0. */
    getCommError(): any {
      return 0;
    }

    // Original: sub_444810 at 0x444810
    // Deleting dtor (vtable 0x48d86c slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    /** Deleting destructor; frees memory when flags bit 0 set. */
    destroy(flags: any): any {
        this.destructGameCommunication();
        if ((flags & 0x1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_444770 at 0x444770
    // Ctor. __thiscall (ecx = this), no stack slots (plain ret). Stores the vtable only.
    /** Constructor (CGameCommunication). */
    initGameCommunication(): any {
      setClass(this, CGameCommunication);
      return this;                                       // left from 0x444777
    }

    // Original: sub_444840 at 0x444840
    // Dtor (non-deleting). __thiscall (ecx = this), no stack slots (plain ret). Re-stores the vtable only.
    /** Destructor (CGameCommunication); does not free the object. */
    destructGameCommunication(): any {
      setClass(this, CGameCommunication);
      return this;                                       // left from 0x444847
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

