// C4681e0 "CVideoPlayer" — no vtable, size 0x8 (UIObjectsSmall.md §11; _layouts.json "C4681e0").
// Fields: +0x0 HWND (MCI window), +0x4 ptr→char video file name (image VA, e.g. 0x478ab2 "Welcome.avi").
// Win32 imports are host shims named after the import (§8). MCIWndCreateA is reached through the import
// thunk sub_472c9e (`jmp [0x401e10]`, crt-library.md §6 table); the thunk has no owner and is called by import name.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { lo16s, localRef } from "../runtime/mem.js";
import { DestroyWindow, GetWindowRect, MCIWndCreateA, MoveWindow, RegOpenKeyA, RegQueryValueExA, SendMessageA } from "../runtime/win32.js";
import { sprintf } from "./crt.js";
import { appendErrorLog } from "./free_433b20.js";
// </imports>

// C4681e0 has no vtable; its member functions are methods of this class (create one with new C4681e0()).
export class C4681e0 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_4681e0 — PseudoC-result/sub_4681e0.c; ghidra fcn.004681e0.c; disasm 0x4681e0
    // ctor. __thiscall: ecx = this (spilled @0x4681e4), one stack slot s0 = file name (ret 4 @0x4681f5). Returns this.
    // The `push eax` @0x4681e3 only reserves the local [ebp-0x4]; eax is not a param.
    /** Constructor: stores the video file name pointer; returns this. */
    initVideoPlayer(fileName: any): any {
      this.fileName = fileName;                     // 0x4681e7, 0x4681ed: mov eax, [ebp+0x8]; mov [ecx+0x4], eax
      return this;                             // 0x4681f0: mov eax, ecx
    }

    // Port of sub_4681f8 — PseudoC-result/sub_4681f8.c; ghidra fcn.004681f8.c; disasm 0x4681f8
    // __thiscall: ecx = this (spilled @0x4681fc), plain `ret` (0x46820d). Returns eax of DestroyWindow.
    /** Destroys the MCI video window; returns the DestroyWindow result. */
    destroyVideoWindow(): any {
      // 0x4681ff..0x468204: push dword [eax] (HWND); call [0x401f88] (DestroyWindow — reko Capone_idata.asm l.638)
      return DestroyWindow(this.hwnd);
    }

    // Port of sub_468215 — PseudoC-result/sub_468215.c; ghidra fcn.00468215.c; disasm 0x468215
    // __thiscall: ecx = this (@0x46821f), two stack slots s0 = parent HWND, s1 = HINSTANCE (ret 8 @0x46834c/0x468369).
    // Reads the video directory from HKLM\SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime\VIDEOLOC, creates the MCI
    // window for "<dir><file>", centres it on (0x190, 0x12c) and sends message 0x806. Returns 1 / 0.
    /** Creates and centres the MCI window for the video from the registry path; returns 1/0. */
    openVideoWindow(parentHwnd: any, hInstance: any): any {
      // [ebp-0x210] DWORD cbData (out-param of RegQueryValueExA)
      const var_210 = localRef(0xff);                     // 0x468221: mov dword [ebp-0x210], 0xff
      // [ebp-0x20c..ebp-0x10d] char data[0x100]; only byte 0 is initialised by the original
      const var_20c = new Int8Array(0x100);               // UNVERIFIED: bytes 1..0xff are stack-uninitialised in the original (0 here)
      var_20c[0] = 0;                                     // 0x46822b: mov byte [ebp-0x20c], 0x0
      // [ebp-0xc] HKEY (out-param of RegOpenKeyA); only read after RegOpenKeyA succeeded
      // Stack-uninitialised in the original; its only read (0x46827c: push dword [ebp-0xc]) is on the RegOpenKeyA
      // success path (0x468246..0x468248), after RegOpenKeyA stored the key, so the initial value is never observed.
      const var_c = localRef(0);
      // 0x468232..0x468240: push &hkey; push 0x49ef1c ("SOFTWARE\Byte Enchanters Oy Inc.\Legal Crime", _globals.md);
      //                     push 0x80000002 (HKEY_LOCAL_MACHINE); call [0x401e18] (RegOpenKeyA — reko Capone_idata.asm l.457)
      if (RegOpenKeyA(0x80000002, 0x49ef1c, var_c) !== 0) {   // 0x468246..0x468248: test eax, eax; je 0x46825b
        // 0x46824a..0x468256: push 0x72; push 0x49ef49 ("Couldn't open registry key ..."); call sub_437280; add esp, 8
        appendErrorLog(0x49ef49, 0x72);
        // 0x468259: jmp 0x468298
      } else {
        var_210.set(0xff);                                // 0x46825b: mov dword [ebp-0x210], 0xff
        // 0x468265..0x46827f: push &cbData; push data; push 0; push 0; push 0x49ef68 ("VIDEOLOC"); push [ebp-0xc];
        //                     call [0x401e1c] (RegQueryValueExA — reko Capone_idata.asm l.459)
        if (RegQueryValueExA(var_c.get(), 0x49ef68, 0, 0, var_20c, var_210) !== 0) {   // 0x468285..0x468287: test eax, eax; je 0x468298
          // 0x468289..0x468295: push 0x78; push 0x49ef71 ("Couldn't find video path."); call sub_437280; add esp, 8
          appendErrorLog(0x49ef71, 0x78);
        }
      }
      // 0x468298
      // [ebp-0x10c..ebp-0xd] char szFile[0x100]
      const var_10c = new Int8Array(0x100);               // stack char[0x100]; fully written by sprintf below
      // 0x468298..0x4682ae: push [ebx+0x4]; push data; push 0x49ef8b ("%s%s"); push szFile; call sub_46956c (sprintf)
      // UNVERIFIED: original can overflow szFile here (X8: unbounded sprintf of registry path + file name)
      sprintf(var_10c, 0x49ef8b, var_20c, this.fileName);
      // 0x4682b3..0x4682c5: push szFile; push 0x10a; push [ebp+0xc]; push [ebp+0x8]; call sub_472c9e (thunk → MCIWndCreateA)
      let eax: any = MCIWndCreateA(parentHwnd, hInstance, 0x10a, var_10c);
      this.hwnd = eax;                                // 0x4682ca: mov [ebx], eax
      // 0x4682cc: add esp, 0x20 (sprintf 4 slots + MCIWndCreateA 4 slots, both cdecl)
      // [ebp-0x220] RECT: +0x0 left [ebp-0x220], +0x4 top [ebp-0x21c], +0x8 right [ebp-0x218], +0xc bottom [ebp-0x214]
      // Stack-uninitialised in the original; filled by GetWindowRect and only read after it succeeded.
      const var_220 = zeroInit({}, 'W32_RECT');           // §12d
      // 0x4682cf..0x4682d7: push &rect; push eax; call [0x401f7c] (GetWindowRect — reko Capone_idata.asm l.632)
      if (GetWindowRect(eax, var_220) === 0) {            // 0x4682dd..0x4682df: test eax, eax; je 0x468346
        return 0;                                         // 0x468346: xor eax, eax; ret 8
      }
      // 0x4682e1..0x4682e6: mov eax, 0x190; push eax
      // 0x4682e7..0x4682f4: mov ax, word [ebp-0x218] (right, low 16); sub eax, dword [ebp-0x220] (left);
      //                     mov word [ebp-0x8], ax  — only the low 16 bits of the difference are kept
      const var_8 = lo16s((var_220.field_0x8 - var_220.field_0x0) | 0);    // word [ebp-0x8] (nWidth)
      // 0x4682f8..0x4682fc: cwde; cdq; sub eax, edx; sar eax → signed /2 truncating toward zero
      let ecx: any = (var_8 / 2) | 0;                          // 0x4682fe: mov ecx, eax
      eax = (0x190 - ecx) | 0;                            // 0x468300..0x468301: pop eax (0x190); sub eax, ecx
      const var_4 = lo16s(eax);                           // 0x468303: mov word [ebp-0x4], ax (X)
      ecx = 0x12c;                                        // 0x468307: mov ecx, 0x12c
      // 0x46830c..0x468319: mov ax, word [ebp-0x214] (bottom, low 16); sub eax, dword [ebp-0x21c] (top);
      //                     mov word [ebp-0x6], ax
      const var_6 = lo16s((var_220.field_0xc - var_220.field_0x4) | 0);    // word [ebp-0x6] (nHeight)
      // 0x46831d..0x468323: cwde; cdq; sub eax, edx; sar eax; sub ecx, eax
      ecx = (ecx - ((var_6 / 2) | 0)) | 0;
      // 0x468325..0x46833c: push 0 (bRepaint); push movsx [ebp-0x6]; push movsx [ebp-0x8]; push movsx cx;
      //                     push movsx [ebp-0x4]; push [ebx]; call [0x401f80] (MoveWindow — reko Capone_idata.asm l.634)
      if (MoveWindow(this.hwnd, var_4, lo16s(ecx), var_8, var_6, 0) === 0) {   // 0x468342..0x468344: test eax, eax; jne 0x46834f
        return 0;                                         // 0x468346: xor eax, eax; ret 8
      }
      // 0x46834f..0x46835a: push 0; push 0; push 0x806; push [ebx]; call [0x401f84] (SendMessageA — reko Capone_idata.asm l.636)
      SendMessageA(this.hwnd, 0x806, 0, 0);
      return 1;                                           // 0x468360: mov eax, 0x1; ret 8
    }
}

