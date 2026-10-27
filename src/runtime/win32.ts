// The Win32 / DirectX / WinMM / WinSock functions the original game imports, in one module. Each one is
// re-exported from the src/host module that implements it; imports without a host implementation are
// placeholders that throw when called.
import { unported } from './mem.ts';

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
export { Ordinal_WSOCK32_14 } from '../host/wsock.ts';
export { Ordinal_WSOCK32_15 } from '../host/wsock.ts';
export { Ordinal_WSOCK32_8 } from '../host/wsock.ts';
export { Ordinal_WSOCK32_9 } from '../host/wsock.ts';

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
export const Ordinal_WSOCK32_1 = unported('Ordinal_WSOCK32_1'); // deferred: network
export const Ordinal_WSOCK32_10 = unported('Ordinal_WSOCK32_10'); // deferred: network
export const Ordinal_WSOCK32_111 = unported('Ordinal_WSOCK32_111'); // deferred: network
export const Ordinal_WSOCK32_115 = unported('Ordinal_WSOCK32_115'); // deferred: network
export const Ordinal_WSOCK32_116 = unported('Ordinal_WSOCK32_116'); // deferred: network
export const Ordinal_WSOCK32_12 = unported('Ordinal_WSOCK32_12'); // deferred: network
export const Ordinal_WSOCK32_13 = unported('Ordinal_WSOCK32_13'); // deferred: network
export const Ordinal_WSOCK32_16 = unported('Ordinal_WSOCK32_16'); // deferred: network
export const Ordinal_WSOCK32_17 = unported('Ordinal_WSOCK32_17'); // deferred: network
export const Ordinal_WSOCK32_18 = unported('Ordinal_WSOCK32_18'); // deferred: network
export const Ordinal_WSOCK32_19 = unported('Ordinal_WSOCK32_19'); // deferred: network
export const Ordinal_WSOCK32_2 = unported('Ordinal_WSOCK32_2'); // deferred: network
export const Ordinal_WSOCK32_20 = unported('Ordinal_WSOCK32_20'); // deferred: network
export const Ordinal_WSOCK32_23 = unported('Ordinal_WSOCK32_23'); // deferred: network
export const Ordinal_WSOCK32_3 = unported('Ordinal_WSOCK32_3'); // deferred: network
export const Ordinal_WSOCK32_4 = unported('Ordinal_WSOCK32_4'); // deferred: network
export const Ordinal_WSOCK32_52 = unported('Ordinal_WSOCK32_52'); // deferred: network
export const Ordinal_WSOCK32_57 = unported('Ordinal_WSOCK32_57'); // deferred: network
export const Ordinal_WSOCK32_6 = unported('Ordinal_WSOCK32_6'); // deferred: network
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
