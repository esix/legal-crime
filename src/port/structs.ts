// The Win32 and WinSock structs the game fills in: classes for the W32_RECT, W32_POINT, W32_MSG, W32_WNDCLASSA and
// SOCKADDR_IN layouts (runtime/layouts.ts). new Rect() is the zero-filled struct, as zeroInit({}, 'W32_RECT') was;
// the layout name stays in __cls, so the CRT byte copies (memmove, memset) still see the struct's fields.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
// </imports>
import type { GdiBrush, GdiFont, GdiPen } from "../host/dc.ts";
import type { CursorHandle, HostModule, Hwnd, IconHandle, LParam, WParam } from "../host/state.ts";
import type { CText } from "../runtime/mem.ts";

/** RECT. */
export class Rect {
    declare left: number;
    declare top: number;
    declare right: number;
    declare bottom: number;
    constructor() { initLayout(this, new.target); }
}

/** POINT. */
export class Point {
    declare x: number;
    declare y: number;
    constructor() { initLayout(this, new.target); }
}

/** MSG. */
export class WinMsg {
    declare hwnd: Hwnd;
    declare message: number;
    declare wParam: WParam;
    declare lParam: LParam;
    declare time: number;
    declare pt: Point;
    constructor() { initLayout(this, new.target); }
}

/** WNDCLASSA. */
export class WndClass {
    declare style: number;
    declare lpfnWndProc: any;   // mainWindowProc, whose parameters are typed narrower than WndProc's
    declare cbClsExtra: number;
    declare cbWndExtra: number;
    declare hInstance: HostModule | 0;
    declare hIcon: IconHandle | 0;
    declare hCursor: CursorHandle | 0;
    declare hbrBackground: GdiBrush | GdiPen | GdiFont | 0;
    declare lpszMenuName: CText | 0;
    declare lpszClassName: CText | 0;
    constructor() { initLayout(this, new.target); }
}

/** SOCKADDR_IN: sinPort and sinAddr in network byte order. */
export class SockAddrIn {
    declare sinFamily: number;
    declare sinPort: number;
    declare sinAddr: number;
    declare sinZero: Uint8Array;
    constructor() { initLayout(this, new.target); }
}

/** Each struct class by its layout name (classes.ts registers them under these names). */
export const STRUCT_CLASSES = { W32_RECT: Rect, W32_POINT: Point, W32_MSG: WinMsg, W32_WNDCLASSA: WndClass, SOCKADDR_IN: SockAddrIn };
