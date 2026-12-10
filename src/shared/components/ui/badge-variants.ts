import { cva } from 'class-variance-authority';

export const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-muted text-muted-foreground',
        destructive: 'border-transparent bg-destructive text-destructive-foreground',
        outline: 'text-foreground',
        success: 'border-transparent bg-[#D1FAE5] text-[#065F46]',
        warning: 'border-dashed border-[#B45309] bg-[#FFFBEB] text-[#78350F]',
        server: 'border border-[#1E3A5F] bg-white text-[#0F172A]',
        local: 'border border-dashed border-[#D6D1C2] bg-[#FFFBEB] text-[#78350F]',
      },
    },
    defaultVariants: { variant: 'default' },
  }
);
