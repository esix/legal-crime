// Abstract source of game input (saved-game file or network packet): typed reads of ints and strings within a
// read pass. The base methods are empty.
// Original: vtable 0x4764a0, no base class.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { setClass } from "./classes.ts";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x4764a0
export class CGameInput {
    declare world: CWorld;   // set by the constructor and never cleared
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_404cb7 at 0x404cb7
    // The base reads (and the original stores) nothing; only CGameInput_Packet is ever created.
    /** Reads the next number as int16. */
    readInt16(): number {
      return 0;
    }

    // Original: sub_404cc0 at 0x404cc0
    // The base reads (and the original stores) nothing.
    /** Reads the next number as int32. */
    readInt32(): number {
      return 0;
    }

    // Original: sub_404cc7 at 0x404cc7
    // The base reads (and the original stores) nothing.
    /** Reads the next number as int8. */
    readInt8(): number {
      return 0;
    }

    // Original: sub_404cd0 at 0x404cd0
    /** Reads a length-prefixed (or line) string into the destination buffer. */
    // The original reads nothing and returns a stale value; the caller's destination keeps its (empty) text.
    readString(): string {
      return "";
    }

    // Original: sub_404ce0 at 0x404ce0
    /** Starts a read pass (packet: receive into buffer; file: open and seek); 1 if data. */
    beginRead() {
      return 0;
    }

    // Original: sub_404ce7 at 0x404ce7
    /** Ends a read pass (file: consume newline, save position, close). */
    endRead() {
      return; // the original returns a stale value
    }

    // Original: sub_404cf0 at 0x404cf0
    /** Returns the world pointer. */
    getWorld() {
      return this.world;
    }

    // Original: sub_404ca0 at 0x404ca0
    // Returns this.
    /** Constructor (CGameInput). */
    initGameInput(gameWorld: CWorld): any {
      setClass(this, CGameInput);
      this.world = gameWorld;
      return this;
    }

}
