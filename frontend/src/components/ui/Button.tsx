import type { ButtonHTMLAttributes } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "icon";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  children,
  className = "",
  ...props
}: ButtonProps) {
  const baseStyles = "button-base";

  const normalSizes = {
    sm: "min-h-10 px-3.5 py-2 text-sm",
    md: "min-h-11 px-5 py-2.5 text-sm",
    lg: "min-h-12 px-6 py-3 text-base",
  };

  const iconSizes = {
    sm: "h-9 w-9 text-sm",
    md: "h-10 w-10 text-base",
    lg: "h-11 w-11 text-lg",
  };

  const variants = {
    primary: "button-primary",
    secondary: "bg-purple-600 hover:bg-purple-700 text-white",
    outline: "button-outline",
    icon: "text-slate-600 hover:bg-rose-50 hover:text-primary dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-primary",
  };

  const currentSize = variant === "icon" ? iconSizes[size] : normalSizes[size];

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${currentSize} cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
