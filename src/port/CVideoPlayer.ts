// Plays a video (e.g. "Welcome.avi") in an MCI window centred on the screen; the video directory comes from the
// registry. Holds the MCI window handle and the file name.
// Original: size 0x8, no vtable.
// <imports>
import { MCI_PLAY } from "../host/mm.ts";
import { initLayout } from "../runtime/layouts.ts";
import { int16, localRef } from "../runtime/mem.ts";
import { DestroyWindow, GetWindowRect, MCIWndCreateA, MoveWindow, RegOpenKeyA, RegQueryValueExA, SendMessageA } from "../runtime/win32.ts";
import { sprintf } from "./crt.ts";
import { appendErrorLog } from "./textLog.ts";
import { Rect } from "./classes.ts";
// </imports>
import type { MciWindow } from "../host/mm.ts";
import type { HostModule, MainWindow } from "../host/state.ts";

// CVideoPlayer has no vtable; its member functions are methods of this class (create one with new CVideoPlayer()).
export class CVideoPlayer {
    // Fields in layout order (runtime/layouts.ts "CVideoPlayer").
    declare hwnd: MciWindow | 0;                   // MCI window handle (MCIWndCreateA)
    declare fileName: string;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4681e0 at 0x4681e0
    /** Constructor: stores the video file name pointer; returns this. */
    initVideoPlayer(fileName: string): this {
      this.fileName = fileName;
      return this;
    }

    // Original: sub_4681f8 at 0x4681f8
    /** Destroys the MCI video window; returns the DestroyWindow result. */
    destroyVideoWindow() {
      return DestroyWindow(this.hwnd);
    }

    // Original: sub_468215 at 0x468215
    // Reads the video directory from HKLM\SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime\VIDEOLOC, creates the MCI
    // window for "<dir><file>", centres it on (0x190, 0x12c) and starts it (MCI_PLAY). Returns 1 / 0.
    /** Creates and centres the MCI window for the video from the registry path; returns 1/0. */
    openVideoWindow(parentHwnd: MainWindow | 0, hInstance: HostModule | 0) {
      // cbData (out-param of RegQueryValueExA)
      const dataSize = localRef(0xff);
      // Only byte 0 is initialised by the original.
      const videoDir = new Int8Array(0x100);               // UNVERIFIED: bytes 1..0xff are stack-uninitialised in the original (0 here)
      videoDir[0] = 0;
      // HKEY (out-param of RegOpenKeyA). Uninitialised in the original, but only read after RegOpenKeyA succeeded
      // and stored the key, so the initial value is never observed.
      const hKey = localRef(0);
      // HKEY_LOCAL_MACHINE, "SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime"
      if (RegOpenKeyA(0x80000002, "SOFTWARE\\Byte Enchanters Oy Inc.\\Legal Crime", hKey) !== 0) {
        // "Couldn't open registry key ..."
        appendErrorLog("Couldn't open registry key ...", 0x72);
      } else {
        dataSize.set(0xff);
        if (RegQueryValueExA(hKey.get(), "VIDEOLOC", 0, 0, videoDir, dataSize) !== 0) {
          // "Couldn't find video path."
          appendErrorLog("Couldn't find video path.", 0x78);
        }
      }
      const filePath = new Int8Array(0x100);               // filled by sprintf below
      // UNVERIFIED: the original can overflow filePath here (unbounded sprintf of registry path + file name)
      sprintf(filePath, "%s%s", videoDir, this.fileName);
      const hwnd = MCIWndCreateA(parentHwnd, hInstance, 0x10a, filePath);
      this.hwnd = hwnd;
      // Win32 RECT {left, top, right, bottom}. Uninitialised in the original;
      // filled by GetWindowRect and only read after it succeeded.
      const blitRect = new Rect();
      if (GetWindowRect(hwnd, blitRect) === 0) {
        return 0;
      }
      // Only the low 16 bits of the difference are kept.
      const width = int16((blitRect.right - blitRect.left) | 0);
      // signed /2, truncating toward zero
      const winX = int16((0x190 - ((width / 2) | 0)) | 0);
      const height = int16((blitRect.bottom - blitRect.top) | 0);
      const winY = (0x12c - ((height / 2) | 0)) | 0;
      if (MoveWindow(this.hwnd, winX, int16(winY), width, height, 0) === 0) {
        return 0;
      }
      SendMessageA(this.hwnd, MCI_PLAY, 0, 0);            // MCIWndPlay
      return 1;
    }
}

