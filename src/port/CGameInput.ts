// Abstract source of game input (saved-game file or network packet): typed reads of ints and strings within a
// read pass. The base methods are empty.
// Original: vtable 0x4764a0, size 0x8 (abstract; fields end at +0x7)., no base class.
// <imports>
import { LayoutObject } from "../runtime/layouts.ts";
import { NULL } from "../runtime/mem.ts";
import { setClass } from "./classes.ts";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x4764a0
export class CGameInput extends LayoutObject {
    world: CWorld = NULL;   // +0x04 set by the constructor and never cleared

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
    // The original reads nothing and returns a stale value; the caller's destination keeps its (empty) text.
    /** Reads the next string (length-prefixed in a packet). */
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
      return;
    }

    // Original: sub_404cf0 at 0x404cf0
    /** Returns the world pointer. */
    getWorld() {
      return this.world;
    }

    // Original: sub_404ca0 at 0x404ca0
    /** Constructor (CGameInput). */
    initGameInput(gameWorld: CWorld): this {
      setClass(this, CGameInput);
      this.world = gameWorld;
      return this;
    }

}
