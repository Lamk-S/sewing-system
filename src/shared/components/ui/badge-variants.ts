import { cva } from "class-variance-authority"

export const badgeVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground border-transparent hover:bg-primary/90",
        secondary: "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200",
        success: "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200/80",
        warning: "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200/80",
        danger: "bg-red-100 text-red-800 border-red-200 hover:bg-red-200/80",
        destructive: "bg-red-100 text-red-800 border-red-200 hover:bg-red-200/80",
        offline: "bg-amber-50 text-amber-800 border-amber-200",
        outline: "text-foreground border-slate-300 hover:bg-slate-50",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)
