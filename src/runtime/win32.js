// The Win32 / DirectX / WinMM / WinSock functions the original game imports, in one module. Each one is
// re-exported from the src/host module that implements it; imports without a host implementation are
// placeholders that throw when called.
import { unported } from './mem.js';

export { DirectDrawCreate } from '../host/ddraw.js';
export { Beep } from '../host/dsound.js';
export { DirectSoundCreate } from '../host/dsound.js';
export { CloseHandle } from '../host/files.js';
export { FindClose } from '../host/files.js';
export { FindFirstFileA } from '../host/files.js';
export { FindNextFileA } from '../host/files.js';
export { CreateCompatibleDC } from '../host/gdi.js';
export { CreateFontA } from '../host/gdi.js';
export { CreatePalette } from '../host/gdi.js';
export { CreatePen } from '../host/gdi.js';
export { CreateSolidBrush } from '../host/gdi.js';
export { DeleteDC } from '../host/gdi.js';
export { DeleteObject } from '../host/gdi.js';
export { FillRect } from '../host/gdi.js';
export { FrameRect } from '../host/gdi.js';
export { GetNearestPaletteIndex } from '../host/gdi.js';
export { GetObjectA } from '../host/gdi.js';
export { GetPixel } from '../host/gdi.js';
export { GetStockObject } from '../host/gdi.js';
export { GetTextExtentPoint32A } from '../host/gdi.js';
export { LineTo } from '../host/gdi.js';
export { MoveToEx } from '../host/gdi.js';
export { SelectObject } from '../host/gdi.js';
export { SetBkMode } from '../host/gdi.js';
export { SetPixel } from '../host/gdi.js';
export { SetTextAlign } from '../host/gdi.js';
export { SetTextColor } from '../host/gdi.js';
export { StretchBlt } from '../host/gdi.js';
export { StretchDIBits } from '../host/gdi.js';
export { TextOutA } from '../host/gdi.js';
export { CreateMutexA } from '../host/kernel32.js';
export { GetCurrentThread } from '../host/kernel32.js';
export { GetLastError } from '../host/kernel32.js';
export { GetTickCount } from '../host/kernel32.js';
export { GlobalAlloc } from '../host/kernel32.js';
export { GlobalFree } from '../host/kernel32.js';
export { GlobalHandle } from '../host/kernel32.js';
export { GlobalLock } from '../host/kernel32.js';
export { GlobalUnlock } from '../host/kernel32.js';
export { InterlockedExchange } from '../host/kernel32.js';
export { OutputDebugStringA } from '../host/kernel32.js';
export { ReleaseMutex } from '../host/kernel32.js';
export { SetThreadPriority } from '../host/kernel32.js';
export { Sleep } from '../host/kernel32.js';
export { WaitForSingleObject } from '../host/kernel32.js';
export { timeBeginPeriod } from '../host/kernel32.js';
export { timeEndPeriod } from '../host/kernel32.js';
export { timeKillEvent } from '../host/kernel32.js';
export { timeSetEvent } from '../host/kernel32.js';
export { GetWindowRect } from '../host/mm.js';
export { MCIWndCreateA } from '../host/mm.js';
export { MoveWindow } from '../host/mm.js';
export { mciSendCommandA } from '../host/mm.js';
export { mmioAdvance } from '../host/mm.js';
export { mmioAscend } from '../host/mm.js';
export { mmioClose } from '../host/mm.js';
export { mmioDescend } from '../host/mm.js';
export { mmioGetInfo } from '../host/mm.js';
export { mmioOpenA } from '../host/mm.js';
export { mmioRead } from '../host/mm.js';
export { mmioSeek } from '../host/mm.js';
export { mmioSetInfo } from '../host/mm.js';
export { RegOpenKeyA } from '../host/registry.js';
export { RegQueryValueExA } from '../host/registry.js';
export { CreateWindowExA } from '../host/user32.js';
export { DefWindowProcA } from '../host/user32.js';
export { DestroyWindow } from '../host/user32.js';
export { DispatchMessageA } from '../host/user32.js';
export { GetCursorPos } from '../host/user32.js';
export { GetKeyState } from '../host/user32.js';
export { GetMessageA } from '../host/user32.js';
export { GetSystemMetrics } from '../host/user32.js';
export { KillTimer } from '../host/user32.js';
export { LoadCursorA } from '../host/user32.js';
export { LoadIconA } from '../host/user32.js';
export { MessageBoxA } from '../host/user32.js';
export { PostMessageA } from '../host/user32.js';
export { PostQuitMessage } from '../host/user32.js';
export { RegisterClassA } from '../host/user32.js';
export { SendMessageA } from '../host/user32.js';
export { SetCursor } from '../host/user32.js';
export { SetTimer } from '../host/user32.js';
export { ShowWindow } from '../host/user32.js';
export { TranslateMessage } from '../host/user32.js';
export { UpdateWindow } from '../host/user32.js';
export { Ordinal_WSOCK32_14 } from '../host/wsock.js';
export { Ordinal_WSOCK32_15 } from '../host/wsock.js';
export { Ordinal_WSOCK32_8 } from '../host/wsock.js';
export { Ordinal_WSOCK32_9 } from '../host/wsock.js';

export const CreateSemaphoreA = unported('CreateSemaphoreA'); // CRT-internal: crt.js implements the effect directly
export const CreateThread = unported('CreateThread'); // CRT-internal: crt.js implements the effect directly
export const DeleteCriticalSection = unported('DeleteCriticalSection'); // CRT-internal: crt.js implements the effect directly
export const DeleteFileA = unported('DeleteFileA'); // CRT-internal: crt.js implements the effect directly
export const EnterCriticalSection = unported('EnterCriticalSection'); // CRT-internal: crt.js implements the effect directly
export const ExitProcess = unported('ExitProcess'); // CRT-internal: crt.js implements the effect directly
export const ExitThread = unported('ExitThread'); // CRT-internal: crt.js implements the effect directly
export const FindResourceA = unported('FindResourceA'); // dead code
export const FreeEnvironmentStringsA = unported('FreeEnvironmentStringsA'); // CRT-internal: crt.js implements the effect directly
export const GetCommandLineA = unported('GetCommandLineA'); // CRT-internal: crt.js implements the effect directly
export const GetCurrentThreadId = unported('GetCurrentThreadId'); // CRT-internal: crt.js implements the effect directly
export const GetEnvironmentStrings = unported('GetEnvironmentStrings'); // CRT-internal: crt.js implements the effect directly
export const GetFileSize = unported('GetFileSize'); // dead code
export const GetFileType = unported('GetFileType'); // CRT-internal: crt.js implements the effect directly
export const GetModuleFileNameA = unported('GetModuleFileNameA'); // CRT-internal: crt.js implements the effect directly
export const GetModuleHandleA = unported('GetModuleHandleA'); // CRT-internal: crt.js implements the effect directly
export const GetPrivateProfileStringA = unported('GetPrivateProfileStringA'); // CRT-internal: crt.js implements the effect directly
export const GetStdHandle = unported('GetStdHandle'); // CRT-internal: crt.js implements the effect directly
export const GetSystemDirectoryA = unported('GetSystemDirectoryA'); // CRT-internal: crt.js implements the effect directly
export const GetVersion = unported('GetVersion'); // CRT-internal: crt.js implements the effect directly
export const InitializeCriticalSection = unported('InitializeCriticalSection'); // CRT-internal: crt.js implements the effect directly
export const LeaveCriticalSection = unported('LeaveCriticalSection'); // CRT-internal: crt.js implements the effect directly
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
export const RaiseException = unported('RaiseException'); // CRT-internal: crt.js implements the effect directly
export const ReleaseSemaphore = unported('ReleaseSemaphore'); // CRT-internal: crt.js implements the effect directly
export const ResumeThread = unported('ResumeThread'); // CRT-internal: crt.js implements the effect directly
export const RtlUnwind = unported('RtlUnwind'); // CRT-internal: crt.js implements the effect directly
export const SetConsoleCtrlHandler = unported('SetConsoleCtrlHandler'); // CRT-internal: crt.js implements the effect directly
export const SetFilePointer = unported('SetFilePointer'); // CRT-internal: crt.js implements the effect directly
export const SetHandleCount = unported('SetHandleCount'); // CRT-internal: crt.js implements the effect directly
export const SetUnhandledExceptionFilter = unported('SetUnhandledExceptionFilter'); // CRT-internal: crt.js implements the effect directly
export const UnhandledExceptionFilter = unported('UnhandledExceptionFilter'); // CRT-internal: crt.js implements the effect directly
export const VirtualAlloc = unported('VirtualAlloc'); // CRT-internal: crt.js implements the effect directly
export const VirtualFree = unported('VirtualFree'); // CRT-internal: crt.js implements the effect directly
export const WriteFile = unported('WriteFile'); // CRT-internal: crt.js implements the effect directly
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
