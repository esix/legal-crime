// CRelayGame.js — element functions of the static array CRelayGame[1000] at 0x4a1978 (0x8c each, no vtable),
// batch B_442432. Strict port of: sub_442432, sub_4427e7.
//
// _layouts.json lists CRelayGame with size 0x8c and NO fields (_globals.md 0x4a1978, Q6: element layout out of
// scope). The only field touched here is +0x88, accessed as a full dword (mov dword ptr [eax+0x88], 0 /
// mov eax, dword ptr [eax+0x88]); it is named useState (+0x88) per _conventions.md §1 (spec gap reported).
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
    // Element ctor: sub_442840 calls sub_46b8e8(0x4a1978, 0x8c, 0x3e8, sub_442432) (_globals.md line 2175).
    // __fastcall/thiscall, no stack slots; eax = this on return (0x442439: mov eax, [ebp-4]).
    /** Element constructor: clears the in-use flag at +0x88; returns this. */
    initPoolEntry(): any {
        this.useState = 0;
        return this;
    }

    // Original: sub_442450 at 0x442450
    // thiscall (ecx = CRelayGame element), plain ret. Marks the element in use, opens the next "gam%05ld" file with
    // mode "wb+" into +0x64 and resets the list/counter fields. Returns -1 if fopen fails, else 0.
    /** Marks the entry in use, opens the next gam%05ld file and resets the player list and counters. */
    openGameSession() {
      const fileName = new Uint8Array(0x100);            // [ebp-0x100]: char[0x100] local (sub esp, 0x100 @0x442453)
      let value = 1;
      this.useState = value;
      G.data_48d6f8 = (G.data_48d6f8 + 1) | 0;
      sprintf(fileName, 0x48d700, G.data_48d6f8);
      value = fopen(fileName, 0x48d6fc);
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
    // thiscall (ecx = CRelayGame element), plain ret. Returns the first node from the head +0x68 whose sub_442a90
    // value is 3, or 0.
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
    // thiscall (ecx = CRelayGame element, s0 = CRelayPlayer node), `ret 4`. Returns ax-only per _abi.json: eax at the ret is
    // sub_442a30's eax.
    /** Increments the active player count and sets the node back to state 1. */
    reactivatePlayer(node: any) {
      this.connectedPlayerCount = ((this.connectedPlayerCount + 1) << 16) >> 16;
      node.setState(1);
      return node.updateSentOffset(0);
    }

    // Original: sub_442660 at 0x442660
    // thiscall (ecx = CRelayGame element, s0 = CRelayPlayer node), `ret 4`. Appends node s0 at the tail +0x6c (or makes it
    // the only node), calls sub_4429e0(node, this), increments the word counters +0x70 and +0x72.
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
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_4427c0 at 0x4427c0
    // thiscall on CRelayGame: ++(int16)+0x78 and return it in ax.
    /** Increments and returns the next player id counter at +0x78. */
    allocatePlayerId() {
      this.lastPlayerId = ((this.lastPlayerId + 1) << 16) >> 16;
      // mov ax, word [eax+0x78]. The upper 16 bits of eax are the high half of the object pointer; both
      // callers (0x444f38, 0x444fee) store ax and push eax to sub_442ae0, which reads only ax.
      return this.lastPlayerId;
    }

    // Original: sub_4427e7 at 0x4427e7
    // Returns the dword at +0x88 (sub_4423c0 0x4423e3 loops i < 0x3e8 and picks the first element returning 0).
    /** Returns the in-use state at +0x88 (0 = free). */
    getUseState() {
        return this.useState | 0;
    }

    // Original: sub_4424e0 at 0x4424e0
    // thiscall (ecx = CRelayGame element), plain ret. Marks the element free, unlinks every node from the list head
    // +0x68 with sub_442538, closes the +0x64 stream. Returns 0.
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
    // thiscall (ecx = CRelayGame element), plain ret. Sets +0x88 = 2; eax is left = this (0x442527).
    /** Sets a game session's +0x88 state to 2 and returns it. */
    markClosing() {
      this.useState = 2;
      return this;
    }

    // Original: sub_442538 at 0x442538
    // thiscall (ecx = CRelayGame element, s0 = CRelayPlayer node), `ret 4`. Unlinks node s0 from the doubly linked list
    // (+0x68 head, +0x6c tail) using the node accessors sub_442870 / sub_442890 / sub_4428b0 / sub_4428d0, then
    // calls sub_442945 on the node and returns its eax.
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
    // thiscall (ecx = CRelayGame element, s0 = CRelayPlayer node, s1 = int32 flag), `ret 8`. Returns ax-only per _abi.json:
    // eax at the ret is the last callee's eax (printf on the finish path, sub_442750 otherwise); no caller uses it
    // (0x44519f, 0x4452a5).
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
        return printf(0x48d709);                    // ax-only: eax = printf result
      }
      this.recountTurnDone();
      return this.advanceTurn();
    }

    // Original: sub_4426d0 at 0x4426d0
    // thiscall (ecx = CRelayGame element, s0 = Pascal buffer), `ret 4`. Writes the s0[0] + 1 bytes of s0 at file
    // offset +0x7c of the +0x64 stream and stores the new ftell position in +0x7c (returned).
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
    // thiscall (ecx = CRelayGame element, s0 = destination buffer, s1 = byte count, s2 = file offset), `ret 0xc`.
    // fseek(+0x64, s2, SEEK_SET); returns fread(s0, 1, s1, +0x64).
    /** Reads bytes from a game session's log file at the given offset. */
    readLog(buffer: any, byteCount: any, fileOffset: any) {
      fseek(this.logFile, fileOffset, 0);
      return fread(buffer, 1, byteCount, this.logFile);
    }

    // Original: sub_442750 at 0x442750
    // thiscall (ecx = CRelayGame element), plain ret. When the word +0x74 has reached the word +0x72, resets +0x74,
    // advances the byte +0x76 modulo 0x80, formats it with sub_442310 into a local buffer and appends that to the
    // file with sub_4426d0. Returns ax-only per _abi.json: ax = word +0x74 on the early exit (upper eax stale),
    // else eax = sub_4426d0's result.
    /** When all players are ready, bumps the session turn and logs a turn message. */
    advanceTurn() {
      const msgBuffer = new Uint8Array(0x100);            // [ebp-0x100]: char[0x100] local (sub esp, 0x100 @0x442753)
      const doneCount = this.turnDoneCount;
      if (doneCount < this.connectedPlayerCount) {
        return doneCount;                                      // ax-only result
      }
      this.turnDoneCount = 0;
      const nextTurn = (this.currentTurn + 1) | 0;
      const turn = (nextTurn % 0x80) | 0;
      this.currentTurn = (turn << 24) >> 24;
      formatTurnMessage(msgBuffer, turn);
      return this.appendRecord(msgBuffer);
    }

    // Original: sub_4427a0 at 0x4427a0
    // thiscall on CRelayGame: ++(int16)+0x74, then sub_442750 (which resets the counter and writes a record when it
    // reaches +0x72). Returns ax-only per _abi.json: eax is whatever sub_442750 left.
    /** Counts one more player done with the turn; advances the session turn when all are done. */
    registerTurnDone() {
      this.turnDoneCount = ((this.turnDoneCount + 1) << 16) >> 16;
      return this.advanceTurn();
    }

    // Original: sub_4427d6 at 0x4427d6
    // thiscall on CRelayGame: returns the dword at +0x7c.
    /** Returns the session log file's write position (bytes logged so far). */
    getLogLength() {
      return this.logLength | 0;
    }

    // Original: sub_442800 at 0x442800
    // thiscall on CRelayGame: (int16)+0x74 = number of CRelayPlayer list entries (from head +0x68, linked by +0x70) whose
    // byte +0x78 equals this byte +0x76.
    /** Recounts session players whose turn byte equals the session's current turn. */
    recountTurnDone() {
      let node = this.firstPlayer;
      this.turnDoneCount = 0;
      if (node) {
        // pointers to this's fields, read below
        do {
          const turn = node.getAckedTurn();
          if ((turn & 0xff) === (this.currentTurn & 0xff)) {
            this.turnDoneCount = ((this.turnDoneCount + 1) << 16) >> 16;
          }
          node = node.getNext();
        } while (node);
      }
      return; // eax not set: original returns caller's stale eax (or sub_442890's 0 when the loop ran)
    }

    // Original: sub_442b50 at 0x442b50
    // thiscall on CRelayGame: returns the byte at +0x76 in al.
    /** Returns the session's current turn byte. */
    getCurrentTurn() {
      // mov al, byte [eax+0x76]. The upper 24 bits of eax are the object pointer's; the only caller
      // (0x4429b4, sub_442960) compares al only.
      return this.currentTurn & 0xff;
    }
}

