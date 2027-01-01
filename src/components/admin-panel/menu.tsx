"use client";

import { Ellipsis, LogOut } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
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
            "w-full h-9 mb-0.5 text-[13px] hover:bg-muted hover:text-foreground",
            mini ? "justify-center px-0" : "justify-start"
          )}
        >
          <span className={cn("flex shrink-0", mini ? "" : "mr-3")}>
            <Icon size={17} className={color} />
          </span>
          {!mini && <p className="max-w-[190px] truncate">{label}</p>}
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
        <ScrollArea className="min-h-0 flex-1 [&>div>div[style]]:!block">
          <nav className="mt-3" aria-label="Main navigation">
            <ul className="flex flex-col items-start space-y-0.5 px-2">
              {groups.map(({ label, items }, index) => (
                <li
                  className={cn("w-full", index > 0 && label ? "pt-4" : "")}
                  key={label}
                >
                  {isOpen && label ? (
                    <p className="text-[11px] font-medium text-muted-foreground px-3 pb-1.5 max-w-[248px] truncate">
                      {label}
                    </p>
                  ) : mini && label ? (
                    <Tooltip delayDuration={100}>
                      <TooltipTrigger className="w-full pb-1" aria-label={label}>
                        <div className="w-full flex justify-center items-center">
                          <Ellipsis className="h-4 w-4" />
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
        </ScrollArea>

        {/* Account block stays visible, the menu above it scrolls. */}
        <div className="mt-2 border-t px-2 pb-0.5 pt-3">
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
    </TooltipProvider>
  );
}
