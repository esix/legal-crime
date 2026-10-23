// Game pictures: assets/PICS/*.png, decoded once at startup by the browser.
// The game asks for them by their original names ("Pics\MainMenu.bmp"); lookup ignores the folder,
// the extension and the letter case.
import { PICTURES, PICTURE_COLOR_KEYS } from './asset_manifest.js';

export interface Picture {
    width: number;
    height: number;
    rgba: Uint8ClampedArray;    // top-down rows, 4 bytes per pixel
    colorKey?: number;          // RGB565 colour key of a picture with transparent pixels
}

const pictures = new Map<string, Picture>();

function key(path: string): string {
    const name = path.slice(Math.max(path.lastIndexOf('\\'), path.lastIndexOf('/')) + 1);
    const dot = name.lastIndexOf('.');
    return (dot < 0 ? name : name.slice(0, dot)).toLowerCase();
}

async function decode(url: string): Promise<Picture> {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`pictures: ${url} -> HTTP ${resp.status}`);
    // Exact pixel values: no color management, no alpha premultiplication.
    const bitmap = await createImageBitmap(await resp.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    const { width, height } = bitmap;
    const ctx = new OffscreenCanvas(width, height).getContext('2d');
    if (!ctx) throw new Error('pictures: no 2D canvas context');
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    return { width, height, rgba: ctx.getImageData(0, 0, width, height).data };
}

export async function preloadPictures(): Promise<void> {
    await Promise.all(PICTURES.map(async (file) => {
        const pic = await decode('assets/' + file.split('/').map(encodeURIComponent).join('/'));
        const colorKey = (PICTURE_COLOR_KEYS as Record<string, number>)[file];
        if (colorKey !== undefined) pic.colorKey = colorKey;
        pictures.set(key(file), pic);
    }));
}

export function findPicture(path: string): Picture | undefined {
    return pictures.get(key(path));
}
