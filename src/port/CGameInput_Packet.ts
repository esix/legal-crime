// CGameInput_Packet — vtable 0x476514, base CGameInput 0x4764a0, size 0x114 (UIObjectsSmall.md §16.4;
// _layouts.json "CGameInput_Packet"). Fields: +0x8 ptr comm object (CApp+0xe0), +0xc int8[0x104] packet data,
// +0x110 int32 read cursor.
// Pointers into byte arrays are typed-array views starting at the pointed-to byte (`arr.subarray(off)`),
// as in free_402000.js sub_404fd8; scalar out-params are refs (`.set`).
// <imports>
import { localRef } from "../runtime/mem.js";
import { CGameInput, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove, sprintf, sscanf } from "./crt.js";
import { measureNextToken } from "./free_402000.js";
import { createObjectByTypeId } from "./free_427c28.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// vtable 0x476514
export class CGameInput_Packet extends CGameInput {
    // Original: sub_404f58 at 0x404f58
    // vtable 0x476514 slot +0x8 (fetch packet). __thiscall (ecx = this), plain `ret` (0 stack slots).
    // The `push eax` @0x404f5b only reserves the local [ebp-4] (out-param of the receive call); it is not a param.
    beginRead(): any {
        // UNVERIFIED: [ebp-4] starts as the caller's stale eax (push eax @0x404f5b); 0 here. It is only read after
        // the receive call below, which is expected to write it.
        const packetRef = localRef(0);                          // [ebp-4]; 0x404f60..0x404f63: lea ecx,[ebp-4]; push ecx
        const gameComm = this.comm;
        // receive packet into &var_4
        const received = gameComm.receiveGamePacket(packetRef);
        if (received === 0) {
            return 0;
        }
        const len = packetRef.get().getPayloadLength();
        const src = packetRef.get().getPayloadBuffer();
        memmove(this.packetData, src, len);                // memmove; args popped @0x404fa6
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
        // = packetData (+0xc)[esi + 1]; no bounds check in the original
        this.packetData[payloadLen + 1] = 0;
        return 1;
    }

    // Original: sub_404fd3 at 0x404fd3
    // vtable 0x476514 slot +0x4: empty, plain `ret`. No register/stack inputs (ecx not read).
    // Vtable-slot target: takes ecx first although the body never reads it.
    endRead(): any {
        return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_405012 at 0x405012
    // vtable 0x476514 slot +0x18 (read byte). __thiscall (ecx = this), ret 4: s0 = char* out (byte store @0x405040).
    // Returns the token length from sub_404fd8 (eax after `add [ecx], eax` @0x405055).
    readInt8(out: any): any {
        // UNVERIFIED: [ebp-8] is stack-uninitialised in the original (stale value kept if sscanf assigns nothing); 0 here.
        const valueRef = localRef(0);                          // [ebp-8]; 0x40501b..0x40501e: lea eax,[ebp-8]; push eax
        sscanf(this.packetData.subarray(this.readCursor), 0x476461, valueRef);
        const parsed = valueRef.get() & 0xff;
        out.set((parsed << 24) >> 24);                         // PseudoC char*
        const consumed = measureNextToken(this.packetData.subarray(this.readCursor));
        this.readCursor = (this.readCursor + consumed) | 0;
        return consumed;
    }

    // Original: sub_405061 at 0x405061
    // vtable 0x476514 slot +0x10 (read int16). __thiscall (ecx = this), ret 4: s0 = int16* out (word store @0x405090).
    // Returns the token length from sub_404fd8.
    readInt16(out: any): any {
        // UNVERIFIED: [ebp-8] is stack-uninitialised in the original (stale value kept if sscanf assigns nothing); 0 here.
        const valueRef = localRef(0);                          // [ebp-8]; 0x40506a..0x40506d: lea eax,[ebp-8]; push eax
        sscanf(this.packetData.subarray(this.readCursor), 0x476461, valueRef);
        const parsed = valueRef.get() & 0xffff;
        out.set((parsed << 16) >> 16);                         // PseudoC int16_t*
        const consumed = measureNextToken(this.packetData.subarray(this.readCursor));
        this.readCursor = (this.readCursor + consumed) | 0;
        return consumed;
    }

    // Original: sub_4050b2 at 0x4050b2
    // vtable 0x476514 slot +0x14 (read int32). __thiscall (ecx = this), ret 4: s0 = int32* out (dword store @0x4050e0).
    // Returns the token length from sub_404fd8.
    readInt32(out: any): any {
        // UNVERIFIED: [ebp-8] is stack-uninitialised in the original (stale value kept if sscanf assigns nothing); 0 here.
        const valueRef = localRef(0);                          // [ebp-8]; 0x4050bb..0x4050be: lea eax,[ebp-8]; push eax
        sscanf(this.packetData.subarray(this.readCursor), 0x476466, valueRef);
        const parsed = valueRef.get() | 0;
        out.set(parsed);                                    // PseudoC int32_t*
        const consumed = measureNextToken(this.packetData.subarray(this.readCursor));
        this.readCursor = (this.readCursor + consumed) | 0;
        return consumed;
    }

    // Original: sub_405101 at 0x405101
    // vtable 0x476514 slot +0xc (read length-prefixed string). __thiscall (ecx = this), ret 4: s0 = char* dst buffer
    // (byte view). Skips spaces (cursor < 0xff, signed), copies packetData (+0xc)[cur] bytes from packetData (+0xc)[cur+1..] to dst,
    // NUL-terminates dst. Returns the sign-extended length byte (eax from movsx @0x405160).
    readString(dest: any): any {
        let pos: any = this.readCursor;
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
        // src = packetData (+0xc) + cur + 1
        // UNVERIFIED: a negative length byte is pushed sign-extended, i.e. a huge size_t count to memmove.
        memmove(dest, this.packetData.subarray(cur + 1), len);
        const strLen = this.packetData[this.readCursor];
        // UNVERIFIED: for a negative length the original writes before dst; a typed-array store at a negative index is a no-op.
        dest[strLen] = 0;
        return strLen;
    }

    // Original: sub_4051a7 at 0x4051a7
    // vtable 0x476514 slot +0x20 (debug dump). __thiscall (ecx = this, spilled to [ebp-0x404]), plain `ret`.
    // Returns the second sub_437280 call's eax (no eax write after it; add esp @0x405210).
    dumpDebug(): any {
        const msgBuffer = new Int8Array(0x400);               // stack char[0x400] at [ebp-0x400..ebp-0x1]
        // no change: already sign-extended
        const dataLen = this.packetData[0];
        // "Packet Data len: %ld"
        sprintf(msgBuffer, 0x476488, dataLen);
        appendErrorLog(msgBuffer, 0x123);
        sprintf(msgBuffer, 0x47647d, this.packetData.subarray(1));
        const result = appendErrorLog(msgBuffer, 0x125);
        return result;
    }

    // Original: sub_405176 at 0x405176
    // ctor. __thiscall (ecx = this), ret 8: s0 = CWorld* (pushed to sub_404ca0), s1 = comm object (+0x8).
    // Returns ecx after sub_404ca0, which leaves ecx = this (sub_404ca0 only uses edx/eax, 0x404ca3..0x404cb1).
    /** Constructor (CGameInput_Packet). */
    initGameInputPacket(world: any, gameComm: any): any {
        this.initGameInput(world);
        setClass(this, CGameInput_Packet);
        this.comm = gameComm;
        return this;
    }

    // Original: sub_414fd0 at 0x414fd0
    // cdecl (caller cleanup, 2 slots): s0 = input stream (CGameInput*: CWorld+0x4d2 at the only call site 0x43b376),
    // s1 = ref to a CCommand* out-param ([ebp-0xc] of sub_43b354). Reads a command type byte from the stream, creates
    // the command with sub_42fe20, loads it from the stream, and deletes it again if its slot +0x5c returns 0.
    // Returns s0 (eax = ebx @0x41503c).
    /** Reads a command from the packet stream, creating and loading it; deletes it if rejected. */
    readCommand(commandOut: any): any {
        // [ebp-0x4]: frame slot created by `push eax` @0x414fd3 (initial value = caller's stale eax).
        // Its initial value (the stale eax) is never observed: s0 is always a CGameInput_Packet (CWorld +0x4d2 is
        // written only at 0x43a302 / 0x43a562 with the result of its ctor sub_405176; no class derives from 0x476514),
        // whose slot +0x18 sub_405012 always stores the low byte (0x405040: mov byte [ecx], al), and sub_42fe20 reads
        // only that byte (0x42fe29: mov bl, byte [ebp+0x8], its only access to the slot). 0 here.
        const typeIdRef = localRef(0);
        commandOut.set(0);
        let res: any = this.beginRead();
        if ((res & 0xffff) !== 0) {
            this.readInt8(typeIdRef);
            // cdecl; its slot is popped by add esp,0x4 @0x41501e
            res = createObjectByTypeId(typeIdRef.get());
            commandOut.set(res);
            res = this.getWorld();
            let command: any = commandOut.get();
            command.setWorld(res);
            command = commandOut.get();
            command.readFromStream(this);
            this.endRead();
            // pops the sub_42fe20 argument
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

