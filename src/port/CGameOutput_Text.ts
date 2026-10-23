// Output stream that writes values as text into a packet buffer and sends it as a CPacket through the
// comm object; extends CGameOutput. packetText[0] is the length byte, the text follows; writeCursor indexes it.
// Pointers into byte arrays are typed-array views starting at the pointed-to byte (`arr.subarray(off)`).
// Original: vtable 0x476564, size 0x110.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { CGameOutput, setClass } from "./classes.ts";
import { crtOperatorNew, sprintf, strlen } from "./crt.js";
// </imports>

// vtable 0x476564
export class CGameOutput_Text extends CGameOutput {
    // Original: sub_405400 at 0x405400
    // Writes a signed byte as text. Returns the new cursor.
    writeInt8(value: any) {
        const num = (value << 24) >> 24;
        sprintf(this.packetText.subarray(this.writeCursor), 0x476538, num);
        const written = strlen(this.packetText.subarray(this.writeCursor));
        const newCursor = (written + this.writeCursor) | 0;
        this.writeCursor = newCursor;
        return newCursor;
    }

    // Original: sub_405450 at 0x405450
    // Writes an int16 as text. Returns the new cursor.
    writeInt16(value: any) {
        const num = (value << 16) >> 16;
        sprintf(this.packetText.subarray(this.writeCursor), 0x476538, num);
        const written = strlen(this.packetText.subarray(this.writeCursor));
        const newCursor = (written + this.writeCursor) | 0;
        this.writeCursor = newCursor;
        return newCursor;
    }

    // Original: sub_405498 at 0x405498
    // Writes an int32 as text. Returns the new cursor.
    writeInt32(value: any) {
        sprintf(this.packetText.subarray(this.writeCursor), 0x47653c, value | 0);
        const written = strlen(this.packetText.subarray(this.writeCursor));
        const newCursor = (written + this.writeCursor) | 0;
        this.writeCursor = newCursor;
        return newCursor;
    }

    // Original: sub_4054e0 at 0x4054e0
    // Writes a length-prefixed string: the length byte at the cursor, then the text. Returns the new cursor.
    // UNVERIFIED: representation of text (a byte view or an image VA, as the strlen/sprintf shims accept).
    writeString(text: any) {
        const textLen = strlen(text);
        // UNVERIFIED: no bounds check in the original (cursor index into the 0x104-byte buffer).
        this.packetText[this.writeCursor] = (textLen << 24) >> 24;
        this.writeCursor = (this.writeCursor + 1) | 0;
        sprintf(this.packetText.subarray(this.writeCursor), 0x476546, text);
        const written = strlen(this.packetText.subarray(this.writeCursor));
        const newCursor = (written + this.writeCursor) | 0;
        this.writeCursor = newCursor;
        return newCursor;
    }

    // Original: sub_405536 at 0x405536
    // Appends "\n", sets the length byte, copies packetText into a new CPacket and sends it through comm;
    // deletes the packet if the send returns 0.
    // Returns 0 if the packet could not be allocated; else the send result; if that was 0, the destructor's result.
    endWrite() {
        const text = this.packetText.subarray(1);
        const textLen = strlen(text);
        const gameComm = this.comm;
        // UNVERIFIED: no bounds check in the original (textLen + 2 may exceed the 0x104-byte buffer).
        this.packetText[textLen + 1] = 0xa;
        this.packetText[textLen + 2] = 0;
        const packetLen = strlen(text);
        this.packetText[0] = (packetLen << 24) >> 24;
        const buf = this.packetText;
        let res: any = crtOperatorNew(0x10c);
        let packet: any = res;
        if (packet !== 0) {
            zeroInit(packet, 'CPacket');                       // new memory is zero-filled
            res = packet.initPacket();
            packet = res;
        }
        if (packet === 0) {
            return res;
        }
        // zero-extended length byte + 1
        const payloadLen = (buf[0] & 0xff) + 1;
        packet.setPayloadBytes(buf, payloadLen);
        res = gameComm.sendPacket(packet);
        if (res === 0) {
            if (packet !== 0) {
                res = packet.destroy(1);
            }
        }
        return res;
    }

    // Original: sub_4055c6 at 0x4055c6
    // Resets the cursor. Returns this.
    beginWrite() {
        this.writeCursor = 1;
        return this;
    }

    // Original: sub_4053d4 at 0x4053d4
    // Returns this.
    /** Constructor (CGameOutput_Text). */
    initGameOutputText(gameComm: any): any {
        this.initGameOutput();
        setClass(this, CGameOutput_Text);
        this.comm = gameComm;
        this.writeCursor = 1;
        return this;
    }

    // Original: sub_415044 at 0x415044
    // Called on the world's output stream. Returns this.
    /** Writes the command type byte and command body to the stream if its type is nonzero. */
    writeCommand(command: any) {
        let factoryId = command.getFactoryId();
        if ((factoryId & 0xff) !== 0) {
            this.beginWrite();
            factoryId = command.getFactoryId();
            // only the low byte of the factory id is written
            this.writeInt8(factoryId);
            command.writeToStream(this);
            this.endWrite();
        }
        return this;
    }
}
