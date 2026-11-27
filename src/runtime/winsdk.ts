// Windows SDK constants (winuser.h, wingdi.h, mmsystem.h, vfw.h) that the host layer and the game code share, and
// the game's display mode. Only values that the port uses are listed, plus VK_NEXT, VK_END, VK_HOME, VK_UP and
// VK_DOWN, which the key tables that count from VK_PRIOR name in their comments; each keeps its SDK name.

// ---- the display mode ----
/** The game's display mode is 800x600; the main window is a popup covering the whole screen. */
export const SCREEN_W = 800;
export const SCREEN_H = 600;

// ---- window messages (winuser.h); "handler" names the original's handler in CApp's window procedure ----
export const WM_CREATE = 0x1;
export const WM_DESTROY = 0x2;         // handler 0x41bac1
export const WM_PAINT = 0xf;           // (UpdateWindow)
export const WM_CLOSE = 0x10;
export const WM_QUIT = 0x12;
export const WM_ACTIVATEAPP = 0x1c;    // handler 0x41ae6e
export const WM_SETCURSOR = 0x20;      // handler 0x41ae88
export const WM_KEYDOWN = 0x100;       // handler 0x41b209
export const WM_KEYUP = 0x101;         // (key-state table only)
export const WM_CHAR = 0x102;          // handler 0x41b196 (TranslateMessage)
export const WM_DEADCHAR = 0x103;      // handler 0x41b196, as WM_CHAR
export const WM_SYSKEYDOWN = 0x104;    // (F10, Alt+key; DefWindowProc only)
export const WM_SYSKEYUP = 0x105;      // (key-state table only)
export const WM_TIMER = 0x113;         // handler 0x41aeae
export const WM_MOUSEMOVE = 0x200;     // handler 0x41b9c5
export const WM_LBUTTONDOWN = 0x201;   // handler 0x41b709
export const WM_LBUTTONUP = 0x202;     // handler 0x41b905
export const WM_RBUTTONDOWN = 0x204;   // handler 0x41b995
export const HTCLIENT = 1;             // WM_SETCURSOR lParam low word
export const MK_SHIFT = 4;             // a mouse message's wParam key-state flags: Shift is down

// ---- virtual-key codes (winuser.h) ----
export const VK_BACK = 0x08;
export const VK_TAB = 0x09;
export const VK_RETURN = 0x0d;
export const VK_SHIFT = 0x10;
export const VK_CONTROL = 0x11;
export const VK_MENU = 0x12;           // Alt
export const VK_ESCAPE = 0x1b;
export const VK_PRIOR = 0x21;          // Page Up
export const VK_NEXT = 0x22;           // Page Down
export const VK_END = 0x23;
export const VK_HOME = 0x24;
export const VK_LEFT = 0x25;
export const VK_UP = 0x26;
export const VK_RIGHT = 0x27;
export const VK_DOWN = 0x28;
export const VK_F1 = 0x70;             // F1..F12 are 0x70..0x7b
export const VK_F8 = 0x77;
export const VK_F9 = 0x78;
export const VK_F10 = 0x79;
export const VK_F11 = 0x7a;
export const VK_F12 = 0x7b;
export const VK_SCROLL = 0x91;         // Scroll Lock
/** Bit 24 of a key message's lParam (KF_EXTENDED << 16): an extended key (grey navigation keys, right Ctrl / Alt). */
export const KEY_EXTENDED_FLAG = 0x1000000;

// ---- window class and window creation (winuser.h, wingdi.h) ----
export const CS_VREDRAW = 0x1;
export const CS_HREDRAW = 0x2;
export const WS_POPUP = 0x80000000;
export const BLACK_BRUSH = 4;          // GetStockObject
export const SM_CXSCREEN = 0;          // GetSystemMetrics
export const SM_CYSCREEN = 1;

// ---- MCI (mmsystem.h) and the MCIWnd window (vfw.h) ----
export const MCI_OPEN = 0x803;
export const MCI_CLOSE = 0x804;
export const MCI_PLAY = 0x806;         // also MCIWndPlay = SendMessage(hwnd, MCI_PLAY, 0, 0)
export const MCI_STOP = 0x808;
export const MCI_SET = 0x80d;
export const MCI_STATUS = 0x814;
export const MCI_NOTIFY = 0x1;         // command flags
export const MCI_FROM = 0x4;
export const MCI_TO = 0x8;
export const MCI_STATUS_ITEM = 0x100;
export const MCI_SET_TIME_FORMAT = 0x400;
export const MCI_OPEN_TYPE_ID = 0x1000;
export const MCI_OPEN_TYPE = 0x2000;
export const MCI_MODE_NOT_READY = 0x20c;   // MCI_STRING_OFFSET (512) + 12
export const MCI_MODE_STOP = 0x20d;        // MCI_STRING_OFFSET (512) + 13
export const MCI_MODE_PLAY = 0x20e;        // MCI_STRING_OFFSET (512) + 14
export const MCI_FORMAT_TMSF = 0xa;        // MCI_SET_PARMS.dwTimeFormat
export const MCI_STATUS_NUMBER_OF_TRACKS = 3;   // MCI_STATUS_PARMS.dwItem
export const MM_MCINOTIFY = 0x3b9;         // the message MCI_NOTIFY posts to the callback window
export const MCI_NOTIFY_SUCCESSFUL = 1;    // MM_MCINOTIFY's wParam: the command completed
export const MCI_NOTIFY_SUPERSEDED = 2;    // MM_MCINOTIFY's wParam: a later command asked for the notification instead
export const MCI_NOTIFY_ABORTED = 4;       // MM_MCINOTIFY's wParam: a later command stopped the condition being met
export const MCIWNDM_NOTIFYMODE = 0x4c8;   // WM_USER + 200
