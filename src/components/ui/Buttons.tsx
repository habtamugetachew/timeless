import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'px-4 py-2 text-xs tracking-[0.18em]',
  md: 'px-6 py-3 text-xs tracking-[0.2em]',
  lg: 'px-8 py-4 text-xs sm:text-sm tracking-[0.22em]',
};

export const PrimaryButton: React.FC<ButtonProps> = ({
  children,
  size = 'md',
  fullWidth = false,
  className = '',
  ...props
}) => {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2.5 uppercase font-medium bg-[#D8B46A] text-[#100E0A] border border-[#D8B46A] transition-all duration-300 hover:bg-[#E8DDC6] hover:border-[#E8DDC6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B46A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100E0A] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

export const SecondaryButton: React.FC<ButtonProps> = ({
  children,
  size = 'md',
  fullWidth = false,
  className = '',
  ...props
}) => {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2.5 uppercase font-medium bg-transparent text-[#E8DDC6] border border-[#D8B46A]/45 transition-all duration-300 hover:border-[#D8B46A] hover:text-[#D8B46A] hover:bg-[#D8B46A]/8 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B46A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100E0A] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  );
};
