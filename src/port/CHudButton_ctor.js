// CHudButton ctor. PseudoC merged it into sub_402000 (decoding the zero padding 0x402000..0x40200f), so it was
// missing from _abi.json / _port_plan.json; the disassembly docs/disasm/capone_text.dis is the evidence.
// Called through __vec_ctor (sub_46b8e8) with ctorVA 0x402010 (CGameScreen sub_4094b0: 18 buttons, stride 0x78).
// <imports>
// </imports>

// Port of sub_402010 — PseudoC-result/sub_402000.c (merged); ghidra fcn.00402010.c (absent); disasm 0x402010
// thiscall (this), plain ret (0x402046), returns this.
export function sub_402010(arg1) {
  const edx = arg1;                // 0x402013: mov edx, ecx
  const eax = 0;                   // 0x402015: xor eax, eax
  edx.field_0x0 = eax;             // 0x402017: mov dword [edx], eax
  edx.field_0x4 = eax;             // 0x402019: mov word [edx+0x4], ax
  edx.field_0x68 = eax;            // 0x40201d: mov dword [edx+0x68], eax
  edx.field_0x6c = eax;            // 0x402020: mov dword [edx+0x6c], eax
  const ecx = 0x1e;                // 0x402023: mov ecx, 0x1e
  edx.field_0x70 = ecx;            // 0x402028: mov dword [edx+0x70], ecx
  edx.field_0x74 = ecx;            // 0x40202b: mov dword [edx+0x74], ecx
  edx.field_0x8 = -1;              // 0x40202e: mov dword [edx+0x8], 0xffffffff
  edx.field_0xc = eax;             // 0x402035: mov dword [edx+0xc], eax
  edx.field_0x10[0] = eax;         // 0x402038: mov byte [edx+0x10], al
  edx.field_0x62 = eax;            // 0x40203b: mov word [edx+0x62], ax
  edx.field_0x64 = eax;            // 0x40203f: mov word [edx+0x64], ax
  return edx;                      // 0x402043: mov eax, edx; ret
}
