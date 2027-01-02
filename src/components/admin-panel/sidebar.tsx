"use client";

import Image from "next/image";
import Link from "next/link";

import {
  Menu,
  type SidebarGroup,
  type SidebarItem
} from "@/components/admin-panel/menu";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/hooks/use-sidebar";
import { useStore } from "@/hooks/use-store";
import { cn } from "@/lib/utils";

interface SidebarProps {
  groups: SidebarGroup[];
  bottomItems: SidebarItem[];
  active: string;
  onNavigate: (id: string) => void;
  onSignOut: () => void;
}

export function Sidebar({
  groups,
  bottomItems,
  active,
  onNavigate,
  onSignOut
}: SidebarProps) {
  const sidebar = useStore(useSidebar, (x) => x);
  if (!sidebar) return null;
  const { isOpen, toggleOpen, getOpenState, setIsHover, settings } = sidebar;

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 z-30 h-screen hidden lg:flex flex-col border-r bg-background transition-[width] ease-in-out duration-300",
        !getOpenState() ? "w-[72px]" : "w-60",
        settings.disabled && "hidden"
      )}
    >
      {/* Same height as the dashboard topbar, so the two rules meet. */}
      <div className="flex h-16 shrink-0 items-center border-b px-3">
        <Button
          className={cn(
            "text-foreground hover:no-underline",
            !getOpenState() ? "justify-center px-0" : "justify-start px-2"
          )}
          variant="link"
          asChild
        >
          <Link href="/dashboard" className="flex items-center gap-2" aria-label="Subsight dashboard">
            <Image
              src="/images/logo.png"
              alt=""
              width={26}
              height={26}
              className="rounded-md"
              loading="eager"
            />
            <h1
              className={cn(
                "font-bold text-lg whitespace-nowrap transition-[transform,opacity,display] ease-in-out duration-300",
                !getOpenState()
                  ? "-translate-x-96 opacity-0 hidden"
                  : "translate-x-0 opacity-100"
              )}
            >
              Subsight
            </h1>
          </Link>
        </Button>
      </div>

      <div
        onMouseEnter={() => setIsHover(true)}
        onMouseLeave={() => setIsHover(false)}
        className="relative flex min-h-0 flex-1 flex-col px-3 pb-4 pt-3"
      >
        <Menu
          isOpen={getOpenState()}
          groups={groups}
          bottomItems={bottomItems}
          active={active}
          onNavigate={onNavigate}
          onToggleSidebar={toggleOpen}
          onSignOut={onSignOut}
        />
      </div>
    </aside>
  );
}
