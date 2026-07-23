"use client";

import { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  disabled,
  children,
  className = "",
  ...props
}: ButtonProps) {
  const baseClasses =
    "inline-flex items-center justify-center font-semibold rounded-2xl transition-all duration-200 active:scale-95 select-none min-h-[44px] min-w-[44px]";

  const variantClasses = {
    primary: "bg-brand-navy text-white hover:bg-brand-navy-light shadow-md hover:shadow-lg",
    secondary: "bg-brand-cyan text-white hover:bg-cyan-500 shadow-md hover:shadow-lg",
    ghost: "bg-white/10 text-brand-navy border-2 border-brand-navy hover:bg-brand-navy hover:text-white",
    danger: "bg-red-500 text-white hover:bg-red-600 shadow-md",
  };

  const sizeClasses = {
    sm: "px-4 py-2 text-sm",
    md: "px-6 py-3 text-base",
    lg: "px-8 py-4 text-lg",
  };

  const disabledClasses =
    disabled || isLoading ? "opacity-50 cursor-not-allowed active:scale-100" : "";

  return (
    <button
      disabled={disabled || isLoading}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${disabledClasses} ${className}`}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          処理中...
        </span>
      ) : (
        children
      )}
    </button>
  );
}
