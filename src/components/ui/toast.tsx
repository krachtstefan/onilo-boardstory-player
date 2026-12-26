import { Toast } from "@base-ui/react/toast";
import { CircleCheckIcon } from "lucide-react";
import { useRef } from "react";

export const createToastManager = Toast.createToastManager;

/** Keep the live region inside the fullscreen element. Only its contents are visible there. */
export function Toaster({
  manager,
  className,
  label,
  large = false,
}: {
  manager: ReturnType<typeof createToastManager>;
  className: string;
  label: string;
  /** The children's text size. */
  large?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  return (
    <div ref={container} className={className}>
      <Toast.Provider toastManager={manager}>
        <Toast.Portal container={container}>
          <Toast.Viewport aria-label={label} className="pointer-events-none">
            <Messages large={large} />
          </Toast.Viewport>
        </Toast.Portal>
      </Toast.Provider>
    </div>
  );
}

function Messages({ large }: { large: boolean }) {
  const { toasts } = Toast.useToastManager();
  return toasts.map((toast) => (
    <Toast.Root
      key={toast.id}
      toast={toast}
      tabIndex={-1}
      data-slot="toast"
      className="flex items-center gap-2 rounded-lg border bg-card px-4 py-2.5 text-foreground shadow-dialog transition-[opacity,translate] duration-200 data-ending-style:opacity-0 data-starting-style:translate-y-6 data-starting-style:opacity-0 motion-reduce:transition-none"
    >
      <CircleCheckIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
      <Toast.Title className={large ? "type-control" : "type-small-strong"}>
        {toast.title}
      </Toast.Title>
    </Toast.Root>
  ));
}
