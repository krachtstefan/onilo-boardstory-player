import { cva } from "class-variance-authority";

const light = "bg-card raised-hover:bg-accent-strong";

/**
 * The look of everything a child can press: a face on a hard edge. Put `group/raised` on the button
 * or link and these classes on the face inside it. Pressing sinks the face. It stays down while
 * the control is on or has its popover open. The `raised-*` variants live in styles.css.
 */
export const raised = cva(
  "flex items-center justify-center border-2 border-primary shadow-key group-focus-visible/raised:outline-3 group-focus-visible/raised:outline-offset-4 group-focus-visible/raised:outline-ring group-data-disabled/raised:border-disabled-border group-data-disabled/raised:bg-transparent group-data-disabled/raised:text-disabled-icon group-data-disabled/raised:shadow-none",
  {
    variants: {
      shape: {
        // A sunken key fills the space its edge took, so nothing around it moves.
        key: "rounded-lg py-2.5 raised-down:-mb-1 raised-down:pt-3.5 raised-down:shadow-key-pressed raised-down:outline-offset-2 raised-on:bg-key-pressed",
        disc: "size-20 rounded-full raised-down:translate-y-1 raised-down:shadow-none",
      },
      tone: {
        default: `${light} text-primary`,
        primary: "bg-primary text-primary-foreground raised-hover:bg-primary-hover",
        submit: "bg-submit text-primary raised-hover:bg-submit-hover",
        record: `${light} text-record`,
        destructive: `${light} text-destructive`,
        stop: "border-4 border-record bg-card shadow-key-record",
      },
    },
    defaultVariants: { shape: "key", tone: "default" },
  },
);
