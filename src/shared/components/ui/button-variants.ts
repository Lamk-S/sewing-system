import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-lg text-[14px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2B4F7E]/30 disabled:opacity-50 disabled:pointer-events-none',
  {
    variants: {
      variant: {
        default: 'bg-[#1E3A5F] text-white hover:bg-[#2B4F7E] active:bg-[#0F2238] h-10 px-4',
        destructive: 'bg-[#7F1D1D] text-white hover:bg-[#991B1B] h-10 px-4',
        secondary: 'bg-[#F6F4EE] text-[#0F172A] border border-[#D6D1C2] hover:bg-[#EDE9E0] h-10 px-4',
        ghost: 'bg-transparent text-[#1E3A5F] hover:bg-[#F0F4F9] h-10 px-4',
        outline: 'bg-white text-[#1E3A5F] border border-[#D6D1C2] hover:bg-[#F6F4EE] hover:border-[#1E3A5F]/30 h-10 px-4',
        ticket: 'bg-[#1E3A5F] text-white hover:bg-[#2B4F7E] h-12 px-6 text-[16px]',
      },
      size: {
        default: '',
        sm: 'h-9 px-3 text-[13px]',
        lg: 'h-11 px-6 text-[15px]',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);
