// CAppConfig_part2.js — CAppConfig (embedded struct at CApp+0xd450, 0x424 bytes, no vtable;
// docs/specs/structs/CApp.md §4; _layouts.json "CAppConfig"), batch B_442190.
// Strict port of: sub_442190, sub_4421b0.
// field_0x1c is char[0x50]×10 (Array of Int8Array(0x50), as zeroInit builds it and CAppConfig_part1.js uses it):
// a pointer to the start of row i (this+0x1c+i*0x50) is that row's Int8Array itself (§12b: pointer to offset 0
// of an element is the element).
// <imports>
// </imports>

// Port of sub_442190 — PseudoC-result/sub_442190.c; ghidra fcn.00442190.c; disasm 0x442190
// Getter of field_0x33c (count of initialised server-address rows, CApp.md §4). __thiscall (ecx = this),
// no stack slots (plain ret 0x4421a3). _abi.json: params [ecx], returns eax.
export function sub_442190(ecx) {
  // 0x442194..0x442197: mov [ebp-4], ecx; mov eax, [ebp-4]
  // 0x44219a: mov eax, dword ptr [eax+0x33c]  (32-bit load, no extension)
  return ecx.field_0x33c;               // 0x4421a0..0x4421a3: mov esp, ebp; pop ebp; ret
}

// Port of sub_4421b0 — PseudoC-result/sub_4421b0.c; ghidra fcn.004421b0.c; disasm 0x4421b0
// Returns &this->field_0x1c[s0] (char[0x50] row; no bound check). __thiscall (ecx = this), one stack slot
// (ret 0x4 @0x4421c6). _abi.json: params [ecx, s0], returns eax.
export function sub_4421b0(ecx, s0) {
  // 0x4421b4: mov [ebp-4], ecx
  // 0x4421b7..0x4421c0: eax = [ebp+8]; imul eax, eax, 0x50; add eax, [ebp-4]; add eax, 0x1c
  // UNVERIFIED: the original performs no bound check; s0 outside 0..9 yields an address outside field_0x1c
  // (past +0x33b or before +0x1c), which cannot be represented here; per §12b an unrepresentable pointer throws
  // instead of yielding undefined. Row count 10 = _layouts.json CAppConfig 0x1c "count": 10.
  if (s0 < 0 || s0 >= 10) throw new Error('sub_4421b0: row index ' + s0 + ' outside field_0x1c (UNVERIFIED)');
  return ecx.field_0x1c[s0];           // 0x4421c3..0x4421c6: mov esp, ebp; pop ebp; ret 0x4
}
