import { Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface OptionCardProps {
  label: string;
  selected: boolean;
  onSelect: () => void;
  mode: "single" | "multiple";
  compact?: boolean;
}

export function OptionCard({
  label,
  selected,
  onSelect,
  mode,
  compact = false,
}: OptionCardProps) {
  return (
    <button
      type="button"
      role={mode === "single" ? "radio" : "checkbox"}
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "group flex w-full items-center justify-between gap-3 rounded-xl border text-left transition-all duration-150 focus-ring-brand",
        compact ? "px-3.5 py-2.5" : "px-4 py-3",
        selected
          ? "border-[#111111] bg-[#111111] text-white shadow-sm"
          : "border-[#E0E0E0] bg-white text-[#111111] hover:border-[#292929] hover:bg-[#FAFAFA]",
      )}
    >
      <span className="text-sm font-medium leading-snug">{label}</span>
      <span
        aria-hidden="true"
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center border transition-colors",
          mode === "single" ? "rounded-full" : "rounded-md",
          selected
            ? "border-white bg-white text-[#111111]"
            : "border-[#A3A3A3] bg-transparent group-hover:border-[#292929]",
        )}
      >
        {selected ? <Check className="h-3.5 w-3.5 stroke-[2.75]" /> : null}
      </span>
    </button>
  );
}
