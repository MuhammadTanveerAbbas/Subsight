import { ChevronLeft } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface SidebarToggleProps {
  isOpen: boolean | undefined;
  setIsOpen?: () => void;
  withLabel?: boolean;
}

export function SidebarToggle({ isOpen, setIsOpen, withLabel = false }: SidebarToggleProps) {
  const label = isOpen ? "Collapse sidebar" : "Expand sidebar";

  return (
    <Button
      onClick={() => setIsOpen?.()}
      variant="ghost"
      aria-label={label}
      className={cn(
        "h-9 text-[13px] hover:bg-muted hover:text-foreground",
        withLabel ? "w-full justify-start" : "w-8 justify-center"
      )}
    >
      <ChevronLeft
        className={cn(
          "h-4 w-4 shrink-0 transition-transform ease-in-out duration-300",
          isOpen === false ? "rotate-180" : "rotate-0",
          withLabel ? "mr-3" : ""
        )}
      />
      {withLabel && <span className="truncate">{isOpen ? "Collapse" : "Expand"}</span>}
    </Button>
  );
}
