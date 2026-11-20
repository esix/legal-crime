// Game pictures: assets/PICS/*.webp (lossless WebP, pixel for pixel the original pictures, with transparency), decoded
// once at startup by the browser.
// The game asks for them by their original names ("Pics\MainMenu.bmp"); lookup ignores the folder,
// the extension and the letter case.
import { PICTURES } from "./asset_manifest.ts";

export interface Picture {
    width: number;
    height: number;
    image: ImageBitmap;
}

const pictures = new Map<string, Picture>();      // pictureKey -> decoded picture

/** Lookup key of a picture path: the file name without folder and extension, lower case. */
function pictureKey(path: string): string {
    const name = path.slice(Math.max(path.lastIndexOf("\\"), path.lastIndexOf("/")) + 1);
    const dot = name.lastIndexOf(".");
    return (dot < 0 ? name : name.slice(0, dot)).toLowerCase();
}

async function decodePicture(url: string): Promise<Picture> {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`pictures: ${url} -> HTTP ${resp.status}`);
    const image = await createImageBitmap(await resp.blob(), { colorSpaceConversion: "none" });
    return { width: image.width, height: image.height, image };
}

/** Fetches and decodes every picture (before the game starts). */
export async function preloadPictures(): Promise<void> {
    await Promise.all(PICTURES.map(async (file) => {
        pictures.set(pictureKey(file), await decodePicture("assets/" + file.split("/").map(encodeURIComponent).join("/")));
    }));
}

export function findPicture(path: string): Picture | undefined {
    return pictures.get(pictureKey(path));
}
