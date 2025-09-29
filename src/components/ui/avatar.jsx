import React from "react";
import { cn } from "@/lib/utils";

export const Avatar = ({ className, children }) => {
  return (
    <div className={cn("rounded-full bg-gray-200 overflow-hidden flex items-center justify-center", className)}>
      {children}
    </div>
  );
};

export const AvatarFallback = ({ children, className }) => {
  return (
    <div className={cn("w-full h-full flex items-center justify-center text-sm font-medium", className)}>
      {children}
    </div>
  );
};
