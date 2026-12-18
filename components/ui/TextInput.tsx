import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  isFilled?: boolean;
}

export function TextInput({
  hasError = false,
  isFilled = false,
  className,
  ...props
}: TextInputProps) {
  return (
    <input
      {...props}
      className={cn(
        "w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#111111] placeholder:text-[#8C8C8C] transition-colors focus:outline-none",
        hasError
          ? "border-[#DC2626] ring-1 ring-[#DC2626]/20 focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/25"
          : isFilled
            ? "border-[#292929] focus:border-[#111111] focus:ring-2 focus:ring-[#111111]/15"
            : "border-[#D4D4D4] hover:border-[#737373] focus:border-[#111111] focus:ring-2 focus:ring-[#111111]/15",
        className,
      )}
    />
  );
}

interface TextAreaInputProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
  isFilled?: boolean;
}

export function TextAreaInput({
  hasError = false,
  isFilled = false,
  className,
  ...props
}: TextAreaInputProps) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#111111] placeholder:text-[#8C8C8C] transition-colors focus:outline-none",
        hasError
          ? "border-[#DC2626] ring-1 ring-[#DC2626]/20 focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/25"
          : isFilled
            ? "border-[#292929] focus:border-[#111111] focus:ring-2 focus:ring-[#111111]/15"
            : "border-[#D4D4D4] hover:border-[#737373] focus:border-[#111111] focus:ring-2 focus:ring-[#111111]/15",
        className,
      )}
    />
  );
}
