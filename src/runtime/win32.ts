// The Windows imports of the original game (KERNEL32, USER32, GDI32, ADVAPI32, WinMM / MSVFW32, WinSock) that the port
// keeps, in one module. Each one a src/host module implements is re-exported from it (some of those have no caller in
// the port); the WinSock placeholders at the end throw when called. The rest of the original's import table is left
// out: it served the C runtime's own code (port/crt.ts stands in for the C runtime) and dead or unported code.
// DirectDraw, DirectSound and the GDI text calls are not here: the port calls host/display.ts, audio.ts and draw.ts
// directly.
import { unported } from './mem.ts';
import type { Ref } from './mem.ts';
import type { HostEnt } from '../port/sockets.ts';
import type { SockAddrIn } from '../port/structs.ts';

export { Beep } from '../host/audio.ts';
export { GetStockObject } from '../host/gdi.ts';
export { CreateMutexA } from '../host/kernel32.ts';
export { GetCurrentThread } from '../host/kernel32.ts';
export { CloseHandle } from '../host/kernel32.ts';
export { GetLastError } from '../host/kernel32.ts';
export { GetTickCount } from '../host/kernel32.ts';
export { GlobalAlloc } from '../host/kernel32.ts';
export { GlobalFree } from '../host/kernel32.ts';
export { GlobalHandle } from '../host/kernel32.ts';
export { GlobalLock } from '../host/kernel32.ts';
export { GlobalUnlock } from '../host/kernel32.ts';
export { InterlockedExchange } from '../host/kernel32.ts';
export { OutputDebugStringA } from '../host/kernel32.ts';
export { ReleaseMutex } from '../host/kernel32.ts';
export { SetThreadPriority } from '../host/kernel32.ts';
export { Sleep } from '../host/kernel32.ts';
export { WaitForSingleObject } from '../host/kernel32.ts';
export { timeBeginPeriod } from '../host/kernel32.ts';
export { timeEndPeriod } from '../host/kernel32.ts';
export { timeKillEvent } from '../host/kernel32.ts';
export { timeSetEvent } from '../host/kernel32.ts';
export { GetWindowRect } from '../host/mm.ts';
export { MCIWndCreateA } from '../host/mm.ts';
export { MoveWindow } from '../host/mm.ts';
export { mciSendCommandA } from '../host/mm.ts';
export { RegOpenKeyA } from '../host/registry.ts';
export { RegQueryValueExA } from '../host/registry.ts';
export { CreateWindowExA } from '../host/user32.ts';
export { DefWindowProcA } from '../host/user32.ts';
export { DestroyWindow } from '../host/user32.ts';
export { DispatchMessageA } from '../host/user32.ts';
export { GetCursorPos } from '../host/user32.ts';
export { GetKeyState } from '../host/user32.ts';
export { GetMessageA } from '../host/user32.ts';
export { GetSystemMetrics } from '../host/user32.ts';
export { KillTimer } from '../host/user32.ts';
export { LoadCursorA } from '../host/user32.ts';
export { LoadIconA } from '../host/user32.ts';
export { MessageBoxA } from '../host/user32.ts';
export { PostMessageA } from '../host/user32.ts';
export { PostQuitMessage } from '../host/user32.ts';
export { RegisterClassA } from '../host/user32.ts';
export { SendMessageA } from '../host/user32.ts';
export { SetCursor } from '../host/user32.ts';
export { SetTimer } from '../host/user32.ts';
export { ShowWindow } from '../host/user32.ts';
export { TranslateMessage } from '../host/user32.ts';
export { UpdateWindow } from '../host/user32.ts';
export { htonl } from '../host/wsock.ts';
export { htons } from '../host/wsock.ts';
export { ntohl } from '../host/wsock.ts';
export { ntohs } from '../host/wsock.ts';

// WinSock 1.1 (WSOCK32), which the exe imports by ordinal (kept in each placeholder's error text): the OS calls are not
// implemented, so the network code that calls them cannot run ("What stops it running", CGameCommunication.ts). The
// signatures are the contract for implementing them, as the callers use them: a socket is a number (-1 for none), an
// address a SockAddrIn, a buffer a Uint8Array; `0` means failure where a result can be 0.
export const bind: (s: number, addr: SockAddrIn, addrLen: number) => number = unported('Ordinal_WSOCK32_2'); // network: not ported; 0 when bound
export const closesocket: (s: number) => number = unported('Ordinal_WSOCK32_3'); // network: not ported
export const inet_addr: (dottedQuad: string) => number = unported('Ordinal_WSOCK32_10'); // network: not ported
export const ioctlsocket: (s: number, command: number, arg: Ref<number>) => number = unported('Ordinal_WSOCK32_12'); // network: not ported; negative on failure
// The sender goes to `from`. Non-blocking: a result <= 0 means "nothing has arrived".
export const recvfrom: (s: number, buf: Uint8Array, len: number, flags: number, from: SockAddrIn, fromLen: Ref<number>) => number = unported('Ordinal_WSOCK32_17'); // network: not ported
// The count sent; the callers compare it with len or test it for > 0.
export const sendto: (s: number, buf: Uint8Array, len: number, flags: number, to: SockAddrIn, toLen: number) => number = unported('Ordinal_WSOCK32_20'); // network: not ported
export const socket: (family: number, type: number, protocol: number) => number = unported('Ordinal_WSOCK32_23'); // network: not ported; -1 on failure
// The name comes as a string or as the buffer gethostname filled.
export const gethostbyname: (name: string | Uint8Array) => HostEnt | 0 = unported('Ordinal_WSOCK32_52'); // network: not ported
export const gethostname: (buf: Uint8Array, len: number) => number = unported('Ordinal_WSOCK32_57'); // network: not ported; -1 on failure
export const WSAStartup: (version: number, data: Uint8Array) => number = unported('Ordinal_WSOCK32_115'); // network: not ported; 0 when started, data[0..1] the version
export const WSACleanup: () => number = unported('Ordinal_WSOCK32_116'); // network: not ported
