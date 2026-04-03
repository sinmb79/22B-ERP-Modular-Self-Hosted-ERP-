import type { HTMLAttributes, PropsWithChildren } from "react";

function joinClasses(...values: Array<string | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function Badge({
  className,
  children,
  ...props
}: PropsWithChildren<HTMLAttributes<HTMLSpanElement>>) {
  return (
    <span
      className={joinClasses(
        "inline-flex items-center rounded-full border border-border bg-surface-elevated px-3 py-1 text-xs font-medium text-foreground",
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
