// One game session of the relay server: its linked list of players, turn counter and log file.
// The sessions are elements of a static array of 1000 (G.relayGamePool).
// Dead code: the game never runs the relay server. Only the pool's element constructor runs (at boot, from
// relayServer.ts initGameSessionPool); the other methods are called only by each other.
// Original: size 0x8c, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { cbyte } from "../runtime/mem.ts";
import { printf } from "./crt.ts";
import { formatTurnMessage } from "./packets.ts";
import type { CRelayPlayer } from "./classes.ts";
import type { BinaryFile } from "./gameFiles.ts";
// </imports>

// CRelayGame has no vtable; its member functions are methods of this class. zeroInit(obj, 'CRelayGame') gives an object its prototype.
export class CRelayGame {
    declare logFile: BinaryFile | 0;
    declare firstPlayer: CRelayPlayer | 0;
    declare lastPlayer: CRelayPlayer | 0;
    declare playerNodeCount: number;
    declare connectedPlayerCount: number;
    declare turnDoneCount: number;
    declare currentTurn: number;
    declare lastPlayerId: number;
    declare logLength: number;
    declare unused80: number;   // only zeroed by the layout initializer
    declare unused84: number;   // only zeroed by the layout initializer
    declare useState: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_442432 at 0x442432
    // Array element constructor, run for all 1000 sessions.
    /** Element constructor: clears the in-use flag at +0x88; returns this. */
    initPoolEntry(): this {
        this.useState = 0;
        return this;
    }

    // Original: sub_4424e0 at 0x4424e0
    /** Frees a game session: unlinks all its players and closes its log file. */
    closeSession() {
      this.useState = 0;
      if (this.firstPlayer) {
        do {
          this.unlinkPlayer(this.firstPlayer);
        } while (this.firstPlayer);
      }
      (this.logFile as BinaryFile).close();
      return 0;
    }

    // Original: sub_442538 at 0x442538
    /** Removes a player node from a game session's linked list and resets its state. */
    unlinkPlayer(player: CRelayPlayer) {
      const prev = player.getPrev();
      const next = player.getNext();
      if (prev) {
        prev.setNext(next);
      }
      if (next) {
        next.setPrev(prev);
      }
      if (!prev) {
        this.firstPlayer = next;
      }
      if (!next) {
        this.lastPlayer = prev;
      }
      return player.markFree();
    }

    // Original: sub_442593 at 0x442593
    // Returns the last callee's result (printf or advanceTurn); no caller uses it.
    /** Removes or marks a session player gone; closes the session when none remain. */
    dropPlayer(player: CRelayPlayer, markDisconnected: number) {
      if (markDisconnected !== 1) {
        this.unlinkPlayer(player);
        this.playerNodeCount = ((this.playerNodeCount - 1) << 16) >> 16;
      } else {
        player.setState(3);
      }
      this.connectedPlayerCount = ((this.connectedPlayerCount - 1) << 16) >> 16;
      const connectedCount = this.connectedPlayerCount;
      if (this.playerNodeCount === 0 || connectedCount === 0) {
        this.closeSession();
        return printf("Game finished.\n");
      }
      this.recountTurnDone();
      return this.advanceTurn();
    }

    // Original: sub_4426d0 at 0x4426d0
    // Writes the message[0] + 1 bytes of the Pascal-style message at file offset logLength and stores the new end
    // offset in logLength (returned).
    /** Writes a Pascal-style message at the session log's end offset and updates it. */
    appendRecord(message: Uint8Array) {
      const recordLen = (cbyte(message, 0) + 1) | 0;
      this.logLength = (this.logFile as BinaryFile).writeAt(this.logLength, message, recordLen);
      return this.logLength;
    }

    // Original: sub_442750 at 0x442750
    // When turnDoneCount has reached connectedPlayerCount, resets it, advances currentTurn modulo 0x80, formats it
    // into a turn message and appends that to the log file. Returns turnDoneCount on the early exit (only its low
    // 16 bits are meaningful in the original), else appendRecord's result.
    /** When all players are ready, bumps the session turn and logs a turn message. */
    advanceTurn() {
      const msgBuffer = new Uint8Array(0x100);            // char[0x100] local
      const doneCount = this.turnDoneCount;
      if (doneCount < this.connectedPlayerCount) {
        return doneCount;                                      // 16-bit result
      }
      this.turnDoneCount = 0;
      const nextTurn = (this.currentTurn + 1) | 0;
      const turn = (nextTurn % 0x80) | 0;
      this.currentTurn = (turn << 24) >> 24;
      formatTurnMessage(msgBuffer, turn);
      return this.appendRecord(msgBuffer);
    }

    // Original: sub_442800 at 0x442800
    /** Recounts session players whose turn byte equals the session's current turn. */
    recountTurnDone() {
      let node = this.firstPlayer;
      this.turnDoneCount = 0;
      if (node) {
        do {
          const turn = node.getAckedTurn();
          if ((turn & 0xff) === (this.currentTurn & 0xff)) {
            this.turnDoneCount = ((this.turnDoneCount + 1) << 16) >> 16;
          }
          node = node.getNext();
        } while (node);
      }
      return; // the original returns a stale value here (0 when the loop ran)
    }

}

