import { useRef } from "react";
import { UPLOAD_ACCEPT } from "../lib/fileTypes";
import { primaryButtonSmall } from "./ui";

/** Opens the file picker and hands the chosen file to the parent. */
export default function UploadButton({
  busy,
  onFile,
}: {
  busy: boolean;
  onFile: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={input}
        type="file"
        accept={UPLOAD_ACCEPT}
        aria-label="Choose a file to upload"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ""; // lets the same file be picked again later
          if (file) onFile(file);
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className={primaryButtonSmall}
      >
        <span aria-hidden="true" className="text-base leading-none">
          +
        </span>
        {busy ? "Uploading…" : "Upload"}
      </button>
    </>
  );
}
