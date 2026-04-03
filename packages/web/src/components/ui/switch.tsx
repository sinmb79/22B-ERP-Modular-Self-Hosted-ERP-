import type { ButtonHTMLAttributes } from "react";

function joinClasses(...values: Array<string | undefined | false>): string {
  return values.filter(Boolean).join(" ");
}

interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  checked: boolean;
}

export function Switch({ checked, className, ...props }: SwitchProps) {
  return (
    <button
      aria-pressed={checked}
      className={joinClasses(
        "relative inline-flex h-7 w-12 items-center rounded-full border border-border transition",
        checked ? "bg-primary" : "bg-surface-elevated",
        className
      )}
      {...props}
    >
      <span
        className={joinClasses(
          "inline-block h-5 w-5 rounded-full bg-white transition",
          checked ? "translate-x-6" : "translate-x-1"
        )}
      />
    </button>
  );
}

