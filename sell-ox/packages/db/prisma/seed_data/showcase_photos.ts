/**
 * Real photos for the staging showcase listings, with their licence credits.
 *
 * The images were published once by `workers/scripts/publishShowcasePhotos.ts`;
 * `showcase_photos.json` records where they live, so reseeding keeps them.
 */
import { existsSync, readFileSync } from 'node:fs';

export interface ShowcasePhoto {
  readonly key: string;
  readonly sort: number;
  readonly urlThumb: string;
  readonly urlCard: string;
  readonly urlFull: string;
  readonly width: number;
  readonly height: number;
  readonly sizeBytes: number;
  /** Signed 64-bit pHash as a decimal string (JSON numbers would lose precision). */
  readonly phash: string;
  readonly blurhash: string;
  readonly credit: {
    readonly title: string;
    readonly author: string;
    readonly license: string;
    readonly licenseUrl: string;
    readonly source: string;
    /** What we changed, as CC BY and CC BY-SA require. */
    readonly changes: string;
  };
}

export function showcasePhotoKey(key: string, sort: number): string {
  return `${key}:${String(sort)}`;
}

export function loadShowcasePhotos(): ReadonlyMap<string, ShowcasePhoto> {
  const file = new URL('./showcase_photos.json', import.meta.url);
  if (!existsSync(file)) return new Map();
  const photos = JSON.parse(readFileSync(file, 'utf8')) as ShowcasePhoto[];
  return new Map(photos.map((photo) => [showcasePhotoKey(photo.key, photo.sort), photo]));
}
