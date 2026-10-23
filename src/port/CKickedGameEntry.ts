// CKickedGameEntry — vtable 0x491440, size 0x24, base CRefItem.
// Record appended by sub_464213 (operator new(0x24) at 0x464221 + ctor sub_464160).
// Fields: sessionId (+0x8) = int32, hostName (+0xc) = char[0x10] (Int8Array),
// port (+0x1c) = int16, timestamp (+0x20) = GetTickCount at construction. +0x1e..+0x1f are not accessed.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memset, strcpy } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
// </imports>

// vtable 0x491440
export class CKickedGameEntry extends CRefItem {
    // Original: sub_464370 at 0x464370
    // Deleting dtor (vtable 0x491440 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any) {
            setClass(this, CKickedGameEntry);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_464160 at 0x464160
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 → +0x8, s1 = source string (char*) copied into
    // +0xc, s2 = dword whose low word → word +0x1c. Returns this.
    /** Constructor (CKickedGameEntry). */
    initKickedGameEntry(id: any, host: any, portNum: any): any {
        this.initRefItem(0);               // CRefItem tag 0
        setClass(this, CKickedGameEntry);
        this.sessionId = id | 0;
        const hostBuf = this.hostName;
        memset(hostBuf, 0, 0x10);
        // UNVERIFIED: original can overflow hostName (+0xc) (char[0x10]) here (X8: unbounded strcpy of s1).
        strcpy(hostBuf, host);
        this.port = (portNum << 16) >> 16;
        this.timestamp = readTickCount() | 0;
        // cleans the 5 slots of both CRT calls
        return this;
    }
}

