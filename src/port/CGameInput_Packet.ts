// Reads multiplayer commands from a received network packet, parsing the payload as text tokens. Extends CGameInput.
// Pointers into byte arrays are typed-array views starting at the pointed-to byte (`arr.subarray(off)`);
// scalar out-params are refs (`.set`).
// Original: vtable 0x476514, size 0x114.
// <imports>
import { localRef } from "../runtime/mem.js";
import { CGameInput, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove, sprintf, sscanf } from "./crt.js";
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

    // Original: sub_405012 at 0x405012
    // Returns the token length.
    readInt8(out: any) {
        // UNVERIFIED: uninitialised in the original (a stale value is kept if sscanf assigns nothing); 0 here.
        const valueRef = localRef(0);
        sscanf(this.packetData.subarray(this.readCursor), " %d ", valueRef);
        const parsed = valueRef.get() & 0xff;
        out.set((parsed << 24) >> 24);
        const consumed = measureNextToken(this.packetData.subarray(this.readCursor));
        this.readCursor = (this.readCursor + consumed) | 0;
        return consumed;
    }

    // Original: sub_405061 at 0x405061
    // Returns the token length.
    readInt16(out: any) {
        // UNVERIFIED: uninitialised in the original (a stale value is kept if sscanf assigns nothing); 0 here.
        const valueRef = localRef(0);
        sscanf(this.packetData.subarray(this.readCursor), " %d ", valueRef);
        const parsed = valueRef.get() & 0xffff;
        out.set((parsed << 16) >> 16);
        const consumed = measureNextToken(this.packetData.subarray(this.readCursor));
        this.readCursor = (this.readCursor + consumed) | 0;
        return consumed;
    }

    // Original: sub_4050b2 at 0x4050b2
    // Returns the token length.
    readInt32(out: any) {
        // UNVERIFIED: uninitialised in the original (a stale value is kept if sscanf assigns nothing); 0 here.
        const valueRef = localRef(0);
        sscanf(this.packetData.subarray(this.readCursor), " %ld ", valueRef);
        const parsed = valueRef.get() | 0;
        out.set(parsed);
        const consumed = measureNextToken(this.packetData.subarray(this.readCursor));
        this.readCursor = (this.readCursor + consumed) | 0;
        return consumed;
    }

    // Original: sub_405101 at 0x405101
    // Reads a length-prefixed string into dest (a byte view): skips spaces (while cursor < 0xff, signed), copies
    // the bytes after the length byte, NUL-terminates. Returns the sign-extended length byte.
    readString(dest: any) {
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
        // UNVERIFIED: a negative length byte is pushed sign-extended, i.e. a huge size_t count to memmove.
        memmove(dest, this.packetData.subarray(cur + 1), len);
        const strLen = this.packetData[this.readCursor];
        // UNVERIFIED: for a negative length the original writes before dest; a typed-array store at a negative index is a no-op.
        dest[strLen] = 0;
        return strLen;
    }

    // Original: sub_4051a7 at 0x4051a7
    // Writes the packet length and data to the error log.
    dumpDebug() {
        const msgBuffer = new Int8Array(0x400);
        const dataLen = this.packetData[0];
        // "Packet Data len: %ld"
        sprintf(msgBuffer, "Packet Data len: %ld", dataLen);
        appendErrorLog(msgBuffer, 0x123);
        sprintf(msgBuffer, "Data: (%s)", this.packetData.subarray(1));
        const result = appendErrorLog(msgBuffer, 0x125);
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
    // validation. commandOut is a ref receiving the command (or 0). Returns this.
    /** Reads a command from the packet stream, creating and loading it; deletes it if rejected. */
    readCommand(commandOut: any) {
        // Uninitialised in the original, but never observed: readInt8 always stores the byte that is then read.
        const typeIdRef = localRef(0);
        commandOut.set(0);
        let res = this.beginRead();
        if ((res & 0xffff) !== 0) {
            this.readInt8(typeIdRef);
            res = createObjectByTypeId(typeIdRef.get());
            commandOut.set(res);
            res = this.getWorld();
            let command = commandOut.get();
            command.setWorld(res);
            command = commandOut.get();
            command.readFromStream(this);
            this.endRead();
            command = commandOut.get();
            res = command.validateCommand();
            if (res === 0) {
                crtOperatorDelete(commandOut.get());
                commandOut.set(0);
            }
        }
        return this;
    }
}

