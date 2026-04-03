import type { HTMLAttributes, PropsWithChildren } from "react";

function joinClasses(...values: Array<string | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function Card({
  className,
  children,
  ...props
}: PropsWithChildren<HTMLAttributes<HTMLDivElement>>) {
  return (
    <div
      className={joinClasses(
        "rounded-2xl border border-border bg-surface p-6 shadow-shell",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

