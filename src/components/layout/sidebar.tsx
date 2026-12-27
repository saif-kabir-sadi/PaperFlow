import { Layers2 } from "lucide-react";
import { Dialog } from "radix-ui";
import { Link, NavLink } from "react-router";
import { appName } from "@/app/config";
import { appearanceRoute, libraryRoute } from "@/app/navigation";
import { cn } from "@/lib/utils";

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link
      to="/"
      onClick={onNavigate}
      aria-label={`${appName} library`}
      className="sidebar-brand flex min-h-11 items-center gap-3 rounded-md px-2.5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground shadow-brand">
        <Layers2 className="size-[18px]" aria-hidden="true" />
      </span>
      <span className="sidebar-label truncate text-[17px] font-semibold tracking-tight">
        {appName}
      </span>
    </Link>
  );
}

function SidebarLink({
  route,
  mobile,
  collapsed,
}: {
  route: typeof libraryRoute | typeof appearanceRoute;
  mobile: boolean;
  collapsed: boolean;
}) {
  const { path, label, icon: Icon } = route;
  const link = (
    <NavLink
      to={path}
      end
      aria-label={label}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          "sidebar-link flex min-h-11 items-center gap-3 rounded-md px-3.5 text-sm font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
          isActive
            ? "bg-brand-subtle text-brand"
            : "text-muted-foreground hover:bg-accent hover:text-foreground",
        )
      }
    >
      <Icon className="size-[18px] shrink-0" aria-hidden="true" />
      <span className="sidebar-label truncate">{label}</span>
    </NavLink>
  );

  return mobile ? <Dialog.Close asChild>{link}</Dialog.Close> : link;
}

export function Sidebar({
  mobile = false,
  collapsed = false,
  onNavigate,
}: {
  mobile?: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex min-h-full min-w-0 flex-1 flex-col">
      <div
        className={cn(
          "flex h-18 shrink-0 items-center px-3",
          mobile && "pr-16",
        )}
      >
        <Brand onNavigate={onNavigate} />
      </div>
      <nav
        aria-label="Main navigation"
        className="flex flex-1 flex-col px-3 pt-4 pb-4"
      >
        <SidebarLink
          route={libraryRoute}
          mobile={mobile}
          collapsed={collapsed}
        />
        <div className="mt-auto border-t border-border pt-3">
          <SidebarLink
            route={appearanceRoute}
            mobile={mobile}
            collapsed={collapsed}
          />
        </div>
      </nav>
    </div>
  );
}
