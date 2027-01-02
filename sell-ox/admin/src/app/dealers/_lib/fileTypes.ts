import {
  DEALER_FILE_CONTENT_TYPES,
  DEALER_FILE_MAX_BYTES,
  type CreateDealerFileBody,
} from '@sellox/contracts';

type ContentType = CreateDealerFileBody['contentType'];

const BY_EXTENSION: Record<string, ContentType> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  csv: 'text/csv',
  txt: 'text/plain',
  zip: 'application/zip',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ods: 'application/vnd.oasis.opendocument.spreadsheet',
  mp4: 'video/mp4',
};

export const FILE_ACCEPT = Object.keys(BY_EXTENSION)
  .map((extension) => `.${extension}`)
  .join(',');

/**
 * The extension wins over what the browser says: Windows reports CSV as Excel and ZIP as
 * `application/x-zip-compressed`, and phones often report nothing.
 */
export function fileContentType(file: { readonly name: string; readonly type: string }): ContentType | null {
  const extension = /\.([a-z0-9]+)$/i.exec(file.name)?.[1]?.toLowerCase();
  if (extension) {
    return BY_EXTENSION[extension] ?? null;
  }
  return DEALER_FILE_CONTENT_TYPES.find((type) => type === file.type) ?? null;
}

export function checkFile(file: {
  readonly name: string;
  readonly type: string;
  readonly size: number;
}): { readonly contentType: ContentType } | { readonly error: string } {
  const contentType = fileContentType(file);
  if (!contentType) {
    return { error: 'This kind of file cannot be added. Use a photo, PDF, Excel, Word, CSV, ZIP or MP4.' };
  }
  if (file.size === 0) {
    return { error: 'This file is empty.' };
  }
  if (file.size > DEALER_FILE_MAX_BYTES) {
    return {
      error: `This file is ${formatBytes(file.size)}. The limit is ${formatBytes(DEALER_FILE_MAX_BYTES)}.`,
    };
  }
  return { contentType };
}

/** Keeps the extension when a very long name has to be cut. */
export function fitFileName(name: string, max = 200): string {
  if (name.length <= max) {
    return name;
  }
  const dot = name.lastIndexOf('.');
  const extension = dot > 0 && name.length - dot <= 10 ? name.slice(dot) : '';
  return name.slice(0, max - extension.length) + extension;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`;
}
