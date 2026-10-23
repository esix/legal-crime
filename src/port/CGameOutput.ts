// Abstract output stream for game messages (no base class); every method is an empty stub that
// subclasses override.
// Original: vtable 0x47654c, size 0x4.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { setClass } from "./classes.ts";
// </imports>

// vtable 0x47654c
export class CGameOutput {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_405270 at 0x405270
    /** Terminates the message, wraps it in a packet and sends it. */
    endWrite() {
        return; // the original returns a stale value here
    }

    // Original: sub_405275 at 0x405275
    /** Writes an int8 value as a decimal text token. */
    writeInt8(value: any) {
        return; // the original returns a stale value here
    }

    // Original: sub_405280 at 0x405280
    /** Writes an int16 value as a decimal text token. */
    writeInt16(value: any) {
        return; // the original returns a stale value here
    }

    // Original: sub_405287 at 0x405287
    /** Writes an int32 value as a decimal text token. */
    writeInt32(value: any) {
        return; // the original returns a stale value here
    }

    // Original: sub_405290 at 0x405290
    /** Writes a length-prefixed string at the cursor. */
    writeString(text: any) {
        return; // the original returns a stale value here
    }

    // Original: sub_4052b0 at 0x4052b0
    /** Resets the output buffer write cursor for a new message. */
    beginWrite() {
        return; // the original returns a stale value here
    }

    // Original: sub_405297 at 0x405297
    // Returns this.
    /** Constructor (CGameOutput). */
    initGameOutput(): any {
        setClass(this, CGameOutput);
        return this;
    }

    vt8(...args: any[]): any { return (this as any).writeInt8(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).writeInt32(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).endWrite(...args); }   // call sites not yet resolved
}

