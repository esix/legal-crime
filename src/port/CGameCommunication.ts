// CGameCommunication — vtable 0x48d86c, size 0x4 (docs/specs/structs/Network.md §CGameCommunication;
// _layouts.json "CGameCommunication"). Abstract root of CCTCPGameCommunication (0x48d824) and
// CCUDPGameCommunication (0x48dee4): vtable only. Slots defined here: +0x00 sub_444810 (deleting dtor),
// +0x04 sub_4447c0, +0x08 sub_4447d0, +0x34 sub_4447e0, +0x40 sub_4447f0, +0x44 sub_444800 (_vtables.json).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { setClass } from "./classes.ts";
import { sub_46af0c } from "./crt.js";
// </imports>

// Port of sub_444770 — PseudoC-result/sub_444770.c; ghidra fcn.00444770.c; disasm 0x444770
// Ctor. __thiscall (ecx = this), no stack slots (plain ret). Stores the vtable only.
export function sub_444770(ecx: any) {
  const var_4 = ecx;                                // 0x444774: mov [ebp-0x4], ecx
  const eax = var_4;                                // 0x444777: mov eax, [ebp-0x4]
  setClass(eax, CGameCommunication);                           // 0x44477a: mov dword [eax], 0x48d86c
  return eax;                                       // 0x444780..0x444783: eax = this (left from 0x444777); ret
}

// vtable 0x48d86c
export class CGameCommunication {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_4447c0 — PseudoC-result/sub_4447c0.c; ghidra fcn.004447c0.c; disasm 0x4447c0
    // Vtable slot +0x04 (0x48d824, 0x48d86c). ecx not read (Q1: takes ecx). No stack slots (plain ret).
    /** Return max players (base 0x100; UDP reads word +0x2bc under mutex). */
    getMaxPlayers(): any {
      return 0x100;                                     // 0x4447c3: mov eax, 0x100; 0x4447c9: ret
    }

    // Port of sub_4447d0 — PseudoC-result/sub_4447d0.c; ghidra fcn.004447d0.c; disasm 0x4447d0
    // Vtable slot +0x08 (0x48d824, 0x48d86c). ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    /** Return average round-trip time of the given player's slot, or 0. */
    getPlayerPing(playerId: any): any {
      return 0;                                         // 0x4447d3: xor eax, eax; 0x4447d6: ret 0x4
    }

    // Port of sub_4447e0 — PseudoC-result/sub_4447e0.c; ghidra fcn.004447e0.c; disasm 0x4447e0
    // Vtable slot +0x34 (0x48d824, 0x48d86c). Empty body. ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    /** Store max-player word +0x2bc under the mutex (base: no-op). */
    setMaxPlayers(count: any): any {
      // 0x4447e0..0x4447e4: push ebp; mov ebp, esp; pop ebp; ret 0x4
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_4447f0 — PseudoC-result/sub_4447f0.c; ghidra fcn.004447f0.c; disasm 0x4447f0
    // Vtable slot +0x40 (0x48d824, 0x48d86c, 0x48dee4). ecx not read (Q1: takes ecx). No stack slots (plain ret).
    /** Stub that always returns 0. */
    getCommStatus(): any {
      return 0;                                         // 0x4447f3: xor eax, eax; 0x4447f6: ret
    }

    // Port of sub_444800 — PseudoC-result/sub_444800.c; ghidra fcn.00444800.c; disasm 0x444800
    // Vtable slot +0x44 (0x48d824, 0x48d86c, 0x48dee4). ecx not read (Q1: takes ecx). No stack slots (plain ret).
    /** Stub that always returns 0. */
    getCommError(): any {
      return 0;                                         // 0x444803: xor eax, eax; 0x444806: ret
    }

    // Port of sub_444810 — PseudoC-result/sub_444810.c; ghidra fcn.00444810.c; disasm 0x444810
    // Deleting dtor (vtable 0x48d86c slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    /** Deleting destructor; frees memory when flags bit 0 set. */
    destroy(flags: any): any {
        sub_444840(this);                                // 0x44481a..0x44481c: mov ecx, ebx; call sub_444840
        if ((flags & 0x1) !== 0) {                         // 0x444821..0x444825: test byte [ebp+0x8], 0x1; je 0x444830
          sub_46af0c(this);                              // 0x444827..0x44482d: push ebx; call sub_46af0c (operator delete); add esp, 0x4
        }
      return this;                                       // 0x444830: mov eax, ebx; 0x444834: ret 0x4
    }

    vt0(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).getMaxPlayers(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).getPlayerPing(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).openSocket(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).isOpen(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).start(...args); }   // call sites not yet resolved

    vt18(...args: any[]): any { return (this as any).runThreadLoop(...args); }   // call sites not yet resolved

    vt1c(...args: any[]): any { return (this as any).receiveGamePacket(...args); }   // call sites not yet resolved

    vt20(...args: any[]): any { return (this as any).receiveMessagePacket(...args); }   // call sites not yet resolved

    vt24(...args: any[]): any { return (this as any).stop(...args); }   // call sites not yet resolved

    vt28(...args: any[]): any { return (this as any).sendPacket(...args); }   // call sites not yet resolved

    vt2c(...args: any[]): any { return (this as any).setRetryTimeout(...args); }   // call sites not yet resolved

    vt30(...args: any[]): any { return (this as any).setKeepAliveInterval(...args); }   // call sites not yet resolved

    vt34(...args: any[]): any { return (this as any).setMaxPlayers(...args); }   // call sites not yet resolved

    vt38(...args: any[]): any { return (this as any).setSendWindow(...args); }   // call sites not yet resolved

    vt3c(...args: any[]): any { return (this as any).deactivatePlayer(...args); }   // call sites not yet resolved

    vt40(...args: any[]): any { return (this as any).getCommStatus(...args); }   // call sites not yet resolved

    vt44(...args: any[]): any { return (this as any).getCommError(...args); }   // call sites not yet resolved
}

// Port of sub_444840 — PseudoC-result/sub_444840.c; ghidra fcn.00444840.c; disasm 0x444840
// Dtor (non-deleting). __thiscall (ecx = this), no stack slots (plain ret). Re-stores the vtable only.
export function sub_444840(ecx: any) {
  const var_4 = ecx;                                // 0x444844: mov [ebp-0x4], ecx
  const eax = var_4;                                // 0x444847: mov eax, [ebp-0x4]
  setClass(eax, CGameCommunication);                           // 0x44484a: mov dword [eax], 0x48d86c
  return eax;                                       // 0x444850..0x444853: eax = this (left from 0x444847); ret
}
