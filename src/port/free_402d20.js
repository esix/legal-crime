// free_402d20.js — free functions (no owning class per _owners_final.json), batch B_extra.
// Strict port of: sub_402d20, sub_408a60.
// <imports>
import { Sleep } from "../runtime/win32.js";
// </imports>

// Original: sub_402d20
// ghidra fcn.00402d20.c; disasm 0x402d20
// cdecl (plain ret at 0x402d2a, caller cleans 2 slots). _abi.json: params [s0, s1], returns eax.
/** Returns the 32-bit sum of a time value and a delta. */
export function addGameTime(time, delta) {
  // 0x402d23: mov eax, [ebp+0x8]; 0x402d26: add eax, [ebp+0xc] (32-bit add, wraps)
  return (time + delta) | 0;
}

// Original: sub_408a60
// _func_owner.json pseudoCFile); ghidra fcn.00408a60.c; disasm 0x408a60
// cdecl (plain ret at 0x408a6d, caller cleans 1 slot). _abi.json: params [s0], returns eax.
/** Calls KERNEL32 Sleep for the given number of milliseconds. */
export function sleepMs(milliseconds) {
  // 0x408a63: push [ebp+0x8]; 0x408a66: call [0x401f14] (KERNEL32 Sleep, crt-library.md import table)
  // UNVERIFIED: Sleep is VOID; the returned eax is whatever KERNEL32 leaves in eax. The original passes it
  // through unchanged (no write to eax after the call), so the shim's return value is returned as-is.
  return Sleep(milliseconds);
}
