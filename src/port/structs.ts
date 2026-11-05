// The Win32 and WinSock structs the game fills in: classes for the W32_RECT, W32_POINT, W32_MSG, W32_WNDCLASSA and
// SOCKADDR_IN layouts (runtime/layouts.ts). new Rect() is the zero-filled struct; its layout name is in __cls, so the
// CRT byte copies (memmove, memset) still see the struct's fields.
// <imports>
import { LayoutObject } from "../runtime/layouts.ts";
// </imports>
import type { GdiBrush, GdiFont, GdiPen } from "../host/dc.ts";
import type { CursorHandle, HostModule, Hwnd, IconHandle, LParam, WParam } from "../host/state.ts";
import type { CText } from "../runtime/mem.ts";

/** RECT (Win32 SDK, size 0x10). */
export class Rect extends LayoutObject {
    left = 0;     // +0x00
    top = 0;      // +0x04
    right = 0;    // +0x08
    bottom = 0;   // +0x0c
}

/** POINT (Win32 SDK, size 0x8). */
export class Point extends LayoutObject {
    x = 0;   // +0x00
    y = 0;   // +0x04
}

/** MSG (Win32 SDK, size 0x1c). */
export class WinMsg extends LayoutObject {
    hwnd: Hwnd = 0;       // +0x00
    message = 0;          // +0x04
    wParam: WParam = 0;   // +0x08
    lParam: LParam = 0;   // +0x0c
    time = 0;             // +0x10
    pt = new Point();     // +0x14 POINT
}

/** WNDCLASSA (Win32 SDK, size 0x28). */
export class WndClass extends LayoutObject {
    style = 0;                                            // +0x00
    lpfnWndProc: any = 0;                                 // +0x04 mainWindowProc, whose parameters are typed narrower than WndProc's
    cbClsExtra = 0;                                       // +0x08
    cbWndExtra = 0;                                       // +0x0c
    hInstance: HostModule | 0 = 0;                        // +0x10
    hIcon: IconHandle | 0 = 0;                            // +0x14
    hCursor: CursorHandle | 0 = 0;                        // +0x18
    hbrBackground: GdiBrush | GdiPen | GdiFont | 0 = 0;   // +0x1c
    lpszMenuName: CText | 0 = 0;                          // +0x20
    lpszClassName: CText | 0 = 0;                         // +0x24
}

/** SOCKADDR_IN (size 0x10): sinPort and sinAddr in network byte order. */
export class SockAddrIn extends LayoutObject {
    sinFamily = 0;                 // +0x00 uint16
    sinPort = 0;                   // +0x02 uint16
    sinAddr = 0;                   // +0x04
    sinZero = new Uint8Array(8);   // +0x08 uint8[8]
}

/** Each struct class by its layout name (classes.ts registers them under these names). */
export const STRUCT_CLASSES = { W32_RECT: Rect, W32_POINT: Point, W32_MSG: WinMsg, W32_WNDCLASSA: WndClass, SOCKADDR_IN: SockAddrIn };
