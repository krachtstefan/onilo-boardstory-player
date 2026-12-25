import type { Ref } from "react";

/** Invisible. Its `click()` opens the file picker. */
export function FileInput({
  ref,
  label,
  accept,
  onFile,
}: {
  ref: Ref<HTMLInputElement>;
  /** The label of the control that opens the picker. */
  label: string;
  accept: string;
  onFile: (file: File) => void;
}) {
  return (
    <input
      ref={ref}
      type="file"
      hidden
      accept={accept}
      aria-label={label}
      onChange={({ target }) => {
        const file = target.files?.[0];
        // Otherwise choosing the same file again after an error would do nothing.
        target.value = "";
        if (file) onFile(file);
      }}
    />
  );
}
