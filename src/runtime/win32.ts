// The import table of the original game (KERNEL32, USER32, GDI32, ADVAPI32, WinMM / MSVFW32, WinSock), in one
// module. It is the full table: most entries are never called by the port (the CRT-internal ones are implemented
// directly by port/crt.ts, the rest belong to dead or unported code). Each implemented one is re-exported from the
// src/host module that implements it; the others are placeholders that throw when called. DirectDraw, DirectSound
// and the GDI text calls are not here: the port calls host/display.ts, audio.ts and draw.ts directly.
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

export const CreateSemaphoreA = unported('CreateSemaphoreA'); // CRT-internal: crt.ts implements the effect directly
export const CreateThread = unported('CreateThread'); // CRT-internal: crt.ts implements the effect directly
export const DeleteCriticalSection = unported('DeleteCriticalSection'); // CRT-internal: crt.ts implements the effect directly
export const DeleteFileA = unported('DeleteFileA'); // CRT-internal: crt.ts implements the effect directly
export const EnterCriticalSection = unported('EnterCriticalSection'); // CRT-internal: crt.ts implements the effect directly
export const ExitProcess = unported('ExitProcess'); // CRT-internal: crt.ts implements the effect directly
export const ExitThread = unported('ExitThread'); // CRT-internal: crt.ts implements the effect directly
export const FindResourceA = unported('FindResourceA'); // dead code
export const FreeEnvironmentStringsA = unported('FreeEnvironmentStringsA'); // CRT-internal: crt.ts implements the effect directly
export const GetCommandLineA = unported('GetCommandLineA'); // CRT-internal: crt.ts implements the effect directly
export const GetCurrentThreadId = unported('GetCurrentThreadId'); // CRT-internal: crt.ts implements the effect directly
export const GetEnvironmentStrings = unported('GetEnvironmentStrings'); // CRT-internal: crt.ts implements the effect directly
export const GetFileSize = unported('GetFileSize'); // dead code
export const GetFileType = unported('GetFileType'); // CRT-internal: crt.ts implements the effect directly
export const GetModuleFileNameA = unported('GetModuleFileNameA'); // CRT-internal: crt.ts implements the effect directly
export const GetModuleHandleA = unported('GetModuleHandleA'); // CRT-internal: crt.ts implements the effect directly
export const GetPrivateProfileStringA = unported('GetPrivateProfileStringA'); // CRT-internal: crt.ts implements the effect directly
export const GetStdHandle = unported('GetStdHandle'); // CRT-internal: crt.ts implements the effect directly
export const GetSystemDirectoryA = unported('GetSystemDirectoryA'); // CRT-internal: crt.ts implements the effect directly
export const GetVersion = unported('GetVersion'); // CRT-internal: crt.ts implements the effect directly
export const InitializeCriticalSection = unported('InitializeCriticalSection'); // CRT-internal: crt.ts implements the effect directly
export const LeaveCriticalSection = unported('LeaveCriticalSection'); // CRT-internal: crt.ts implements the effect directly
export const LoadResource = unported('LoadResource'); // dead code
export const LockResource = unported('LockResource'); // dead code
export const RaiseException = unported('RaiseException'); // CRT-internal: crt.ts implements the effect directly
export const ReleaseSemaphore = unported('ReleaseSemaphore'); // CRT-internal: crt.ts implements the effect directly
export const ResumeThread = unported('ResumeThread'); // CRT-internal: crt.ts implements the effect directly
export const RtlUnwind = unported('RtlUnwind'); // CRT-internal: crt.ts implements the effect directly
export const SetConsoleCtrlHandler = unported('SetConsoleCtrlHandler'); // CRT-internal: crt.ts implements the effect directly
export const SetFilePointer = unported('SetFilePointer'); // CRT-internal: crt.ts implements the effect directly
export const SetHandleCount = unported('SetHandleCount'); // CRT-internal: crt.ts implements the effect directly
export const SetUnhandledExceptionFilter = unported('SetUnhandledExceptionFilter'); // CRT-internal: crt.ts implements the effect directly
export const UnhandledExceptionFilter = unported('UnhandledExceptionFilter'); // CRT-internal: crt.ts implements the effect directly
export const VirtualAlloc = unported('VirtualAlloc'); // CRT-internal: crt.ts implements the effect directly
export const VirtualFree = unported('VirtualFree'); // CRT-internal: crt.ts implements the effect directly
export const WriteFile = unported('WriteFile'); // CRT-internal: crt.ts implements the effect directly
export const _lclose = unported('_lclose'); // dead code
export const _lopen = unported('_lopen'); // dead code
export const _lread = unported('_lread'); // dead code
export const midiOutGetVolume = unported('midiOutGetVolume'); // dead code
export const midiOutPrepareHeader = unported('midiOutPrepareHeader'); // dead code
export const midiOutReset = unported('midiOutReset'); // dead code
export const midiOutSetVolume = unported('midiOutSetVolume'); // dead code
export const midiOutUnprepareHeader = unported('midiOutUnprepareHeader'); // dead code
export const midiStreamClose = unported('midiStreamClose'); // dead code
export const midiStreamOpen = unported('midiStreamOpen'); // dead code
export const midiStreamOut = unported('midiStreamOut'); // dead code
export const midiStreamPause = unported('midiStreamPause'); // dead code
export const midiStreamProperty = unported('midiStreamProperty'); // dead code
export const midiStreamRestart = unported('midiStreamRestart'); // dead code
export const midiStreamStop = unported('midiStreamStop'); // dead code
export const mmioCreateChunk = unported('mmioCreateChunk'); // dead code
export const mmioWrite = unported('mmioWrite'); // dead code

// WinSock 1.1 (WSOCK32), which the exe imports by ordinal (kept in each placeholder's error text): not ported, network play
// needs real sockets. The signatures are the contract for implementing them, as the callers use them: a socket is a
// number (-1 for none), an address a SockAddrIn, a buffer a Uint8Array; `0` means failure where a result can be 0.
export const accept: (s: number, addr: SockAddrIn, addrLen: Ref<number>) => number = unported('Ordinal_WSOCK32_1'); // network: not ported
export const bind: (s: number, addr: SockAddrIn, addrLen: number) => number = unported('Ordinal_WSOCK32_2'); // network: not ported; 0 when bound
export const closesocket: (s: number) => number = unported('Ordinal_WSOCK32_3'); // network: not ported
export const connect: (s: number, addr: SockAddrIn, addrLen: number) => number = unported('Ordinal_WSOCK32_4'); // network: not ported
export const getsockname: (s: number, addr: SockAddrIn, addrLen: Ref<number>) => number = unported('Ordinal_WSOCK32_6'); // network: not ported
export const inet_addr: (dottedQuad: string) => number = unported('Ordinal_WSOCK32_10'); // network: not ported
export const ioctlsocket: (s: number, command: number, arg: Ref<number>) => number = unported('Ordinal_WSOCK32_12'); // network: not ported; negative on failure
export const listen: (s: number, backlog: number) => number = unported('Ordinal_WSOCK32_13'); // network: not ported
export const recv: (s: number, buf: Uint8Array, len: number, flags: number) => number = unported('Ordinal_WSOCK32_16'); // network: not ported
// The sender goes to `from`. Non-blocking: a result <= 0 means "nothing has arrived".
export const recvfrom: (s: number, buf: Uint8Array, len: number, flags: number, from: SockAddrIn, fromLen: Ref<number>) => number = unported('Ordinal_WSOCK32_17'); // network: not ported
export const select: (nfds: number, read: unknown, write: unknown, except: unknown, timeout: unknown) => number = unported('Ordinal_WSOCK32_18'); // network: not ported
export const send: (s: number, buf: Uint8Array, len: number, flags: number) => number = unported('Ordinal_WSOCK32_19'); // network: not ported
// The count sent; the callers compare it with len or test it for > 0.
export const sendto: (s: number, buf: Uint8Array, len: number, flags: number, to: SockAddrIn, toLen: number) => number = unported('Ordinal_WSOCK32_20'); // network: not ported
export const socket: (family: number, type: number, protocol: number) => number = unported('Ordinal_WSOCK32_23'); // network: not ported; -1 on failure
// The name comes as a string or as the buffer gethostname filled.
export const gethostbyname: (name: string | Uint8Array) => HostEnt | 0 = unported('Ordinal_WSOCK32_52'); // network: not ported
export const gethostname: (buf: Uint8Array, len: number) => number = unported('Ordinal_WSOCK32_57'); // network: not ported; -1 on failure
export const WSAGetLastError: () => number = unported('Ordinal_WSOCK32_111'); // network: not ported
export const WSAStartup: (version: number, data: Uint8Array) => number = unported('Ordinal_WSOCK32_115'); // network: not ported; 0 when started, data[0..1] the version
export const WSACleanup: () => number = unported('Ordinal_WSOCK32_116'); // network: not ported
