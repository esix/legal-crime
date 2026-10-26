// Reads multiplayer commands from a received network packet, parsing the payload as text tokens. Extends CGameInput.
// Pointers into byte arrays are typed-array views starting at the pointed-to byte (`arr.subarray(off)`);
// scalar out-params are refs (`.set`).
// Original: vtable 0x476514, size 0x114.
// <imports>
import { int16, int8, localRef } from "../runtime/mem.js";
import { CGameInput, setClass } from "./classes.ts";
import { cString, crtOperatorDelete, format, memmove, scanText } from "./crt.js";
import { createObjectByTypeId } from "./objectFactory.js";
import { measureNextToken } from "./text.js";
import { appendErrorLog } from "./textLog.js";
// </imports>

// vtable 0x476514
export class CGameInput_Packet extends CGameInput {
    // Original: sub_404f58 at 0x404f58
    // Fetches the next packet into packetData.
    beginRead() {
        // UNVERIFIED: uninitialised in the original; 0 here. It is only read after the receive call below, which is
        // expected to write it.
        const packetRef = localRef(0);
        const gameComm = this.comm;
        const received = gameComm.receiveGamePacket(packetRef);
        if (received === 0) {
            return 0;
        }
        const len = packetRef.get().getPayloadLength();
        const src = packetRef.get().getPayloadBuffer();
        memmove(this.packetData, src, len);
        const payloadLen = packetRef.get().getPayloadLength() | 0;
        if (packetRef.get() !== 0) {
            const inPacket = packetRef.get();
            inPacket.destroy(1);
        }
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
        return; // the original returns no value here
    }

    // Parses the number at the cursor with format and moves the cursor past its token.
    // UNVERIFIED: when there is no number the original leaves the caller's variable unchanged (an uninitialised
    // local in most callers); 0 here.
    private readNumber(format: string): number {
        const value = scanText(this.packetData.subarray(this.readCursor), format).values[0] ?? 0;
        this.readCursor = (this.readCursor + measureNextToken(this.packetData.subarray(this.readCursor))) | 0;
        return value;
    }

    // Original: sub_405012 at 0x405012
    // (The original stores the value through a pointer and returns the token length.)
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
    // Reads a length-prefixed string: skips spaces (while cursor < 0xff, signed) and returns the text after the
    // length byte. (The original copies it into the caller's buffer and returns the length.)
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
        const cur = this.readCursor;
        const len = this.packetData[cur];
        // UNVERIFIED: a negative length byte is a huge copy count in the original; here it reads nothing.
        return cString(this.packetData.subarray(cur + 1, cur + 1 + Math.max(len, 0)));
    }

    // Original: sub_4051a7 at 0x4051a7
    // Writes the packet length and data to the error log.
    dumpDebug() {
        let message = "";
        const dataLen = this.packetData[0];
        // "Packet Data len: %ld"
        message = format("Packet Data len: %ld", dataLen);
        appendErrorLog(message, 0x123);
        message = format("Data: (%s)", this.packetData.subarray(1));
        const result = appendErrorLog(message, 0x125);
        return result;
    }

    // Original: sub_405176 at 0x405176
    /** Constructor (CGameInput_Packet). */
    initGameInputPacket(world: any, gameComm: any): any {
        this.initGameInput(world);
        setClass(this, CGameInput_Packet);
        this.comm = gameComm;
        return this;
    }

    // Original: sub_414fd0 at 0x414fd0
    // Reads a command type byte, creates the command, loads it from the stream, and deletes it again if it fails
    // validation. (The original stores the command through a pointer and returns this.)
    /** Reads a command from the next packet: the command, or 0 when there is none or it is rejected. */
    readCommand(): any {
        if ((this.beginRead() & 0xffff) === 0) {
            return 0;
        }
        const command: any = createObjectByTypeId(this.readInt8());
        command.setWorld(this.getWorld());
        command.readFromStream(this);
        this.endRead();
        if (command.validateCommand() === 0) {
            crtOperatorDelete(command);
            return 0;
        }
        return command;
    }
}

