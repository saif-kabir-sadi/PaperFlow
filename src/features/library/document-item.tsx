import {
  Download,
  Ellipsis,
  ExternalLink,
  FileText,
  Pencil,
  RotateCcw,
  Star,
  Trash2,
} from "lucide-react";
import { ContextMenu, DropdownMenu } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { readerRoute } from "@/app/navigation";
import { Button } from "@/components/ui/button";
import { DropdownMenuContent } from "@/components/ui/dropdown-menu";
import { documentName } from "@/features/library/document-view";
import { libraryDb, type DocumentRecord } from "@/lib/database/library-db";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/lib/storage/format-bytes";

export type DocumentAction =
  | "open"
  | "download"
  | "rename"
  | "favorite"
  | "unfavorite"
  | "trash"
  | "restore"
  | "delete";

const actions = {
  open: { label: "Open PDF", icon: ExternalLink },
  download: { label: "Download original", icon: Download },
  rename: { label: "Rename", icon: Pencil },
  favorite: { label: "Add to favorites", icon: Star },
  unfavorite: { label: "Remove from favorites", icon: Star },
  trash: { label: "Move to Trash", icon: Trash2 },
  restore: { label: "Restore", icon: RotateCcw },
  delete: { label: "Delete permanently", icon: Trash2 },
};

const thumbnailListeners = new Map<Element, (visible: boolean) => void>();
let thumbnailObserver: IntersectionObserver | undefined;

function watchThumbnail(element: Element, update: (visible: boolean) => void) {
  thumbnailObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        thumbnailListeners.get(entry.target)?.(entry.isIntersecting);
    },
    { rootMargin: "200px" },
  );
  thumbnailListeners.set(element, update);
  thumbnailObserver.observe(element);
  return () => {
    thumbnailObserver?.unobserve(element);
    thumbnailListeners.delete(element);
    if (thumbnailListeners.size === 0) {
      thumbnailObserver?.disconnect();
      thumbnailObserver = undefined;
    }
  };
}

function Thumbnail({ id, grid }: { id: string; grid: boolean }) {
  const [source, setSource] = useState<string>();
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    let generation = 0;
    let url: string | undefined;
    function release() {
      if (url) URL.revokeObjectURL(url);
      url = undefined;
    }
    const unwatch = watchThumbnail(element, (visible) => {
      const request = ++generation;
      if (!visible) {
        release();
        setSource(undefined);
        return;
      }
      if (url) return;
      void libraryDb.thumbnails
        .get(id)
        .then((thumbnail) => {
          if (request !== generation || !thumbnail) return;
          url = URL.createObjectURL(thumbnail.blob);
          setSource(url);
        })
        .catch(() => undefined);
    });
    return () => {
      generation += 1;
      unwatch();
      release();
    };
  }, [id]);

  return (
    <div
      ref={frame}
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-background",
        grid ? "h-40 w-full px-5 py-3" : "h-13 w-10 p-1",
      )}
    >
      {source ? (
        <img
          src={source}
          alt=""
          loading="lazy"
          className="h-full w-full object-contain"
        />
      ) : (
        <FileText aria-hidden="true" className="size-5 text-muted-foreground" />
      )}
    </div>
  );
}

export function DocumentItem({
  document,
  grid,
  selected,
  busy,
  onSelect,
  onAction,
}: {
  document: DocumentRecord;
  grid: boolean;
  selected: boolean;
  busy: boolean;
  onSelect: () => void;
  onAction: (action: DocumentAction) => void;
}) {
  const name = documentName(document);
  const menu: DocumentAction[] = document.trashedAt
    ? ["restore", "download", "delete"]
    : [
        "open",
        "download",
        "rename",
        document.favorite ? "unfavorite" : "favorite",
        "trash",
      ];
  const renderActions = (
    Item: typeof DropdownMenu.Item | typeof ContextMenu.Item,
  ) =>
    menu.map((action) => {
      const { label, icon: Icon } = actions[action];
      return (
        <Item
          key={action}
          onSelect={() => onAction(action)}
          className={cn(
            "flex min-h-10 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent",
            (action === "trash" || action === "delete") && "text-destructive",
          )}
        >
          <Icon aria-hidden="true" className="size-4" /> {label}
        </Item>
      );
    });
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild disabled={busy}>
        <li
          className={cn(
            "relative min-w-0 bg-card",
            grid
              ? "rounded-lg border border-border p-3 shadow-panel"
              : "flex items-center gap-3 px-3 py-2.5 sm:px-5",
            selected && "bg-brand-subtle",
          )}
        >
          <div
            className={cn(
              "flex items-center gap-2",
              grid && "mb-2 justify-between",
            )}
          >
            <label className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-sm">
              <input
                type="checkbox"
                aria-label={`Select ${name}`}
                checked={selected}
                onChange={onSelect}
                className="size-4 accent-primary"
              />
            </label>
            {grid && document.favorite && (
              <Star
                aria-label="Favorite"
                className="mr-1 size-4 fill-brand text-brand"
              />
            )}
          </div>
          <Thumbnail id={document.id} grid={grid} />
          <div className={cn("min-w-0 flex-1", grid && "mt-3 pr-8")}>
            {document.trashedAt ? (
              <span
                className="block truncate text-sm font-semibold"
                title={name}
              >
                {name}
              </span>
            ) : (
              <Link
                to={readerRoute.to(document.id)}
                title={name}
                className="block max-w-full truncate rounded-sm text-left text-sm font-semibold hover:text-brand"
              >
                {name}
              </Link>
            )}
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
              {document.pageCount} {document.pageCount === 1 ? "page" : "pages"}{" "}
              · {formatBytes(document.size)}
              {!grid && document.favorite && (
                <Star
                  aria-label="Favorite"
                  className="size-3 fill-brand text-brand"
                />
              )}
            </p>
          </div>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Actions for ${name}`}
                disabled={busy}
                className={cn("size-9", grid && "absolute right-2 bottom-3")}
              >
                <Ellipsis aria-hidden="true" />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenuContent align="end">
              {renderActions(DropdownMenu.Item)}
            </DropdownMenuContent>
          </DropdownMenu.Root>
        </li>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content
          className="menu-popover z-40 min-w-40 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-float"
          collisionPadding={12}
        >
          {renderActions(ContextMenu.Item)}
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
