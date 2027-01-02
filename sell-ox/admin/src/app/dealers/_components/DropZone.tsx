'use client';

import { useState } from 'react';

export function DropZone({
  label,
  hint,
  accept,
  multiple = false,
  disabled = false,
  onFiles,
}: {
  readonly label: string;
  readonly hint: string;
  readonly accept: string;
  readonly multiple?: boolean;
  readonly disabled?: boolean;
  readonly onFiles: (files: readonly File[]) => void;
}) {
  const [over, setOver] = useState(false);
  const take = (files: FileList | null) => {
    const chosen = Array.from(files ?? []);
    if (chosen.length > 0 && !disabled) {
      onFiles(multiple ? chosen : chosen.slice(0, 1));
    }
  };
  return (
    <label
      className="dl-drop"
      data-over={over}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        take(event.dataTransfer.files);
      }}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => {
          take(event.target.files);
          // Choosing the same file again has to count as a change.
          event.target.value = '';
        }}
      />
      <span className="dl-button">{label}</span>
      <span className="dl-drop-hint">{hint}</span>
    </label>
  );
}
