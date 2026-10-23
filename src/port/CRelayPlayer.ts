// A player connected to the relay server: one entry of a fixed pool of 1000, linked into its game
// session's player list. nodeState: 0 free, 1 joining, 2 active, 3 disconnected.
// Original: size 0x80, no vtable (static array of 1000 entries).
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { int16 } from "../runtime/mem.js";
import { formatPlayerCaughtUpRecord, parseMessageCode, parseMessageThirdByte } from "./packets.js";
// </imports>

export class CRelayPlayer {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_442930 at 0x442930
    // Called for every pool entry at startup.
    /** Element constructor: clears the in-use flag; returns this. */
    initPoolEntry(): any {
        this.nodeState = 0;
        return this;
    }

    // Original: sub_4429e0 at 0x4429e0
    /** If free, binds the entry to a CRelayGame transfer object and sets state 1. */
    attachToTransfer(transfer: any) {
      if ((this.nodeState | 0) === 0) {
        this.session = transfer;
        this.ackedTurn = -1;
        this.sentOffset = 0;
        this.nodeState = 1;
      }
      return; // the original returns a stale value here
    }

    // Original: sub_442a90 at 0x442a90
    // The pool allocator picks the first entry whose state is 0.
    /** Returns the entry state (0 = free). */
    getState() {
        return this.nodeState | 0;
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
    setNext(next: any) {
      this.nextNode = next;
      return next;
    }

    // Original: sub_4428d0 at 0x4428d0
    // Returns prev.
    /** Sets the previous-node link of a player node. */
    setPrev(prev: any) {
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

    // Original: sub_442960 at 0x442960
    // message is a length-prefixed message buffer (byte view). Always returns 0.
    /** Dispatches a player's message: start, turn-done ack, or append to the session log. */
    handleMessage(message: any) {
      const code = (parseMessageCode(message) << 16) >> 16;
      if (code === 3) {
        this.session.markClosing();
        this.session.appendRecord(message);
      } else if (code === 4) {
        if ((this.nodeState | 0) === 2) {
          const turn = parseMessageThirdByte(message);
          if ((this.ackedTurn & 0xff) !== (turn & 0xff)) {
            this.ackedTurn = (turn << 24) >> 24;
            const al_1 = this.session.getCurrentTurn();
            if ((al_1 & 0xff) === (this.ackedTurn & 0xff)) {
              this.session.registerTurnDone();
            }
          }
        }
      } else {
        this.session.appendRecord(message);
      }
      return 0;
    }

    // Original: sub_442a07 at 0x442a07
    /** Returns the game session that owns a player node. */
    getSession() {
      return this.session;
    }

    // Original: sub_442a18 at 0x442a18
    /** Returns how many bytes of the session log were sent to this player. */
    getSentOffset() {
      return this.sentOffset | 0;
    }

    // Original: sub_442a30 at 0x442a30
    // The return value differs per path, as in the original; no caller reads it.
    /** Stores the sent offset; once a joining player catches up, logs its join and counts it. */
    updateSentOffset(offset: any) {
      const record = new Uint8Array(0x104);            // char[0x104] local
      let result = offset;
      this.sentOffset = result;
      if ((this.nodeState | 0) !== 1) {
        return result;
      }
      result = this.session.getLogLength();
      if (result !== (this.sentOffset | 0)) {
        return result;
      }
      this.nodeState = 2;
      formatPlayerCaughtUpRecord(record, this.startOffset, this.playerId);
      this.session.appendRecord(record);
      result = this.session.registerTurnDone();
      return result;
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
    setState(state: any) {
      this.nodeState = state | 0;
      return state;
    }

    // Original: sub_442ac8 at 0x442ac8
    /** Returns a player node's player id word. */
    getPlayerId() {
      // The original returns only a 16-bit word; its only caller stores that word.
      return this.playerId;
    }

    // Original: sub_442ae0 at 0x442ae0
    // Stores and returns the low 16 bits of playerId.
    /** Sets a player node's player id word. */
    setPlayerId(playerId: any) {
      const id = int16(playerId);
      this.playerId = id;
      return id;
    }

    // Original: sub_442af8 at 0x442af8
    /** Returns the player node's start offset. */
    getStartOffset() {
      return this.startOffset | 0;
    }

    // Original: sub_442b10 at 0x442b10
    // Returns offset.
    /** Sets the player node's start offset. */
    setStartOffset(offset: any) {
      this.startOffset = offset | 0;
      return offset;
    }
}

