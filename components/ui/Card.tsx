import { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function Card({ children, className = "", onClick }: CardProps) {
  const clickable = !!onClick;
  return (
    <div
      onClick={onClick}
      className={`rounded-3xl bg-white p-5 shadow-md ${
        clickable ? "cursor-pointer transition-all duration-200 hover:shadow-lg active:scale-98" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}
