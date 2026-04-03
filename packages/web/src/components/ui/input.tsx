import type { InputHTMLAttributes } from "react";

function joinClasses(...values: Array<string | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={joinClasses(
        "w-full rounded-xl border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted focus:border-primary",
        className
      )}
      {...props}
    />
  );
}

