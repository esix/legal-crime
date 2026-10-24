// One game session of the relay server: its linked list of players, turn counter and log file.
// The sessions are elements of a static array of 1000.
// Original: size 0x8c, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout } from "../runtime/layouts.js";
import { cbyte } from "../runtime/mem.js";
import { fclose, fopen, fread, fseek, ftell, fwrite, printf, sprintf } from "./crt.js";
import { formatTurnMessage } from "./packets.js";
// </imports>

// CRelayGame has no vtable; its member functions are methods of this class. zeroInit(obj, 'CRelayGame') gives an object its prototype.
export class CRelayGame {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_442432 at 0x442432
    // Array element constructor, run for all 1000 sessions.
    /** Element constructor: clears the in-use flag at +0x88; returns this. */
    initPoolEntry(): any {
        this.useState = 0;
        return this;
    }

    // Original: sub_442450 at 0x442450
    // Opens the next "gam%05ld" file with mode "wb+". Returns -1 if fopen fails, else 0.
    /** Marks the entry in use, opens the next gam%05ld file and resets the player list and counters. */
    openGameSession() {
      const fileName = new Uint8Array(0x100);            // char[0x100] local
      let value = 1;
      this.useState = value;
      G.data_48d6f8 = (G.data_48d6f8 + 1) | 0;
      sprintf(fileName, "gam%05ld", G.data_48d6f8);
      value = fopen(fileName, "wb+");
      this.logFile = value;
      if (!value) {
        return -1;
      }
      value = 0;
      this.firstPlayer = value;
      this.lastPlayer = value;
      this.playerNodeCount = 0;
      this.connectedPlayerCount = 0;
      this.turnDoneCount = 0;
      this.currentTurn = 0;
      this.logLength = value;
      this.unknown80 = value;
      this.unknown84 = value;
      this.lastPlayerId = 2;
      return value;
    }

    // Original: sub_4425f6 at 0x4425f6
    /** Returns the first player node whose state is 3 (disconnected), or 0. */
    findDisconnectedPlayer() {
      let node = this.firstPlayer;
      if (node) {
        if (node.getState() !== 3) {
          do {
            node = node.getNext();
            if (!node) {
              break;
            }
          } while (node.getState() !== 3);
        }
      }
      return node;
    }

    // Original: sub_442634 at 0x442634
    /** Increments the active player count and sets the node back to state 1. */
    reactivatePlayer(node: any) {
      this.connectedPlayerCount = ((this.connectedPlayerCount + 1) << 16) >> 16;
      node.setState(1);
      return node.updateSentOffset(0);
    }

    // Original: sub_442660 at 0x442660
    /** Appends a player node to the list tail, links it to this session and bumps both counters. */
    appendPlayer(node: any) {
      const tail = this.lastPlayer;
      if (tail) {
        tail.setNext(node);
        node.setPrev(this.lastPlayer);
        node.setNext(0);
        this.lastPlayer = node;
      } else {
        node.setPrev(0);
        node.setNext(0);
        this.firstPlayer = node;
        this.lastPlayer = node;
      }
      node.attachToTransfer(this);
      this.playerNodeCount = ((this.playerNodeCount + 1) << 16) >> 16;
      this.connectedPlayerCount = ((this.connectedPlayerCount + 1) << 16) >> 16;
      return; // the original returns a stale value here
    }

    // Original: sub_4427c0 at 0x4427c0
    /** Increments and returns the next player id counter at +0x78. */
    allocatePlayerId() {
      this.lastPlayerId = ((this.lastPlayerId + 1) << 16) >> 16;
      // The original returns only a 16-bit value (the upper half of the register is stale); both callers use only
      // the low word.
      return this.lastPlayerId;
    }

    // Original: sub_4427e7 at 0x4427e7
    // The session allocator picks the first of the 1000 elements returning 0.
    /** Returns the in-use state at +0x88 (0 = free). */
    getUseState() {
        return this.useState | 0;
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
      fclose(this.logFile);
      return 0;
    }

    // Original: sub_442520 at 0x442520
    // Returns this.
    /** Sets a game session's +0x88 state to 2 and returns it. */
    markClosing() {
      this.useState = 2;
      return this;
    }

    // Original: sub_442538 at 0x442538
    /** Removes a player node from a game session's linked list and resets its state. */
    unlinkPlayer(player: any) {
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
    dropPlayer(player: any, markDisconnected: any) {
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
    // Writes the message[0] + 1 bytes of the Pascal-style message at file offset logLength and stores the new ftell
    // position in logLength (returned).
    /** Writes a Pascal-style message at the session log's end offset and updates it. */
    appendRecord(message: any) {
      fseek(this.logFile, this.logLength, 0);
      const recordLen = (cbyte(message, 0) + 1) | 0;
      fwrite(message, 1, recordLen, this.logFile);
      const filePos = ftell(this.logFile);
      this.logLength = filePos;
      return filePos;
    }

    // Original: sub_442716 at 0x442716
    /** Reads bytes from a game session's log file at the given offset. */
    readLog(buffer: any, byteCount: any, fileOffset: any) {
      fseek(this.logFile, fileOffset, 0);
      return fread(buffer, 1, byteCount, this.logFile);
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

    // Original: sub_4427a0 at 0x4427a0
    /** Counts one more player done with the turn; advances the session turn when all are done. */
    registerTurnDone() {
      this.turnDoneCount = ((this.turnDoneCount + 1) << 16) >> 16;
      return this.advanceTurn();
    }

    // Original: sub_4427d6 at 0x4427d6
    /** Returns the session log file's write position (bytes logged so far). */
    getLogLength() {
      return this.logLength | 0;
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

    // Original: sub_442b50 at 0x442b50
    /** Returns the session's current turn byte. */
    getCurrentTurn() {
      // The original returns only a byte (the upper 24 bits of the register are stale); the only caller compares
      // the low byte.
      return this.currentTurn & 0xff;
    }
}

