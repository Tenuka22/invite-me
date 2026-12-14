import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Teach tailwind-merge the design-system scales (globals.css). Without this it reads `text-caption`
// or `text-title` as colours and drops either the size or the real text colour.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["caption", "label", "body", "lead", "title", "heading", "display", "display-lg"],
      shadow: ["overlay", "sheet"],
      radius: ["sm", "md", "lg", "xl"],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
