// CRefItem_48e4bc — vtable 0x48e4bc, size 0x138, base CRefItem.
// Word-wrapped text line item (CRefItem tag 1). Fields: text (+0x8) = char[0x100]
// (Int8Array), lineOffsets (+0x108) = line start offsets (dword[10], +0x108..+0x12f; _layouts.json int32[10]),
// lineCount (+0x130) = line count, messageId (+0x134) = int32 from the ctor's third argument.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { GetTextExtentPoint32A, SelectObject } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, strcpy, strlen } from "./crt.js";
// </imports>

// vtable 0x48e4bc
export class CRefItem_48e4bc extends CRefItem {
    // Original: sub_45f980 at 0x45f980
    // Deleting dtor (vtable 0x48e4bc slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_48e4bc);
            this.destructRefItem();
            if ((flags & 0x1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45f5a0 at 0x45f5a0
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = char* text, s1 = HDC, s2 = int32 → +0x134.
    // Copies the text to +0x8 and word-wraps it with the font sub_41ab73(app, 1) selected into s1: first line max width
    // 0x209, following lines 0x1f5, at most 10 lines. Each line is terminated in place; its start offset goes to
    // +0x108[i]. Returns this.
    /** Constructor (CRefItem_48e4bc). */
    initRefItem48e4bc(srcText: any, hdc: any, msgId: any): any {
        this.initRefItem(0x1);                               // CRefItem tag 1
        setClass(this, CRefItem_48e4bc);
        const textLen = strlen(srcText);                      // add esp, 4 @0x45f5e8
        let lineEnd: any = -1;
        let maxWidth: any = 0x209;
        this.messageId = msgId | 0;
        // [ebp-0x18..ebp-0x11]: SIZE written by GetTextExtentPoint32A (cx at [ebp-0x18])
        const extent = zeroInit({}, 'W32_SIZE');
        // +0x108 is int32[10] per the instructions: this loop zeroes the 10 dwords +0x108..+0x12c (0x45f5dc..0x45f5f4:
        // lea ebx,[esi+0x108]; lea edi,[esi+0x130]; ... ja), 0x45f666 / 0x45f66b / 0x45f6e0 index it by
        // the line count +0x130 (always < 10 here: 0x45f629, 0x45f6bb), and sub_436df0 indexes it too.
        // _layouts.json: +0x108 int32[10] (zeroInit creates the Int32Array).
        let off: any = 0x108;
        const endOff = 0x130;
        do {
            this.lineOffsets[(off - 0x108) >> 2] = 0;
            off = (off + 0x4) | 0;
        } while (endOff > off);                            // unsigned; both offsets small
        // add esp, 8 @0x45f626
        // UNVERIFIED (X8): original can overflow text (+0x8) (char[0x100]) here; no length check.
        strcpy(this.text, srcText);
        const font = G.data_477994.getFont(0x1);
        const oldFont = SelectObject(hdc, font);
        const eax = 0;
        this.lineCount = eax;
        if (!(eax >= 0xa) && (textLen | 0) > -1) {
            for (;;) {
                const lineStart = (lineEnd + 1) | 0;
                this.lineOffsets[this.lineCount] = lineStart;
                let lineLen: any = strlen(this.text.subarray(this.lineOffsets[this.lineCount]));
                const initWidth = 0x258;
                extent.field_0x0 = initWidth;
                let firstPass: any = 0x1;
                if (!(initWidth <= maxWidth) && (lineLen | 0) > 0x1) {
                    for (;;) {
                        if (firstPass === 0) {
                            for (;;) {
                                lineLen = (lineLen - 1) | 0;
                                if (lineLen <= 0xf) break;
                                if (this.text[(this.lineOffsets[this.lineCount] + lineLen) | 0] === 0x20) break;
                            }
                        }
                        GetTextExtentPoint32A(hdc, this.text.subarray(this.lineOffsets[this.lineCount]), lineLen, extent);
                        firstPass = 0;
                        if (extent.field_0x0 <= maxWidth) break;
                        if (!((lineLen | 0) > 0x1)) break;
                    }
                }
                const breakPos = (this.lineOffsets[this.lineCount] + lineLen) | 0;
                lineEnd = breakPos;
                // UNVERIFIED: with a text longer than 0xff bytes (see strcpy above) this writes past text (+0x8); ported literally.
                this.text[breakPos] = 0;
                this.lineCount = (this.lineCount + 1) | 0;
                const lines = this.lineCount;
                maxWidth = 0x1f5;
                if (lines >= 0xa) break;
                if (!(breakPos < (textLen | 0))) break;
            }
        }
        SelectObject(hdc, oldFont);
        return this;
    }
}
