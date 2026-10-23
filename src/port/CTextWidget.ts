// CTextWidget — text edit box. vtable 0x476650 (slot +0x0 sub_406133 draw, +0x4 sub_406470 key input),
// base CTextWidgetBase (vtable 0x476648, packed: +0x7 i32, +0xb ptr next, +0xf ptr prev, +0x13 u8 focus),
// size 0x48 (UIObjectsSmall.md §12/§13; _layouts.json "CTextWidget", "CTextWidgetBase").
// +0x14 is a heap char buffer (operator new(cap+1)); raw byte buffers are typed arrays, here Int8Array
// (char, §11 "Strings"). A pointer into it (buf + n) is `buf.subarray(n)`.
// Stack SIZE locals (cx at +0x0, cy at +0x4) are zeroInit({}, 'W32_SIZE') and RECT locals 'W32_RECT'.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u8 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { localRef } from "../runtime/mem.js";
import { CreateSolidBrush, DeleteObject, FillRect, GetTextExtentPoint32A, SelectObject, SetBkMode, SetTextAlign, SetTextColor, TextOutA } from "../runtime/win32.js";
import { CTextWidgetBase, setClass } from "./classes.ts";
import { crtOperatorDelete, memset, strcpy, strlen } from "./crt.js";
import { readTickCount } from "./gameTime.js";
// </imports>

// vtable 0x476650
export class CTextWidget extends CTextWidgetBase {
    // Original: sub_406133 at 0x406133
    // vtable 0x476650 slot +0x0 (draw). __thiscall (ecx = this), plain `ret`, no stack params.
    // Draws the text (shadow + coloured), the caret rectangle (FillRect, blinking), with GDI on the surface DC.
    draw() {
        if (this.textBuffer === 0) {
            if (this.isFocused === 0) {
                return;                                     // eax not set: original returns caller's stale eax
            }
        }
        if (G.data_477994 === 0) {
            return;                                         // eax not set: original returns caller's stale eax
        }
        const hdcRef = localRef(0);                         // [ebp-0x44] HDC out-param; 0x40615b: lea eax,[ebp-0x44]; push eax
        // plain ret: the pushed &hdc stays on the stack
        const backBuffer = G.data_477994.getBackBuffer();
        // (stack-sharing, §7a: the &hdc pushed at 0x40615e is the second argument of this call)
        let result = backBuffer.getDC(hdcRef);
        if (result === 0) {
            const oldColor = SetTextColor(hdcRef.get(), 0x2101010);
            const oldAlign = SetTextAlign(hdcRef.get(), 0);
            const oldBkMode = SetBkMode(hdcRef.get(), 1);
            result = G.data_477994.getFont(this.fontIndex);
            const oldFont = SelectObject(hdcRef.get(), result);
            // [ebp-0x30] / [ebp-0x2c]: SIZE (cx, cy)
            const size = zeroInit({}, 'W32_SIZE');          // stack-local SDK struct
            // [ebp-0x28]..[ebp-0x1c]: RECT (left +0x0, top +0x4, right +0x8, bottom +0xc); every field is written before FillRect
            const rect = zeroInit({}, 'W32_RECT');          // stack-local SDK struct
            // GetTextExtentPoint32A(hdc, "A" @0x476644, 1, &size)
            GetTextExtentPoint32A(hdcRef.get(), 0x476644, 1, size);
            let offsetY = (this.height - size.field_0x4) | 0;
            offsetY = (offsetY - (offsetY >> 31)) >> 1;
            const ecx0 = 0;
            if (offsetY < ecx0) {
                offsetY = ecx0;
            }
            if (strlen(this.textBuffer) !== 0) {
                if (this.isFocused === 1) {
                    if (this.caretPos === 0) {
                        // GetTextExtentPoint32A(hdc, "A" @0x476644, 1, &size)
                        GetTextExtentPoint32A(hdcRef.get(), 0x476644, 1, size);
                        size.field_0x0 = 0;
                    } else {
                        // GetTextExtentPoint32A(hdc, buf + ecx, [esi+0x30] - ecx, &size)
                        const ecx = this.scrollOffset;
                        GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(ecx), (this.caretPos - ecx) | 0, size);
                    }
                    const brush = CreateSolidBrush(0x2808080);
                    rect.field_0x0 = (this.x + size.field_0x0) | 0;   // left = x + cx
                    let ecx = (this.y + offsetY) | 0;
                    rect.field_0x4 = ecx;                                     // top = y + var_18
                    ecx = (ecx + size.field_0x4) | 0;                         // add ecx, cy
                    rect.field_0xc = ecx;                                     // bottom
                    // strlen(buf)
                    if (strlen(this.textBuffer) === this.caretPos) {
                        rect.field_0x8 = (rect.field_0x0 + 0xa) | 0;          // right = left + 0xa
                    } else {
                        // GetTextExtentPoint32A(hdc, buf + [esi+0x30], 1, &size)
                        GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(this.caretPos), 1, size);
                        rect.field_0x8 = (rect.field_0x0 + size.field_0x0) | 0; // right = left + cx
                    }
                    if (this.isCaretVisible !== 0) {
                        FillRect(hdcRef.get(), rect, brush);
                    }
                    DeleteObject(brush);
                }
                // var_14 = buf + [esi+0x34]
                const visibleText = this.textBuffer.subarray(this.scrollOffset);
                let charCount = strlen(visibleText);
                // GetTextExtentPoint32A(hdc, [[ebp-0x4]] + [[ebp-0x8]], edi, &size)
                GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(this.scrollOffset), charCount, size);
                if (this.width < size.field_0x0 && charCount > 1) {
                    do {
                        charCount = (charCount - 1) | 0;
                        // GetTextExtentPoint32A(hdc, [ebx] + [[ebp-0x10]], edi, &size)
                        GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(this.scrollOffset), charCount, size);
                        if (this.width >= size.field_0x0) {
                            break;
                        }
                    } while (charCount > 1);                      // else 0x40646a: jmp 0x40630c
                }
                // TextOutA(hdc, x + 2, y + var_18 + 2, var_14, edi); shadow
                TextOutA(hdcRef.get(), (this.x + 2) | 0, (((this.y + offsetY) | 0) + 2) | 0, visibleText, charCount);
                if (this.isAltColor !== 0) {
                    SetTextColor(hdcRef.get(), 0x20000ff);
                } else {
                    SetTextColor(hdcRef.get(), 0x200ffff);
                }
                // TextOutA(hdc, x, y + var_18, var_14, edi)
                TextOutA(hdcRef.get(), this.x, (this.y + offsetY) | 0, visibleText, charCount);
            } else {
                if (this.isFocused === 1) {
                    // GetTextExtentPoint32A(hdc, "A" @0x476644, 1, &size)
                    GetTextExtentPoint32A(hdcRef.get(), 0x476644, 1, size);
                    const brush = CreateSolidBrush(0x2808080);
                    rect.field_0x0 = this.x;        // left = x
                    let ecx = (this.y + offsetY) | 0;
                    rect.field_0x4 = ecx;                   // top
                    ecx = (ecx + size.field_0x4) | 0;       // add ecx, cy
                    rect.field_0xc = ecx;                   // bottom
                    rect.field_0x8 = (rect.field_0x0 + 0xa) | 0;   // right = left + 0xa
                    if (this.isCaretVisible !== 0) {
                        FillRect(hdcRef.get(), rect, brush);
                    }
                    DeleteObject(brush);
                }
            }
            SetTextColor(hdcRef.get(), oldColor);
            SetTextAlign(hdcRef.get(), oldAlign);
            SetBkMode(hdcRef.get(), oldBkMode);
            SelectObject(hdcRef.get(), oldFont);
            backBuffer.releaseDC(hdcRef.get());
        }
        result = readTickCount();
        if ((result | 0) <= ((this.lastBlinkTick + 0x1f4) | 0)) {
            return result;
        }
        this.lastBlinkTick = readTickCount() >>> 0;
        result = (1 - this.isCaretVisible) | 0;
        this.isCaretVisible = result;
        return result;
    }

    // Original: sub_406470 at 0x406470
    // vtable 0x476650 slot +0x4 (key input). __thiscall (ecx = this), ret 8:
    //   s0 = key (word read @0x4064e1 movzx / byte read @0x406705), s1 = flags dword (test 0x1000000 @0x4064d4).
    // Returns 1 after an extended (arrow) key, else 0.
    handleKey(keyCode: number, keyFlags: number) {
        if (G.data_477994 === 0) {
            return 0;
        }
        const hdcRef = localRef(0);                         // [ebp-0x14] HDC out-param; 0x406484: lea eax,[ebp-0x14]; push eax
        // plain ret: the pushed &hdc stays on the stack
        const backBuffer = G.data_477994.getBackBuffer();
        // (stack-sharing, §7a: the &hdc pushed at 0x406487 is the second argument of this call)
        if (backBuffer.getDC(hdcRef) !== 0) {
            return 0;
        }
        const prevAlign = SetTextAlign(hdcRef.get(), 0);
        const eax0 = G.data_477994.getFont(this.fontIndex);
        const prevFont = SelectObject(hdcRef.get(), eax0);
        // [ebp-0x8] / [ebp-0x4]: SIZE (cx, cy)
        const size = zeroInit({}, 'W32_SIZE');              // stack-local SDK struct
        let pos;
        if ((keyFlags & 0x1000000) !== 0) {
            const key = keyCode & 0xffff;
            if (key === 0x25) {
                if (this.caretPos > 0) {
                    this.caretPos = (this.caretPos - 1) | 0;
                    if (this.caretPos <= this.scrollOffset) {
                        this.scrollOffset = (this.scrollOffset + -5) | 0;
                        if (this.scrollOffset < 0) {
                            this.scrollOffset = 0;
                        }
                    }
                }
            } else if (key === 0x27) {
                // strlen(buf)
                if (strlen(this.textBuffer) > this.caretPos) {
                    this.caretPos = (this.caretPos + 1) | 0;
                } else {
                    this.caretPos = strlen(this.textBuffer);   // strlen(buf)
                }
            }
            // GetTextExtentPoint32A(hdc, buf + [esi+0x34], [esi+0x30] - [esi+0x34], &size)
            GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(this.scrollOffset), (this.caretPos - this.scrollOffset) | 0, size);
            pos = size.field_0x0;
            for (;;) {
                // strlen(buf)
                if (strlen(this.textBuffer) !== this.caretPos) {
                    // GetTextExtentPoint32A(hdc, buf + [esi+0x30], 1, &size)
                    GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(this.caretPos), 1, size);
                    pos = (pos + size.field_0x0) | 0;
                } else {
                    pos = (pos + 0xa) | 0;
                }
                if (!(this.width < pos && this.scrollOffset < this.caretPos)) {
                    break;
                }
                this.scrollOffset = (this.scrollOffset + 1) | 0;
                const ecx = this.scrollOffset;
                // GetTextExtentPoint32A(hdc, buf + ecx, [esi+0x30] - ecx, &size)
                GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(ecx), (this.caretPos - ecx) | 0, size);
                pos = size.field_0x0;
                // strlen(buf); else fall to 0x406696
            }
            SetTextAlign(hdcRef.get(), prevAlign);
            SelectObject(hdcRef.get(), prevFont);
            backBuffer.releaseDC(hdcRef.get());
            return 1;
        }
        let textLen = strlen(this.textBuffer);
        const ecxk = keyCode & 0xffff;
        // CRT ctype table, read-only
        // UNVERIFIED: for key words >= 0x100 the original reads past the 0x49f45d ctype table here (ported literally).
        // From key 0x103 on it reads live mutable data (G.data_49f560 ...), which ro_u8 sees only as its image bytes.
        if ((ro_u8(0x49f45d + ecxk) & 0x57) !== 0 || (keyCode & 0xffff) >= 0x20) {
            let ecx = 1;
            if (this.isScrollWhenFull === ecx && this.caretPos > 0 && this.capacity === textLen) {
                pos = ecx;
                if (textLen > ecx) {
                    do {
                        this.textBuffer[(pos - 1) | 0] = this.textBuffer[pos];
                        pos = (pos + 1) | 0;
                    } while (pos < textLen);
                }
                this.textBuffer[pos] = 0;
                textLen = (textLen - 1) | 0;
                this.caretPos = (this.caretPos - 1) | 0;
            }
            if (this.capacity > textLen) {
                // In bounds: edi < [esi+0x18] here, and [esi+0x18] = cap is written only at 0x4060bd (0, buffer NULL) and
                // 0x4068f1 together with the cap+1-byte buffer (0x4068f4..0x4068fe), so edi + 1 <= cap (sub_406470 is only
                // CTextWidget slot 0x476650+0x4; CScrollBar's +0x18 = 0xa store at 0x4069b5 is another class).
                this.textBuffer[(textLen + 1) | 0] = 0;
                pos = textLen;
                if (this.caretPos < textLen) {
                    // edi is not read again in this path
                    do {
                        this.textBuffer[pos] = this.textBuffer[(pos - 1) | 0];
                        pos = (pos - 1) | 0;
                    } while (this.caretPos < pos);
                }
                this.textBuffer[this.caretPos] = (keyCode << 24) >> 24;
                this.caretPos = (this.caretPos + 1) | 0;
            }
            // GetTextExtentPoint32A(hdc, buf + [esi+0x34], [esi+0x30] - [esi+0x34], &size)
            GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(this.scrollOffset), (this.caretPos - this.scrollOffset) | 0, size);
            pos = size.field_0x0;
            for (;;) {
                // strlen(buf)
                if (strlen(this.textBuffer) !== this.caretPos) {
                    // GetTextExtentPoint32A(hdc, buf + [esi+0x30], 1, &size)
                    GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(this.caretPos), 1, size);
                    pos = (pos + size.field_0x0) | 0;
                } else {
                    pos = (pos + 0xa) | 0;
                }
                if (!(this.width < pos && this.scrollOffset < this.caretPos)) {
                    break;
                }
                this.scrollOffset = (this.scrollOffset + 1) | 0;
                const ecx2 = this.scrollOffset;
                // GetTextExtentPoint32A(hdc, buf + ecx, [esi+0x30] - ecx, &size)
                GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(ecx2), (this.caretPos - ecx2) | 0, size);
                pos = size.field_0x0;
                // strlen(buf); else fall to 0x4067a5
            }
            // -> 0x40662f
        } else if ((keyCode & 0xffff) === 8) {
            const ecx = this.caretPos;
            if (ecx > 0) {
                pos = ecx;
                if (pos < textLen) {
                    do {
                        this.textBuffer[(pos - 1) | 0] = this.textBuffer[pos];
                        pos = (pos + 1) | 0;
                    } while (pos < textLen);
                }
                // UNVERIFIED: with an empty buffer (edi = 0) the original writes buf[-1] here — ported literally.
                this.textBuffer[(textLen - 1) | 0] = 0;
                this.caretPos = (this.caretPos - 1) | 0;
                if (this.caretPos <= this.scrollOffset) {
                    this.scrollOffset = (this.scrollOffset + -5) | 0;
                    if (this.scrollOffset < 0) {
                        this.scrollOffset = 0;
                    }
                }
            }
            // GetTextExtentPoint32A(hdc, buf + [esi+0x34], [esi+0x30] - [esi+0x34], &size)
            GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(this.scrollOffset), (this.caretPos - this.scrollOffset) | 0, size);
            pos = size.field_0x0;
            for (;;) {
                // strlen(buf)
                if (strlen(this.textBuffer) !== this.caretPos) {
                    // GetTextExtentPoint32A(hdc, buf + [esi+0x30], 1, &size)
                    GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(this.caretPos), 1, size);
                    pos = (pos + size.field_0x0) | 0;
                } else {
                    pos = (pos + 0xa) | 0;
                }
                if (!(this.width < pos && this.scrollOffset < this.caretPos)) {
                    break;
                }
                this.scrollOffset = (this.scrollOffset + 1) | 0;
                const ecx3 = this.scrollOffset;
                // GetTextExtentPoint32A(hdc, buf + ecx, [esi+0x30] - ecx, &size)
                GetTextExtentPoint32A(hdcRef.get(), this.textBuffer.subarray(ecx3), (this.caretPos - ecx3) | 0, size);
                pos = size.field_0x0;
                // strlen(buf); else fall to 0x40687b
            }
            // -> 0x40662f
        } else if ((keyCode & 0xffff) === 9) {
            G.data_477994.setFocusedWidget(this.nextWidget);
            this.setFocused(0);
            this.nextWidget.setFocused(1);
        } else if ((keyCode & 0xffff) === 0xb) {
            G.data_477994.setFocusedWidget(this.prevWidget);
            this.setFocused(0);
            this.prevWidget.setFocused(1);
        }
        SetTextAlign(hdcRef.get(), prevAlign);
        SelectObject(hdcRef.get(), prevFont);
        backBuffer.releaseDC(hdcRef.get());
        return 0;
    }

    // Original: sub_406114 at 0x406114
    // Non-virtual dtor. __thiscall (ecx = this), plain `ret`, no stack params. Frees the +0x14 buffer.
    /** Non-virtual dtor: restores the vtable and frees the text buffer. */
    destructTextBox(): any {
        setClass(this, CTextWidget);
        const buffer = this.textBuffer;
        if (buffer !== 0) {
            // UNVERIFIED: the original's eax here is sub_46af0c's p - 4 (0x46af1c..0x46af1f: mov eax,[ebp+8]; sub eax,4) on the
            // uncontended path (else whatever sub_46e598 at 0x46af3d leaves), an interior heap pointer that cannot be
            // represented (the shim returns nothing); ghidra types this dtor void.
            return crtOperatorDelete(buffer);
        }
        return buffer;
    }

    // Original: sub_4068a6 at 0x4068a6
    // Init geometry/buffer. __thiscall (ecx = this), ret 0x18:
    //   s0 = capacity ([ebp+8]), s1 = x ([ebp+0xc]), s2 = y ([ebp+0x10]), s3 = width ([ebp+0x14]),
    //   s4 = font index ([ebp+0x18]; > 0x63 selects alternate colour and subtracts 0x64), s5 = height ([ebp+0x1c]).
    // Returns 1 if operator new failed, else 0.
    /** Sets position/size/font and allocates a zeroed text buffer; returns 1 on alloc failure. */
    initLayout(capacity: number, x: number, y: number, width: number, fontIndex: number, height: number): any {
        const font = fontIndex | 0;
        this.x = x | 0;
        this.y = y | 0;
        this.width = width | 0;
        this.height = height | 0;
        if (font > 0x63) {
            this.isAltColor = 1;
            this.fontIndex = (font - 0x64) | 0;
        } else {
            this.fontIndex = font;
        }
        let buf = this.textBuffer;
        if (buf !== 0) {
            crtOperatorDelete(buf);
        }
        buf = capacity | 0;
        this.capacity = buf;
        buf = (buf + 1) | 0;
        // operator new(n) @0x4068f6: raw buffer — char buffer, Int8Array.
        // UNVERIFIED: a negative/huge size (operator new failing with NULL) is not reproduced; the NULL check is kept (X9).
        buf = new Int8Array(buf >>> 0);
        this.textBuffer = buf;
        if (buf === 0) {
            return 1;
        }
        memset(this.textBuffer, 0, (this.capacity + 1) | 0);
        return 0;
    }

    // Original: sub_406928 at 0x406928
    // Hit test. __thiscall (ecx = this), ret 8: s0 = x, s1 = y. Signed compares. Returns 1 if inside, else 0.
    /** Returns 1 if (x, y) lies within the widget rect, else 0. */
    containsPoint(x: number, y: number) {
        let inside;
        if (this.x > (x | 0)
            || ((this.x + this.width) | 0) < (x | 0)
            || this.y > (y | 0)
            || ((this.y + this.height) | 0) < (y | 0)) {
            inside = 0;
        } else {
            inside = 1;
        }
        inside = (inside) < 1 ? 0 : 1;
        return inside;
    }

    // Original: sub_406960 at 0x406960
    // Set text. __thiscall (ecx = this), ret 4: s0 = source char* (strcpy source).
    // Returns eax: 0 when the buffer is NULL, the buffer pointer when s0 is NULL, else strlen of the new text.
    // s0 is a char*: an image VA at most call sites (e.g. 0x41795b push 0x4778f2, 0x424723 push 0x480d9c) or a
    // byte view of a stack buffer (CLicenceScreen 0x45c685: lea eax,[ebp-0x30]); the sub_469210 shim accepts both.
    /** Copies text into the buffer, updates length and resets cursor; returns new length. */
    setText(text: any) {
        const buf = this.textBuffer;
        if (buf === 0) {
            return buf;
        }
        if (text === 0) {
            return buf;
        }
        // UNVERIFIED: original can overflow the +0x14 buffer here (strcpy without capacity check, X8).
        strcpy(buf, text);
        const eax2 = strlen(this.textBuffer);
        this.caretPos = eax2 | 0;
        this.scrollOffset = 0;
        return eax2;
    }

    // Original: sub_4072e0 at 0x4072e0
    // Set focus byte (+0x13, CTextWidgetBase field). __thiscall (ecx = this), ret 4: s0 = value (byte read @0x4072e7).
    // Returns al = the byte (upper eax bits are the caller's stale eax; no caller uses the result).
    /** Sets the focus byte (+0x13). */
    setFocused(focused: number) {
        const flag = focused & 0xff;
        this.isFocused = flag;
        return flag;
    }

    // Original: sub_414e00 at 0x414e00
    // Get text buffer. __thiscall (ecx = this), plain `ret`. Returns [this+0x14].
    /** Returns the text buffer (+0x14). */
    getText() {
        return this.textBuffer;
    }

    // Original: sub_418fe0 at 0x418fe0
    // Set next widget in focus chain (+0xb, CTextWidgetBase field). __thiscall (ecx = this), ret 4: s0 = widget ptr.
    // Returns s0 (eax).
    /** Sets the next widget in the focus chain (+0xb). */
    setNextWidget(nextWidget: CTextWidget) {
        this.nextWidget = nextWidget;
        return nextWidget;
    }

    // Original: sub_419000 at 0x419000
    // Set previous widget in focus chain (+0xf, CTextWidgetBase field). __thiscall (ecx = this), ret 4: s0 = widget ptr.
    // Returns s0 (eax).
    /** Sets the previous widget in the focus chain (+0xf). */
    setPrevWidget(prevWidget: CTextWidget) {
        this.prevWidget = prevWidget;
        return prevWidget;
    }

    // Original: sub_41ef90 at 0x41ef90
    // __thiscall (ecx = the focused CTextWidgetBase* from CApp+0xd874, callers 0x41b1b3 / 0x41b247), plain ret.
    // Returns the unaligned dword at +0x7 (CTextWidgetBase widget kind tag).
    /** Returns the widget kind tag stored at +0x7. */
    getWidgetKind() {
        return this.widgetKind;
    }

    // Original: sub_4060a1 at 0x4060a1
    // ctor. __thiscall (ecx = this), plain `ret`, no stack params. Returns this (0x40610f: mov eax, ebx).
    /** Constructor (CTextWidget). */
    initTextWidget(): any {
        this.initTextWidgetBase(0);
        setClass(this, CTextWidget);
        this.textBuffer = 0;
        this.capacity = 0;
        this.x = 0;
        this.y = 0;
        this.width = 0x64;
        this.height = 0xa;
        const one = 1;
        this.fontIndex = one;
        this.caretPos = 0;
        this.scrollOffset = 0;
        this.isAltColor = 0;
        this.isScrollWhenFull = 0;
        this.isCaretVisible = one;
        this.lastBlinkTick = readTickCount() >>> 0;
        return this;
    }

    // Original: sub_418fc0 at 0x418fc0
    // Set input-mode flag (+0x3c). __thiscall (ecx = this), ret 4: s0 = value. Returns s0 (eax).
    /** Sets +0x3c: when 1, typing into a full buffer drops the first character. */
    setScrollWhenFull(enabled: any) {
        const flag = enabled | 0;
        this.isScrollWhenFull = flag;
        return flag;
    }

    // Original: sub_45d080 at 0x45d080
    // __thiscall (ecx = CTextWidget element), 1 stack slot (ret 4): s0 = delete flags. Called by sub_46b7c4 through the
    // pointer pushed at 0x45d067 (with s0 = 2). Runs the CTextWidget dtor sub_406114 and frees the object if bit 0 of
    // s0 is set. Returns this.
    /** Runs the CTextWidget dtor and frees the object when bit 0 of the flags is set. */
    destroyArrayElement(deleteFlags: any) {
      this.destructTextBox();
      if ((deleteFlags & 1) !== 0) {
        crtOperatorDelete(this);
      }
      return this;
    }
}

