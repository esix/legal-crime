// Output stream that writes values as text into a packet buffer and sends it as a CPacket through the
// comm object; extends CGameOutput. packetText[0] is the length byte, the text follows; writeCursor indexes it.
// Pointers into byte arrays are typed-array views starting at the pointed-to byte (`arr.subarray(off)`).
// Original: vtable 0x476564, size 0x110.
// <imports>
import { NULL, int16, int8 } from "../runtime/mem.ts";
import { CGameOutput, CPacket, setClass } from "./classes.ts";
import { cString, format, strlen } from "./crt.ts";
import { storeText } from "./packets.ts";
// </imports>
import type { CFactoryObject, GameCommunication } from "./classes.ts";

// vtable 0x476564
export class CGameOutput_Text extends CGameOutput {
    comm: GameCommunication = NULL;    // +0x04 set by the constructor and never cleared
    packetText = new Int8Array(260);   // +0x08 int8[260], [0] is the length byte
    writeCursor = 0;                   // +0x10c
    // Stores text at the cursor (see storeText) and moves the cursor past it; returns the new cursor.
    appendText(text: string) {
        this.writeCursor = (this.writeCursor + storeText(this.packetText, this.writeCursor, text)) | 0;
        return this.writeCursor;
    }

    // Original: sub_405400 at 0x405400
    // Writes a signed byte as text. Returns the new cursor.
    writeInt8(value: number) {
        return this.appendText(format("%d ", int8(value)));
    }

    // Original: sub_405450 at 0x405450
    // Writes an int16 as text. Returns the new cursor.
    writeInt16(value: number) {
        return this.appendText(format("%d ", int16(value)));
    }

    // Original: sub_405498 at 0x405498
    // Writes an int32 as text. Returns the new cursor.
    writeInt32(value: number) {
        return this.appendText(format("%ld ", value | 0));
    }

    // Original: sub_4054e0 at 0x4054e0
    // Writes a length-prefixed string: the length byte at the cursor, then the text. Returns the new cursor.
    writeString(text: string) {
        // Original bug: no bounds check (cursor index into the 0x104-byte buffer); a typed-array store past the end
        // is dropped here.
        this.packetText[this.writeCursor] = int8(strlen(text));
        this.writeCursor = (this.writeCursor + 1) | 0;
        return this.appendText(cString(text));
    }

    // Original: sub_405536 at 0x405536
    // Appends "\n", sets the length byte, copies packetText into a new CPacket and sends it through comm;
    // deletes the packet if the send returns 0.
    // Returns the send result; if that was 0, the destructor's result.
    endWrite() {
        const text = this.packetText.subarray(1);
        const textLen = strlen(text);
        const gameComm = this.comm;
        // Original bug: no bounds check (textLen + 2 may exceed the 0x104-byte buffer); a typed-array store past the
        // end is dropped here.
        this.packetText[textLen + 1] = 0xa;
        this.packetText[textLen + 2] = 0;
        const packetLen = strlen(text);
        this.packetText[0] = int8(packetLen);
        const buf = this.packetText;
        const packet = new CPacket().initPacket();
        // zero-extended length byte + 1
        const payloadLen = (buf[0] & 0xff) + 1;
        packet.setPayloadBytes(buf, payloadLen);
        let result: number | CPacket = gameComm.sendPacket(packet);
        if (result === 0) {
            result = packet.destroy(1);
        }
        return result;
    }

    // Original: sub_4055c6 at 0x4055c6
    // Resets the cursor. Returns this.
    beginWrite() {
        this.writeCursor = 1;
        return this;
    }

    // Original: sub_4053d4 at 0x4053d4
    /** Constructor (CGameOutput_Text). */
    initGameOutputText(gameComm: GameCommunication): this {
        this.initGameOutput();
        setClass(this, CGameOutput_Text);
        this.comm = gameComm;
        this.writeCursor = 1;
        return this;
    }

    // Original: sub_415044 at 0x415044
    // Called on the world's output stream. Returns this.
    /** Writes the command type byte and command body to the stream if its type is nonzero. */
    writeCommand(command: CFactoryObject) {
        if ((command.getFactoryId() & 0xff) !== 0) {
            this.beginWrite();
            // Only the low byte of the factory id is written. (The original calls getFactoryId again here; kept.)
            this.writeInt8(command.getFactoryId());
            command.writeToStream(this);
            this.endWrite();
        }
        return this;
    }
}
