// The Win32 and WinSock structs the game fills in: classes for the W32_RECT, W32_POINT, W32_MSG, W32_WNDCLASSA and
// SOCKADDR_IN layouts (runtime/layouts.ts). new Rect() is the zero-filled struct, as zeroInit({}, 'W32_RECT') was;
// the layout name stays in __cls, so the CRT byte copies (memmove, memset) still see the struct's fields.
// <imports>
import { LayoutObject } from "../runtime/layouts.ts";
// </imports>
import type { GdiBrush, GdiFont, GdiPen } from "../host/dc.ts";
import type { CursorHandle, HostModule, Hwnd, IconHandle, LParam, WParam } from "../host/state.ts";
import type { CText } from "../runtime/mem.ts";

/** RECT. */
export class Rect extends LayoutObject {
    left = 0;
    top = 0;
    right = 0;
    bottom = 0;
}

/** POINT. */
export class Point extends LayoutObject {
    x = 0;
    y = 0;
}

/** MSG. */
export class WinMsg extends LayoutObject {
    hwnd: Hwnd = 0;
    message = 0;
    wParam: WParam = 0;
    lParam: LParam = 0;
    time = 0;
    pt = new Point();
}

/** WNDCLASSA. */
export class WndClass extends LayoutObject {
    style = 0;
    lpfnWndProc: any = 0;   // mainWindowProc, whose parameters are typed narrower than WndProc's
    cbClsExtra = 0;
    cbWndExtra = 0;
    hInstance: HostModule | 0 = 0;
    hIcon: IconHandle | 0 = 0;
    hCursor: CursorHandle | 0 = 0;
    hbrBackground: GdiBrush | GdiPen | GdiFont | 0 = 0;
    lpszMenuName: CText | 0 = 0;
    lpszClassName: CText | 0 = 0;
}

/** SOCKADDR_IN: sinPort and sinAddr in network byte order. */
export class SockAddrIn extends LayoutObject {
    sinFamily = 0;
    sinPort = 0;
    sinAddr = 0;
    sinZero = new Uint8Array(8);
}

/** Each struct class by its layout name (classes.ts registers them under these names). */
export const STRUCT_CLASSES = { W32_RECT: Rect, W32_POINT: Point, W32_MSG: WinMsg, W32_WNDCLASSA: WndClass, SOCKADDR_IN: SockAddrIn };
