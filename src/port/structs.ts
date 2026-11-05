// The Win32 and WinSock structs the game fills in. new Rect() is the zero-filled struct.
import type { GdiBrush, GdiFont, GdiPen } from "../host/dc.ts";
import type { CursorHandle, HostModule, Hwnd, IconHandle, LParam, WParam } from "../host/state.ts";
import type { CText } from "../runtime/mem.ts";

/** RECT (Win32 SDK, size 0x10). */
export class Rect {
    left = 0;     // +0x00
    top = 0;      // +0x04
    right = 0;    // +0x08
    bottom = 0;   // +0x0c
}

/** POINT (Win32 SDK, size 0x8). */
export class Point {
    x = 0;   // +0x00
    y = 0;   // +0x04
}

/** MSG (Win32 SDK, size 0x1c). */
export class WinMsg {
    hwnd: Hwnd = 0;       // +0x00
    message = 0;          // +0x04
    wParam: WParam = 0;   // +0x08
    lParam: LParam = 0;   // +0x0c
    time = 0;             // +0x10
    pt = new Point();     // +0x14 POINT
}

/** WNDCLASSA (Win32 SDK, size 0x28). */
export class WndClass {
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
export class SockAddrIn {
    sinFamily = 0;                 // +0x00 uint16
    sinPort = 0;                   // +0x02 uint16
    sinAddr = 0;                   // +0x04
    sinZero = new Uint8Array(8);   // +0x08 uint8[8]
}
