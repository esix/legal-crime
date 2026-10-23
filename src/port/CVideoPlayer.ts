// CVideoPlayer "CVideoPlayer" — no vtable, size 0x8 (UIObjectsSmall.md §11; _layouts.json "CVideoPlayer").
// Fields: +0x0 HWND (MCI window), +0x4 ptr→char video file name (image VA, e.g. 0x478ab2 "Welcome.avi").
// Win32 imports are host shims named after the import. MCIWndCreateA is reached through the import
// thunk sub_472c9e (`jmp [0x401e10]`, crt-library.md §6 table); the thunk has no owner and is called by import name.
// <imports>
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { int16, localRef } from "../runtime/mem.js";
import { DestroyWindow, GetWindowRect, MCIWndCreateA, MoveWindow, RegOpenKeyA, RegQueryValueExA, SendMessageA } from "../runtime/win32.js";
import { sprintf } from "./crt.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// CVideoPlayer has no vtable; its member functions are methods of this class (create one with new CVideoPlayer()).
export class CVideoPlayer {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_4681e0 at 0x4681e0
    // ctor. __thiscall: ecx = this (spilled @0x4681e4), one stack slot s0 = file name (ret 4 @0x4681f5). Returns this.
    // The `push eax` @0x4681e3 only reserves the local [ebp-0x4]; eax is not a param.
    /** Constructor: stores the video file name pointer; returns this. */
    initVideoPlayer(fileName: number): any {
      this.fileName = fileName;
      return this;
    }

    // Original: sub_4681f8 at 0x4681f8
    // __thiscall: ecx = this (spilled @0x4681fc), plain `ret` (0x46820d). Returns eax of DestroyWindow.
    /** Destroys the MCI video window; returns the DestroyWindow result. */
    destroyVideoWindow() {
      // reko Capone_idata.asm l.638)
      return DestroyWindow(this.hwnd);
    }

    // Original: sub_468215 at 0x468215
    // __thiscall: ecx = this (@0x46821f), two stack slots s0 = parent HWND, s1 = HINSTANCE (ret 8 @0x46834c/0x468369).
    // Reads the video directory from HKLM\SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime\VIDEOLOC, creates the MCI
    // window for "<dir><file>", centres it on (0x190, 0x12c) and sends message 0x806. Returns 1 / 0.
    /** Creates and centres the MCI window for the video from the registry path; returns 1/0. */
    openVideoWindow(parentHwnd: any, hInstance: any) {
      // [ebp-0x210] DWORD cbData (out-param of RegQueryValueExA)
      const dataSize = localRef(0xff);
      // [ebp-0x20c..ebp-0x10d] char data[0x100]; only byte 0 is initialised by the original
      const videoDir = new Int8Array(0x100);               // UNVERIFIED: bytes 1..0xff are stack-uninitialised in the original (0 here)
      videoDir[0] = 0;
      // [ebp-0xc] HKEY (out-param of RegOpenKeyA); only read after RegOpenKeyA succeeded
      // Stack-uninitialised in the original; its only read (0x46827c: push dword [ebp-0xc]) is on the RegOpenKeyA
      // success path (0x468246..0x468248), after RegOpenKeyA stored the key, so the initial value is never observed.
      const hKey = localRef(0);
      // "SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime", _globals.md
      //                     push 0x80000002 (HKEY_LOCAL_MACHINE); call [0x401e18] (RegOpenKeyA — reko Capone_idata.asm l.457)
      if (RegOpenKeyA(0x80000002, 0x49ef1c, hKey) !== 0) {
        // "Couldn't open registry key ..."
        appendErrorLog(0x49ef49, 0x72);
      } else {
        dataSize.set(0xff);
        //                     call [0x401e1c] (RegQueryValueExA — reko Capone_idata.asm l.459)
        if (RegQueryValueExA(hKey.get(), 0x49ef68, 0, 0, videoDir, dataSize) !== 0) {
          // "Couldn't find video path."
          appendErrorLog(0x49ef71, 0x78);
        }
      }
      // [ebp-0x10c..ebp-0xd] char szFile[0x100]
      const filePath = new Int8Array(0x100);               // stack char[0x100]; fully written by sprintf below
      // UNVERIFIED: original can overflow szFile here (X8: unbounded sprintf of registry path + file name)
      sprintf(filePath, 0x49ef8b, videoDir, this.fileName);
      // thunk → MCIWndCreateA
      let eax = MCIWndCreateA(parentHwnd, hInstance, 0x10a, filePath);
      this.hwnd = eax;
      // sprintf 4 slots + MCIWndCreateA 4 slots, both cdecl
      // [ebp-0x220] RECT: +0x0 left [ebp-0x220], +0x4 top [ebp-0x21c], +0x8 right [ebp-0x218], +0xc bottom [ebp-0x214]
      // Stack-uninitialised in the original; filled by GetWindowRect and only read after it succeeded.
      const blitRect = zeroInit({}, 'W32_RECT');           // §12d
      // reko Capone_idata.asm l.632)
      if (GetWindowRect(eax, blitRect) === 0) {
        return 0;
      }
      //                     mov word [ebp-0x8], ax  — only the low 16 bits of the difference are kept
      const width = int16((blitRect.field_0x8 - blitRect.field_0x0) | 0);    // word [ebp-0x8] (nWidth)
      // sar eax → signed /2 truncating toward zero
      let ecx = (width / 2) | 0;
      eax = (0x190 - ecx) | 0;
      const winX = int16(eax);
      ecx = 0x12c;
      const height = int16((blitRect.field_0xc - blitRect.field_0x4) | 0);    // word [ebp-0x6] (nHeight)
      ecx = (ecx - ((height / 2) | 0)) | 0;
      //                     push movsx [ebp-0x4]; push [ebx]; call [0x401f80] (MoveWindow — reko Capone_idata.asm l.634)
      if (MoveWindow(this.hwnd, winX, int16(ecx), width, height, 0) === 0) {
        return 0;
      }
      // reko Capone_idata.asm l.636)
      SendMessageA(this.hwnd, 0x806, 0, 0);
      return 1;
    }
}

