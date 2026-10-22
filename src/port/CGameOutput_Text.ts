// CGameOutput_Text — vtable 0x476564, base CGameOutput 0x47654c, size 0x110 (UIObjectsSmall.md §17.2;
// _layouts.json "CGameOutput_Text"). Fields: +0x4 ptr comm object (CApp+0xe0), +0x8 int8[0x104] packet text
// ([0] = length byte, text from +0x9), +0x10c int32 write cursor (byte index into +0x8).
// Pointers into byte arrays are typed-array views starting at the pointed-to byte (`arr.subarray(off)`).
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { CGameOutput, setClass } from "./classes.ts";
import { crtOperatorNew, sprintf, strlen } from "./crt.js";
// </imports>

// vtable 0x476564
export class CGameOutput_Text extends CGameOutput {
    // Original: sub_405400 at 0x405400
    // vtable 0x476564 slot +0x8 (write byte). __thiscall (ecx = this), ret 4: s0 = char value (movsx byte @0x405407).
    // Returns the new cursor (eax = strlen + cursor, stored @0x40543d).
    writeInt8(value: any): any {
        const num = (value << 24) >> 24;
        sprintf(this.packetText.subarray(this.writeCursor), 0x476538, num);
        const written = strlen(this.packetText.subarray(this.writeCursor));
        const newCursor = (written + this.writeCursor) | 0;
        this.writeCursor = newCursor;
        return newCursor;
    }

    // Original: sub_405450 at 0x405450
    // vtable 0x476564 slot +0xc (write int16). __thiscall (ecx = this), ret 4: s0 = int16 value (movsx word @0x405457).
    // Returns the new cursor.
    writeInt16(value: any): any {
        const num = (value << 16) >> 16;
        sprintf(this.packetText.subarray(this.writeCursor), 0x476538, num);
        const written = strlen(this.packetText.subarray(this.writeCursor));
        const newCursor = (written + this.writeCursor) | 0;
        this.writeCursor = newCursor;
        return newCursor;
    }

    // Original: sub_405498 at 0x405498
    // vtable 0x476564 slot +0x10 (write int32). __thiscall (ecx = this), ret 4: s0 = int32 value (push dword @0x40549f).
    // Returns the new cursor.
    writeInt32(value: any): any {
        sprintf(this.packetText.subarray(this.writeCursor), 0x47653c, value | 0);
        const written = strlen(this.packetText.subarray(this.writeCursor));
        const newCursor = (written + this.writeCursor) | 0;
        this.writeCursor = newCursor;
        return newCursor;
    }

    // Original: sub_4054e0 at 0x4054e0
    // vtable 0x476564 slot +0x4 (write length-prefixed string). __thiscall (ecx = this), ret 4: s0 = char* string.
    // Stores strlen(s0) as a byte at packetText (+0x8)[cursor], cursor++, sprintf("%s") at the cursor, cursor += strlen.
    // Returns the new cursor.
    // UNVERIFIED: representation of s0 (a byte view or an image VA, as the sub_469274/sub_46956c shims accept).
    writeString(text: any): any {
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
    // vtable 0x476564 slot +0x14 (finalise + send). __thiscall (ecx = this), plain `ret`.
    // Appends "\n", sets the length byte, wraps packetText (+0x8) in a new CPacket (0x10c, ctor sub_442b70) and sends it
    // through comm (+0x4)->vtable[0x28]; deletes the packet if the send returns 0.
    // Returns eax: 0 if the packet is 0; else the send result; else (send returned 0) the deleting dtor's eax.
    endWrite(): any {
        const text = this.packetText.subarray(1);
        const textLen = strlen(text);
        const gameComm = this.comm;
        // UNVERIFIED: no bounds check in the original (edi + 2 may exceed the 0x104-byte buffer).
        this.packetText[textLen + 1] = 0xa;
        this.packetText[textLen + 2] = 0;
        const packetLen = strlen(text);
        this.packetText[0] = (packetLen << 24) >> 24;
        const buf = this.packetText;
        let res: any = crtOperatorNew(0x10c);
        let packet: any = res;
        if (packet !== 0) {
            zeroInit(packet, 'CPacket');                       // new memory is zero-filled (ctor sub_442b70 = CPacket)
            res = packet.initPacket();
            packet = res;
        }
        // the two strlen pushes
        if (packet === 0) {
            return res;                                     // new result or sub_442b70 result
        }
        // zero-extended length byte + 1
        const payloadLen = ((buf[0] & 0xff) + 1) | 0;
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
    // vtable 0x476564 slot +0x0 (reset). __thiscall (ecx = this, spilled to [ebp-4]), plain `ret`.
    // Returns this (eax = [ebp-4] loaded @0x4055cd, not overwritten).
    beginWrite(): any {
        this.writeCursor = 1;
        return this;
    }

    // Original: sub_4053d4 at 0x4053d4
    // ctor. __thiscall (ecx = this), ret 4: s0 = comm object (+0x4). Returns ecx after sub_405297, which leaves
    // sub_405297 only spills ecx and uses eax, 0x40529b..0x4052a1
    /** Constructor (CGameOutput_Text). */
    initGameOutputText(gameComm: any): any {
        this.initGameOutput();
        setClass(this, CGameOutput_Text);
        this.comm = gameComm;
        this.writeCursor = 1;
        return this;
    }

    // Original: sub_415044 at 0x415044
    // cdecl (caller cleanup, 2 slots): s0 = output stream (CGameOutput*: CWorld+0x4ce at the only call site 0x43b2bb),
    // s1 = command object (CCommand*, the arg of sub_43b297). Writes the command type and the command to the stream
    // if the command's slot +0x50 (type byte) is nonzero. Returns s0 (eax = ebx @0x41507e).
    /** Writes the command type byte and command body to the stream if its type is nonzero. */
    writeCommand(command: any): any {
        let factoryId: any = command.getFactoryId();
        if ((factoryId & 0xff) !== 0) {
            this.beginWrite();
            factoryId = command.getFactoryId();
            // (slot +0x50 is al-only for most CCommand classes; the callee, e.g. CGameOutput_Text sub_405400, reads
            // only the low byte: movsx eax, byte [ebp+0x8] @0x405407)
            this.writeInt8(factoryId);
            command.writeToStream(this);
            this.endWrite();
        }
        return this;
    }
}
