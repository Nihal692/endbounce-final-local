import * as React from "react";
import { cn } from "@/lib/utils";

export const TooltipProvider = ({ children }) => <>{children}</>;

export const Tooltip = ({ children }) => <>{children}</>;

export const TooltipTrigger = ({ children, className }) => (
  <div className={cn("relative group", className)}>
    {children}
  </div>
);

export const TooltipContent = ({ children, className }) => (
  <div className={cn(
    "absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-3 py-2 rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-50",
    className
  )}>
    {children}
  </div>
);
