"use client";

import { Ellipsis, LogOut } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SidebarToggle } from "@/components/admin-panel/sidebar-toggle";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider
} from "@/components/ui/tooltip";

export type SidebarItem = {
  id: string;
  label: string;
  Icon: React.ElementType;
  color?: string;
};

export type SidebarGroup = {
  label: string;
  items: SidebarItem[];
};

interface MenuProps {
  isOpen: boolean | undefined;
  groups: SidebarGroup[];
  bottomItems: SidebarItem[];
  active: string;
  onNavigate: (id: string) => void;
  onToggleSidebar: () => void;
  onSignOut: () => void;
}

function MenuRow({
  item,
  isOpen,
  active,
  onNavigate
}: {
  item: SidebarItem;
  isOpen: boolean | undefined;
  active: string;
  onNavigate: (id: string) => void;
}) {
  const { id, label, Icon, color } = item;
  const mini = isOpen === false;

  return (
    <Tooltip delayDuration={100}>
      <TooltipTrigger asChild>
        <Button
          onClick={() => onNavigate(id)}
          variant={active === id ? "secondary" : "ghost"}
          aria-current={active === id ? "page" : undefined}
          className={cn(
            "w-full h-8.5 mb-0.5 text-[13px] rounded-md transition-colors hover:bg-muted/80 hover:text-foreground",
            active === id && "bg-accent text-accent-foreground font-medium shadow-[inset_0_0_0_1px_hsl(var(--border))]",
            mini ? "justify-center px-0" : "justify-start px-2.5"
          )}
        >
          <span className={cn("flex shrink-0", mini ? "" : "mr-2.5")}>
            <Icon
              size={16}
              strokeWidth={1.65}
              className={cn(active === id ? "text-current" : color || "text-muted-foreground")}
            />
          </span>
          {!mini && <p className="max-w-[160px] truncate">{label}</p>}
        </Button>
      </TooltipTrigger>
      {mini && <TooltipContent side="right">{label}</TooltipContent>}
    </Tooltip>
  );
}

export function Menu({
  isOpen,
  groups,
  bottomItems,
  active,
  onNavigate,
  onToggleSidebar,
  onSignOut
}: MenuProps) {
  const mini = isOpen === false;

  return (
    <TooltipProvider disableHoverableContent>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          <nav className="mt-1" aria-label="Main navigation">
            <ul className="flex flex-col items-start space-y-0.5 px-1">
              {groups.map(({ label, items }, index) => (
                <li
                  className={cn("w-full", index > 0 && label ? "pt-3.5" : "")}
                  key={label}
                >
                  {isOpen && label ? (
                    <p className="text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground/80 px-2.5 pb-1.5 max-w-[200px] truncate">
                      {label}
                    </p>
                  ) : mini && label ? (
                    <Tooltip delayDuration={100}>
                      <TooltipTrigger className="w-full pb-1" aria-label={label}>
                        <div className="w-full flex justify-center items-center">
                          <Ellipsis className="h-4 w-4 text-muted-foreground" />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="right">
                        <p>{label}</p>
                      </TooltipContent>
                    </Tooltip>
                  ) : null}
                  {items.map((item) => (
                    <MenuRow
                      key={item.id}
                      item={item}
                      isOpen={isOpen}
                      active={active}
                      onNavigate={onNavigate}
                    />
                  ))}
                </li>
              ))}
            </ul>
          </nav>

          {/* Account block scrolls with the rest of the sidebar */}
          <div className="mt-3 border-t px-1 pb-2 pt-2.5">
            {bottomItems.map((item) => (
              <MenuRow
                key={item.id}
                item={item}
                isOpen={isOpen}
                active={active}
                onNavigate={onNavigate}
              />
            ))}
            <div className="mt-1">
              <SidebarToggle isOpen={isOpen} setIsOpen={onToggleSidebar} withLabel={!mini} />
            </div>
            <Tooltip delayDuration={100}>
              <TooltipTrigger asChild>
                <Button
                  onClick={onSignOut}
                  variant="outline"
                  className="w-full h-9 mt-2 text-[13px]"
                  aria-label="Sign out"
                >
                  <span className={cn("flex shrink-0", mini ? "" : "mr-3")}>
                    <LogOut size={16} />
                  </span>
                  {!mini && <p className="whitespace-nowrap">Sign out</p>}
                </Button>
              </TooltipTrigger>
              {mini && <TooltipContent side="right">Sign out</TooltipContent>}
            </Tooltip>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
