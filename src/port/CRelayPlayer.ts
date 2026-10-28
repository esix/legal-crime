// A player connected to the relay server: one entry of a fixed pool of 1000 (G.relayPlayerPool), linked into its game
// session's player list. nodeState: 0 free, 1 joining, 2 active, 3 disconnected.
// Dead code: the game never runs the relay server. Only the pool's element constructor runs (at boot, from
// relayServer.ts initPlayerNodePool); the other methods are called only by CRelayGame's, which are dead too.
// Original: size 0x80, no vtable (static array of 1000 entries).
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import type { CRelayGame } from "./classes.ts";
// </imports>

export class CRelayPlayer {
    declare session: CRelayGame | 0;
    declare sentOffset: number;
    declare prevNode: CRelayPlayer | 0;
    declare nextNode: CRelayPlayer | 0;
    declare nodeState: number;   // 0 free, 1 joining, 2 active, 3 disconnected
    declare ackedTurn: number;
    declare playerId: number;
    declare startOffset: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_442930 at 0x442930
    // Called for every pool entry at startup.
    /** Element constructor: clears the in-use flag; returns this. */
    initPoolEntry(): this {
        this.nodeState = 0;
        return this;
    }

    // Original: sub_442870 at 0x442870
    /** Returns the previous player node in the session list. */
    getPrev() {
      return this.prevNode;
    }

    // Original: sub_442890 at 0x442890
    /** Returns the next player node in the session list. */
    getNext() {
      return this.nextNode;
    }

    // Original: sub_4428b0 at 0x4428b0
    // Returns next.
    /** Sets the next-node link of a player node. */
    setNext(next: CRelayPlayer | 0) {
      this.nextNode = next;
      return next;
    }

    // Original: sub_4428d0 at 0x4428d0
    // Returns prev.
    /** Sets the previous-node link of a player node. */
    setPrev(prev: CRelayPlayer | 0) {
      this.prevNode = prev;
      return prev;
    }

    // Original: sub_442945 at 0x442945
    // Returns this.
    /** Marks a player node free (state 0). */
    markFree() {
      this.nodeState = 0;
      return this;
    }

    // Original: sub_442aa1 at 0x442aa1
    /** Returns the player's last acknowledged turn byte. */
    getAckedTurn() {
      // The original returns only a byte; its only caller compares that byte.
      return this.ackedTurn & 0xff;
    }

    // Original: sub_442ab2 at 0x442ab2
    // Returns state.
    /** Sets a player node's state (0 free, 1 joining, 2 active, 3 disconnected). */
    setState(state: number) {
      this.nodeState = state | 0;
      return state;
    }

    // Original: sub_442ac8 at 0x442ac8
    /** Returns a player node's player id word. */
    getPlayerId() {
      // The original returns only a 16-bit word; its only caller stores that word.
      return this.playerId;
    }

}

