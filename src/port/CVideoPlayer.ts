// Plays a video (e.g. "Welcome.avi") in an MCI window centred on the screen; the video directory comes from the
// registry. Holds the MCI window handle and the file name.
// Original: size 0x8, no vtable.
// <imports>
import { NULL, int16, localRef } from "../runtime/mem.ts";
import {
    DestroyWindow, GetWindowRect, MCIWndCreateA, MoveWindow, RegOpenKeyA, RegQueryValueExA, SendMessageA
} from "../runtime/win32.ts";
import { MCI_PLAY } from "../runtime/winsdk.ts";
import { sprintf } from "./crt.ts";
import { appendErrorLog } from "./textLog.ts";
import { Rect } from "./classes.ts";
// </imports>
import type { MciWindow } from "../host/mm.ts";
import type { HostModule, MainWindow } from "../host/state.ts";

// CVideoPlayer has no vtable; its member functions are methods of this class (create one with new CVideoPlayer()).
export class CVideoPlayer {
    hwnd: MciWindow | 0 = 0;   // +0x00 MCI window handle (MCIWndCreateA)
    fileName: string = NULL;   // +0x04

    // Original: sub_4681e0 at 0x4681e0
    /** Constructor (CVideoPlayer): stores the video file name pointer. */
    initVideoPlayer(fileName: string): this {
        this.fileName = fileName;
        return this;
    }

    // Original: sub_4681f8 at 0x4681f8
    /** Destructor (CVideoPlayer): destroys the MCI video window. */
    destroyVideoWindow() {
        DestroyWindow(this.hwnd);
    }

    // Original: sub_468215 at 0x468215
    /**
     * Creates and centres the MCI window for the video from the registry path; returns 1/0.
     *
     * The directory is the VIDEOLOC value of HKLM\SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime; the window plays
     * "<dir><file>", centred on (400, 300), started with MCI_PLAY.
     */
    openVideoWindow(parentHwnd: MainWindow | 0, hInstance: HostModule | 0): 0 | 1 {
        // cbData (out-param of RegQueryValueExA)
        const dataSize = localRef(0xff);
        // Only byte 0 is initialised by the original.
        const videoDir = new Int8Array(0x100);               // Divergence: bytes 1..0xff are uninitialised stack in the original (0 here)
        videoDir[0] = 0;
        // HKEY (out-param of RegOpenKeyA). Uninitialised in the original, but only read after RegOpenKeyA succeeded
        // and stored the key, so the initial value is never observed.
        const hKey = localRef(0);
        // HKEY_LOCAL_MACHINE, "SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime"
        if (RegOpenKeyA(0x80000002, "SOFTWARE\\Byte Enchanters Oy Inc.\\Legal Crime", hKey) !== 0) {
            appendErrorLog("Couldn't open registry key ...", 114);
        } else {
            dataSize.set(0xff);
            if (RegQueryValueExA(hKey.get(), "VIDEOLOC", 0, 0, videoDir, dataSize) !== 0) {
                appendErrorLog("Couldn't find video path.", 120);
            }
        }
        const filePath = new Int8Array(0x100);               // filled by sprintf below
        // Original bug: the original can overflow filePath here (unbounded sprintf of registry path + file name)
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
        const winX = int16((400 - ((width / 2) | 0)) | 0);
        const height = int16((blitRect.bottom - blitRect.top) | 0);
        const winY = (300 - ((height / 2) | 0)) | 0;
        if (MoveWindow(this.hwnd, winX, int16(winY), width, height, 0) === 0) {
            return 0;
        }
        SendMessageA(this.hwnd, MCI_PLAY, 0, 0);            // MCIWndPlay
        return 1;
    }
}

