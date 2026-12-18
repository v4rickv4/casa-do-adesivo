import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface FieldWrapperProps {
  id?: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
  asFieldset?: boolean;
}

export function FieldWrapper({
  id,
  label,
  required = false,
  hint,
  error,
  children,
  className,
  asFieldset = false,
}: FieldWrapperProps) {
  const Container = asFieldset ? "fieldset" : "div";

  return (
    <Container
      id={asFieldset ? id : undefined}
      data-field={id}
      tabIndex={asFieldset ? -1 : undefined}
      className={cn("scroll-mt-8 space-y-2 focus:outline-none", className)}
    >
      {asFieldset ? (
        <legend className="block text-sm font-semibold text-[#111111]">
          <span>{label}</span>
          {required ? (
            <span className="ml-1 text-[#DC2626]" aria-hidden="true">
              *
            </span>
          ) : (
            <span className="ml-1.5 text-xs font-normal text-[#737373]">
              (opcional)
            </span>
          )}
        </legend>
      ) : (
        <label
          htmlFor={id}
          className="block text-sm font-semibold text-[#111111]"
        >
          <span>{label}</span>
          {required ? (
            <span className="ml-1 text-[#DC2626]" aria-hidden="true">
              *
            </span>
          ) : (
            <span className="ml-1.5 text-xs font-normal text-[#737373]">
              (opcional)
            </span>
          )}
        </label>
      )}

      {hint ? (
        <p className="text-xs leading-relaxed text-[#525252]">{hint}</p>
      ) : null}

      {children}

      {error ? (
        <p
          role="alert"
          className="flex items-center gap-1.5 text-xs font-medium text-[#DC2626]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </Container>
  );
}
