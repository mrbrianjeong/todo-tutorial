"use client"

import { COLORS, type ColorId } from "@/lib/todo"
import { cn } from "@/lib/utils"

export function ColorPicker({
  value,
  onChange,
  size = "md",
}: {
  value: ColorId
  onChange: (c: ColorId) => void
  size?: "sm" | "md"
}) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="색상">
      {COLORS.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={value === c.id}
          aria-label={c.label}
          title={c.label}
          onClick={() => onChange(c.id)}
          className={cn(
            "rounded-full border-2 border-transparent transition-transform hover:scale-110",
            size === "sm" ? "size-4" : "size-6",
            c.dot,
            value === c.id && "border-foreground"
          )}
        />
      ))}
    </div>
  )
}
