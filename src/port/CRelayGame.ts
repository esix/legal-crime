// One game session of the relay server: its linked list of players, turn counter and log file.
// The sessions are elements of a static array of 1000 (G.relayGamePool).
// Dead code: the game never runs the relay server. Only the pool's element constructor runs (at boot, from
// relayServer.ts initGameSessionPool); the other methods are called only by each other.
// Original: size 0x8c, no vtable.
// <imports>
import { cbyte, int16, int8 } from "../runtime/mem.ts";
import { printf } from "./crt.ts";
import { formatTurnMessage } from "./packets.ts";
import type { CRelayPlayer } from "./classes.ts";
import type { BinaryFile } from "./gameFiles.ts";
// </imports>

// CRelayGame has no vtable; its member functions are methods of this class.
export class CRelayGame {
    logFile: BinaryFile | 0 = 0;         // +0x64
    firstPlayer: CRelayPlayer | 0 = 0;   // +0x68
    lastPlayer: CRelayPlayer | 0 = 0;    // +0x6c
    playerNodeCount = 0;                 // +0x70 int16
    connectedPlayerCount = 0;            // +0x72 int16
    turnDoneCount = 0;                   // +0x74 int16
    currentTurn = 0;                     // +0x76 int8
    lastPlayerId = 0;                    // +0x78 int16
    logLength = 0;                       // +0x7c
    unused80 = 0;                        // +0x80 only has its initial 0
    unused84 = 0;                        // +0x84 only has its initial 0
    useState = 0;                        // +0x88

    // Original: sub_442432 at 0x442432
    /**
     * Element constructor (CRelayGame): clears the in-use flag at +0x88.
     *
     * Array element constructor, run for all 1000 sessions.
     */
    initPoolEntry(): this {
        this.useState = 0;
        return this;
    }

    // Original: sub_4424e0 at 0x4424e0
    /** Frees a game session: unlinks all its players and closes its log file. */
    closeSession() {
        this.useState = 0;
        while (this.firstPlayer !== 0) {
            this.unlinkPlayer(this.firstPlayer);
        }
        (this.logFile as BinaryFile).close();
    }

    // Original: sub_442538 at 0x442538
    /** Removes a player node from a game session's linked list and resets its state. */
    unlinkPlayer(player: CRelayPlayer) {
        const prev = player.getPrev();
        const next = player.getNext();
        if (prev !== 0) {
            prev.setNext(next);
        }
        if (next !== 0) {
            next.setPrev(prev);
        }
        if (prev === 0) {
            this.firstPlayer = next;
        }
        if (next === 0) {
            this.lastPlayer = prev;
        }
        player.markFree();
    }

    // Original: sub_442593 at 0x442593
    /** Removes or marks a session player gone; closes the session when none remain. */
    dropPlayer(player: CRelayPlayer, markDisconnected: number) {
        if (markDisconnected !== 1) {
            this.unlinkPlayer(player);
            this.playerNodeCount = int16(this.playerNodeCount - 1);
        } else {
            player.setState(3);
        }
        this.connectedPlayerCount = int16(this.connectedPlayerCount - 1);
        const connectedCount = this.connectedPlayerCount;
        if (this.playerNodeCount === 0 || connectedCount === 0) {
            this.closeSession();
            printf("Game finished.\n");
            return;
        }
        this.recountTurnDone();
        this.advanceTurn();
    }

    // Original: sub_4426d0 at 0x4426d0
    /**
     * Writes a Pascal-style message at the session log's end offset and updates it.
     *
     * The message is message[0] + 1 bytes long, written at file offset logLength; the new end offset is stored in
     * logLength and returned.
     */
    appendRecord(message: Uint8Array) {
        const recordLen = (cbyte(message, 0) + 1) | 0;
        this.logLength = (this.logFile as BinaryFile).writeAt(this.logLength, message, recordLen);
        return this.logLength;
    }

    // Original: sub_442750 at 0x442750
    /**
     * When all players are ready, bumps the session turn and logs a turn message.
     *
     * When turnDoneCount has reached connectedPlayerCount, resets it, advances currentTurn modulo 0x80, formats it
     * into a turn message and appends that to the log file.
     */
    advanceTurn() {
        const msgBuffer = new Uint8Array(0x100);            // char[0x100] local
        const doneCount = this.turnDoneCount;
        if (doneCount < this.connectedPlayerCount) {
            return;
        }
        this.turnDoneCount = 0;
        const nextTurn = (this.currentTurn + 1) | 0;
        const turn = (nextTurn % 0x80) | 0;
        this.currentTurn = int8(turn);
        formatTurnMessage(msgBuffer, turn);
        this.appendRecord(msgBuffer);
    }

    // Original: sub_442800 at 0x442800
    /** Recounts session players whose turn byte equals the session's current turn. */
    recountTurnDone() {
        let node = this.firstPlayer;
        this.turnDoneCount = 0;
        for (; node !== 0; node = node.getNext()) {
            const turn = node.getAckedTurn();
            if (turn === this.currentTurn) {
                this.turnDoneCount = int16(this.turnDoneCount + 1);
            }
        }
        return;
    }

}

