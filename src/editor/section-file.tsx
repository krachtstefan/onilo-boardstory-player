import sampleUrl from "@/assets/abschnitte-beispiel.json?url&no-inline";
import { t } from "@/i18n";
import { DownloadIcon, FileUpIcon } from "lucide-react";

/*
 * The menu and the empty list both offer the import and the sample file. They put these props and
 * labels on a control of their own and only decide how it looks.
 */

/** Opens the file picker, or says why it can't yet. `StorySections` does the rest. */
export type ImportFile = {
  disabled: boolean;
  "aria-describedby": string;
  onClick: () => void;
};

export const importLabel = (
  <>
    <FileUpIcon />
    {t("editor.importFile")}
  </>
);

/** For a link. */
export const sampleFile = { href: sampleUrl, download: "abschnitte-beispiel.json" };

export const sampleLabel = (
  <>
    <DownloadIcon />
    {t("editor.importSample")}
  </>
);
