import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { t } from "@/i18n";
import { EllipsisIcon, Trash2Icon } from "lucide-react";
import { type Ref, useRef } from "react";
import { type ImportFile, importLabel, sampleFile, sampleLabel } from "./section-file";

/** What affects all sections at once. It sits in the line of the heading. */
export function SectionMenu({
  ref,
  describedBy,
  importFile,
  onRemoveAll,
}: {
  /** The button that opens the menu. */
  ref: Ref<HTMLButtonElement>;
  describedBy: string;
  importFile: ImportFile;
  /** Undefined while there is nothing to remove. */
  onRemoveAll: (() => void) | undefined;
}) {
  const box = useRef<HTMLDivElement>(null);
  return (
    // The button is taller than the heading. The margin keeps the line at the heading's height.
    <div ref={box} className="-my-2 flex">
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={ref}
          aria-label={t("editor.sectionMenu")}
          aria-describedby={describedBy}
          render={
            <Button variant="outline" size="icon">
              <EllipsisIcon />
            </Button>
          }
        />
        <DropdownMenuContent container={box} align="end">
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t("editor.import")}</DropdownMenuLabel>
            <DropdownMenuItem {...importFile}>{importLabel}</DropdownMenuItem>
            <DropdownMenuLinkItem {...sampleFile} closeOnClick>
              {sampleLabel}
            </DropdownMenuLinkItem>
          </DropdownMenuGroup>
          {onRemoveAll && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" aria-haspopup="dialog" onClick={onRemoveAll}>
                <Trash2Icon />
                {t("editor.removeAll")}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
