// The Win32 and WinSock structs the game fills in: classes for the W32_RECT, W32_POINT, W32_MSG, W32_WNDCLASSA and
// SOCKADDR_IN layouts (runtime/layouts.js). new Rect() is the zero-filled struct, as zeroInit({}, 'W32_RECT') was;
// the layout name stays in __cls, so the CRT byte copies (memmove, memset) still see the struct's fields.
// <imports>
import { initLayout } from "../runtime/layouts.js";
// </imports>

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
    declare hwnd: any;
    declare message: number;
    declare wParam: any;
    declare lParam: any;
    declare time: number;
    declare pt: Point;
    constructor() { initLayout(this, new.target); }
}

/** WNDCLASSA. */
export class WndClass {
    declare style: number;
    declare lpfnWndProc: any;
    declare cbClsExtra: number;
    declare cbWndExtra: number;
    declare hInstance: any;
    declare hIcon: any;
    declare hCursor: any;
    declare hbrBackground: any;
    declare lpszMenuName: any;
    declare lpszClassName: any;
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
