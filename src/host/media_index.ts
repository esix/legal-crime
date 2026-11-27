// Generated data (by a script that is not in the repo; keep it in step with assets/music and assets/video by hand): the
// game CD's table of contents and the two videos, for host/mm.ts (MCI cdaudio and MCIWnd) and host/media.ts.
//
// Music: the user's own copy of the Russian release of the game on CD, "Дон Капоне: Чикаго 1932". Track 1 is the data
// track (2048-byte sectors); tracks 2-14 are the music, in assets/music/trackNN.ogg: each track from its index 1 to the
// start of the next track (to the lead-out for track 14), read from the CD image's 44.1 kHz PCM and encoded by ffmpeg
// as Opus (libopus) at 64 kbit/s, stereo, 48 kHz. CD_TRACK_START is each track's TOC address (index 1) as a logical
// block address (CD frames of 1/75 s from MSF 00:02:00), the cumulative sector counts of the image's TOC; a track
// plays from its address up to the next track's (CD_LEADOUT after the last), which is also how long its .ogg is.
//
// Videos: WELCOME.AVI and FINAL.AVI from the same CD (Indeo 3 640x480 at 12 frames/s, PCM 22050 Hz mono), converted
// to H.264 (x264, CRF 23) + AAC-LC (64 kbit/s, mono, 22050 Hz) in MP4 at the same size and frame rate, with as many
// frames as the AVI's video stream (its empty chunks, which repeat the previous frame, became repeated frames). frames,
// rate and scale are that stream's header (strh dwLength, dwRate, dwScale): it lasts frames * scale / rate seconds,
// a little longer than the sound stream in both files.
//
// Neither is fetched at startup: host/media.ts loads a track or a video when it starts playing.

/** The number of tracks on the CD (MCI_STATUS_NUMBER_OF_TRACKS). */
export const CD_TRACK_COUNT = 14;
/** TOC address of tracks 1..CD_TRACK_COUNT (index 0 unused), in CD frames (1/75 s). */
export const CD_TRACK_START = [0, 0, 156090, 169340, 183764, 198428, 213736, 227545, 242148, 254581, 266565, 279038, 290054, 302749, 317128];
/** Whether tracks 1..CD_TRACK_COUNT are audio tracks (index 0 unused); track 1 is data. */
export const CD_TRACK_AUDIO = [false, false, true, true, true, true, true, true, true, true, true, true, true, true, true];
/** Address of the lead-out (the end of the last track), in CD frames. */
export const CD_LEADOUT = 330574;
/** CD frames per second. */
export const CD_FRAMES_PER_SECOND = 75;
/** The file of audio track n under assets/ (n = 2..CD_TRACK_COUNT). */
export function cdTrackFile(n: number): string {
    return "music/track" + String(n).padStart(2, "0") + ".ogg";
}

export interface VideoEntry {
    file: string;       // under assets/
    width: number;
    height: number;
    frames: number;     // video stream length (strh dwLength)
    rate: number;       // strh dwRate
    scale: number;      // strh dwScale: frames per second = rate / scale
}
/** The videos by lower-case file name, as the game opens them (CVideoPlayer.openVideoWindow). */
export const VIDEOS: Record<string, VideoEntry> = {
    "welcome.avi": { file: "video/welcome.mp4", width: 640, height: 480, frames: 841, rate: 12, scale: 1 },
    "final.avi": { file: "video/final.mp4", width: 640, height: 480, frames: 1483, rate: 12, scale: 1 },
};
