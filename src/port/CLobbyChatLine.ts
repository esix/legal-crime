// CLobbyChatLine — vtable 0x48e4bc, size 0x138, base CRefItem.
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
export class CLobbyChatLine extends CRefItem {
    // Original: sub_45f980 at 0x45f980
    // Deleting dtor (vtable 0x48e4bc slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any) {
            setClass(this, CLobbyChatLine);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45f5a0 at 0x45f5a0
    // Ctor. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = char* text, s1 = HDC, s2 = int32 → +0x134.
    // Copies the text to +0x8 and word-wraps it with the font sub_41ab73(app, 1) selected into s1: first line max width
    // 0x209, following lines 0x1f5, at most 10 lines. Each line is terminated in place; its start offset goes to
    // +0x108[i]. Returns this.
    /** Constructor (CLobbyChatLine). */
    initLobbyChatLine(srcText: any, hdc: any, msgId: any): any {
        this.initRefItem(1);                               // CRefItem tag 1
        setClass(this, CLobbyChatLine);
        const textLen = strlen(srcText);                      // add esp, 4 @0x45f5e8
        let lineEnd = -1;
        let maxWidth = 0x209;
        this.messageId = msgId | 0;
        // [ebp-0x18..ebp-0x11]: SIZE written by GetTextExtentPoint32A (cx at [ebp-0x18])
        const extent = zeroInit({}, 'W32_SIZE');
        // +0x108 is int32[10] per the instructions: this loop zeroes the 10 dwords +0x108..+0x12c (0x45f5dc..0x45f5f4:
        // lea ebx,[esi+0x108]; lea edi,[esi+0x130]; ... ja), 0x45f666 / 0x45f66b / 0x45f6e0 index it by
        // the line count +0x130 (always < 10 here: 0x45f629, 0x45f6bb), and sub_436df0 indexes it too.
        // _layouts.json: +0x108 int32[10] (zeroInit creates the Int32Array).
        let off = 0x108;
        const endOff = 0x130;
        do {
            this.lineOffsets[(off - 0x108) >> 2] = 0;
            off = (off + 4) | 0;
        } while (endOff > off);                            // unsigned; both offsets small
        // add esp, 8 @0x45f626
        // UNVERIFIED (X8): original can overflow text (+0x8) (char[0x100]) here; no length check.
        strcpy(this.text, srcText);
        const font = G.data_477994.getFont(1);
        const oldFont = SelectObject(hdc, font);
        const eax = 0;
        this.lineCount = eax;
        if (!(eax >= 0xa) && (textLen | 0) > -1) {
            for (;;) {
                const lineStart = (lineEnd + 1) | 0;
                this.lineOffsets[this.lineCount] = lineStart;
                let lineLen = strlen(this.text.subarray(this.lineOffsets[this.lineCount]));
                const initWidth = 0x258;
                extent.field_0x0 = initWidth;
                let firstPass = 1;
                if (!(initWidth <= maxWidth) && (lineLen | 0) > 1) {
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
                        if (!((lineLen | 0) > 1)) break;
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

    // Original: sub_436dd0 at 0x436dd0
    // Returns the dword at +0x130 (CLobbyChatLine line count; same objects as sub_436df0 at 0x435dec/0x45e691).
    /** Returns the number of word-wrapped lines in a chat text item. */
    getLineCount() {
        return this.lineCount;
    }

    // Original: sub_436df0 at 0x436df0
    // __thiscall, ret 4: ecx = CLobbyChatLine (wrapped text item), s0 = line index. Returns a char* to the start
    // of line s0 inside the text field_0x8 (offset table dword[] at +0x108, line count at +0x130), or the text start
    // when s0 >= count.
    /** Returns a pointer to the start of the given wrapped line of a chat text item. */
    getLineText(lineIndex: any) {
        const lineCount = this.lineCount;
        if ((lineCount | 0) > (lineIndex | 0)) {
            // +0x108 is int32[10]: indexed here as [edx+4*eax+0x108] (0x436e06) and in the ctor sub_45f5a0, whose loop
            // 0x45f5dc..0x45f5f4 zeroes the 10 dwords +0x108..+0x12c and which indexes it by the line count +0x130 (< 10,
            // 0x45f629 / 0x45f6bb) at 0x45f666 / 0x45f66b. sub_45f5a0 creates it as Int32Array(10) (CLobbyChatLine.js);
            // the scalar i32 in _layouts.json is a gap in the layout file only.
            const off = this.lineOffsets[lineIndex];
            return this.text.subarray(off);             // this + 8 + off: interior pointer into char[0x100]
        }
        return this.text;
    }

    // Original: sub_45f9b0 at 0x45f9b0
    // __fastcall getter: CLobbyChatLine +0x134 (stored from the ctor's s2, sub_45f5a0 0x45f5d6).
    /** Returns the message id (+0x134) of a chat text item. */
    getMessageId() {
        return this.messageId;
    }
}
