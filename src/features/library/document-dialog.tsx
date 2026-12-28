import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";

export type PendingDocumentAction =
  { kind: "rename"; id: string } | { kind: "delete"; ids: string[] };

export function DocumentDialog({
  pending,
  busy,
  name,
  error,
  onClose,
  onClosed,
  onConfirm,
  onNameChange,
}: {
  pending?: PendingDocumentAction;
  busy: boolean;
  name: string;
  error: string;
  onClose: () => void;
  onClosed: () => void;
  onConfirm: (action: PendingDocumentAction) => void;
  onNameChange: (name: string) => void;
}) {
  return (
    <Dialog.Root
      open={Boolean(pending)}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="sheet-overlay fixed inset-0 z-40 bg-overlay" />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-1/2 rounded-xl border border-border bg-card p-5 shadow-float"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onClosed();
          }}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (busy || !pending) return;
              onConfirm(pending);
            }}
          >
            <Dialog.Title className="text-lg font-semibold">
              {pending?.kind === "rename"
                ? "Rename document"
                : "Permanently delete PDFs?"}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm text-muted-foreground">
              {pending?.kind === "rename"
                ? "This updates the name shown in your library."
                : `Remove ${pending?.ids.length ?? 0} selected PDF(s) and their previews from this browser. This cannot be undone.`}
            </Dialog.Description>
            {pending?.kind === "rename" && (
              <label className="mt-4 block text-sm">
                Document name
                <input
                  value={name}
                  onChange={(event) => onNameChange(event.target.value)}
                  required
                  maxLength={255}
                  className={
                    "mt-1 block min-h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
                  }
                />
              </label>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Dialog.Close asChild>
                <Button variant="outline" disabled={busy}>
                  Cancel
                </Button>
              </Dialog.Close>
              <Button
                type="submit"
                disabled={busy || (pending?.kind === "rename" && !name.trim())}
                className={
                  pending?.kind === "delete"
                    ? "bg-destructive hover:bg-destructive/90"
                    : undefined
                }
              >
                {pending?.kind === "rename"
                  ? "Save name"
                  : "Delete permanently"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
