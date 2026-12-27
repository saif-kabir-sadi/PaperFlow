import {
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useMatches } from "react-router";
import { appName } from "@/app/config";
import { libraryRoute } from "@/app/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { SheetContent } from "@/components/ui/sheet";
import { ThemeMenu } from "@/features/appearance/theme-menu";

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerPath, setDrawerPath] = useState<string>();
  const { pathname } = useLocation();
  const match = useMatches().at(-1)?.handle;
  const pageTitle = typeof match === "string" ? match : libraryRoute.label;
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);
  const openedFrom = useRef(pathname);
  const drawerOpen = drawerPath === pathname;

  useEffect(() => {
    document.title = `${pageTitle} · ${appName}`;
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      main.current?.focus();
    }
  }, [pageTitle, pathname]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)");
    const hideDrawer = (event: MediaQueryListEvent) => {
      if (event.matches) setDrawerPath(undefined);
    };
    desktop.addEventListener("change", hideDrawer);
    return () => desktop.removeEventListener("change", hideDrawer);
  }, []);

  const SidebarIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div
      className="app-shell"
      data-sidebar={collapsed ? "collapsed" : "expanded"}
    >
      <a
        href="#main-content"
        className="sr-only z-[60] rounded-md bg-card p-3 text-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <aside id="desktop-sidebar" className="desktop-sidebar">
        <Sidebar collapsed={collapsed} />
      </aside>
      <div className="min-w-0">
        <header className="topbar flex h-18 items-center gap-3 border-b border-border bg-card px-4 sm:px-6">
          <Dialog.Root
            open={drawerOpen}
            onOpenChange={(open) => {
              if (open) openedFrom.current = pathname;
              setDrawerPath(open ? pathname : undefined);
            }}
          >
            <Dialog.Trigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open navigation"
                className="size-11 md:hidden"
              >
                <Menu aria-hidden="true" />
              </Button>
            </Dialog.Trigger>
            <SheetContent
              title="Navigation"
              onCloseAutoFocus={(event) => {
                if (
                  openedFrom.current !== pathname ||
                  window.matchMedia("(min-width: 48rem)").matches
                ) {
                  event.preventDefault();
                  main.current?.focus();
                  setDrawerPath(undefined);
                }
              }}
            >
              <Sidebar mobile onNavigate={() => setDrawerPath(undefined)} />
            </SheetContent>
          </Dialog.Root>
          <Button
            variant="ghost"
            size="icon"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            aria-controls="desktop-sidebar"
            onClick={() => setCollapsed((value) => !value)}
            className="hidden size-9 md:inline-flex"
          >
            <SidebarIcon aria-hidden="true" />
          </Button>
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-2.5 text-sm"
          >
            {pageTitle === libraryRoute.label ? (
              <span className="hidden text-muted-foreground sm:inline">
                Workspace
              </span>
            ) : (
              <Link
                to={libraryRoute.path}
                className="hidden rounded-sm text-muted-foreground hover:text-foreground sm:inline"
              >
                Library
              </Link>
            )}
            <ChevronRight
              className="hidden size-3.5 text-muted-foreground sm:block"
              aria-hidden="true"
            />
            <span aria-current="page" className="truncate font-medium">
              {pageTitle}
            </span>
          </nav>
          <div className="ml-auto">
            <ThemeMenu />
          </div>
        </header>
        <main
          ref={main}
          id="main-content"
          tabIndex={-1}
          className="workspace-content"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
