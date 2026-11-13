// Reads multiplayer commands from a received network packet, parsing the payload as text tokens. Extends CGameInput.
// Pointers into byte arrays are typed-array views starting at the pointed-to byte (`arr.subarray(off)`).
// Original: vtable 0x476514, size 0x114.
// <imports>
import { NULL, int16, int8 } from "../runtime/mem.ts";
import { CGameInput, setClass } from "./classes.ts";
import { cString, crtOperatorDelete, memmove, scanText } from "./crt.ts";
import { createObjectByTypeId } from "./objectFactory.ts";
import { measureNextToken } from "./text.ts";
// </imports>
import type { CFactoryObject, CWorld, GameCommunication } from "./classes.ts";

// vtable 0x476514
export class CGameInput_Packet extends CGameInput {
    comm: GameCommunication = NULL;    // +0x08 set by the constructor and never cleared
    packetData = new Int8Array(260);   // +0x0c int8[260]
    readCursor = 0;                    // +0x110
    // Original: sub_405176 at 0x405176
    /** Constructor (CGameInput_Packet). */
    initGameInputPacket(world: CWorld, gameComm: GameCommunication): this {
        this.initGameInput(world);
        setClass(this, CGameInput_Packet);
        this.comm = gameComm;
        return this;
    }

    // Original: sub_404f58 at 0x404f58
    /** Fetches the next packet into packetData. */
    beginRead(): 0 | 1 {
        const packet = this.comm.receiveGamePacket();
        if (packet === 0) {
            return 0;
        }
        memmove(this.packetData, packet.getPayloadBuffer(), packet.getPayloadLength());
        const payloadLen = packet.getPayloadLength() | 0;
        packet.destroy(1);
        if (payloadLen < 0) {
            return 0;
        }
        if (payloadLen === 0) {
            return 0;
        }
        this.readCursor = 1;
        // no bounds check in the original
        this.packetData[payloadLen + 1] = 0;
        return 1;
    }

    // Original: sub_404fd3 at 0x404fd3
    endRead() {
        return;
    }

    /**
     * Parses the number at the cursor with format and moves the cursor past its token.
     *
     * Original bug: when there is no number the original leaves the caller's variable unchanged (an uninitialised
     * local in most callers); 0 here.
     */
    private readNumber(format: " %d " | " %ld "): number {
        const value = scanText(this.packetData.subarray(this.readCursor), format).values[0] ?? 0;
        this.readCursor = (this.readCursor + measureNextToken(this.packetData.subarray(this.readCursor))) | 0;
        return value;
    }

    // Original: sub_405012 at 0x405012
    /** (The original stores the value through a pointer and returns the token length.) */
    readInt8(): number {
        return int8(this.readNumber(" %d "));
    }

    // Original: sub_405061 at 0x405061
    readInt16(): number {
        return int16(this.readNumber(" %d "));
    }

    // Original: sub_4050b2 at 0x4050b2
    readInt32(): number {
        return this.readNumber(" %ld ") | 0;
    }

    // Original: sub_405101 at 0x405101
    /**
     * Reads a length-prefixed string: skips spaces (while cursor < 0xff, signed) and returns the text after the
     * length byte.
     *
     * (The original copies it into the caller's buffer and returns the length.)
     */
    readString(): string {
        let pos = this.readCursor;
        if (this.packetData[pos] === 0x20 && pos < 0xff) {
            do {
                this.readCursor = (this.readCursor + 1) | 0;
                pos = this.readCursor;
                if (this.packetData[pos] !== 0x20) {
                    break;
                }
            } while (this.readCursor < 0xff);
        }
        const lengthPos = this.readCursor;
        const length = this.packetData[lengthPos];
        // Original bug: a negative length byte is a huge copy count in the original; here it reads nothing.
        return cString(this.packetData.subarray(lengthPos + 1, lengthPos + 1 + Math.max(length, 0)));
    }

    // Original: sub_414fd0 at 0x414fd0
    /**
     * Reads a command from the next packet: the command, or 0 when there is none or it is rejected.
     *
     * Reads a command type byte, creates the command, loads it from the stream, and deletes it again if it fails
     * validation. (The original stores the command through a pointer and returns this.)
     */
    readCommand(): CFactoryObject | 0 {
        if (!this.beginRead()) {
            return 0;
        }
        // The original does not test the factory result for NULL.
        const command = createObjectByTypeId(this.readInt8()) as CFactoryObject;
        command.setWorld(this.getWorld());
        command.readFromStream(this);
        this.endRead();
        if (!command.validateCommand()) {
            crtOperatorDelete(command);
            return 0;
        }
        return command;
    }
}

