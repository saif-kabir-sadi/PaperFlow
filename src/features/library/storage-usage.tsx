import { HardDrive, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

function formatBytes(bytes: number) {
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  let unit = 0;
  while (bytes >= 1024 && unit < units.length - 1) {
    bytes /= 1024;
    unit += 1;
  }
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(bytes)} ${units[unit]}`;
}

export function StorageUsage({ originalBytes }: { originalBytes: number }) {
  const [estimate, setEstimate] = useState<StorageEstimate>();
  const [protectedStorage, setProtectedStorage] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState("");
  const manager = navigator.storage;

  useEffect(() => {
    let active = true;
    if (manager?.estimate) {
      void manager
        .estimate()
        .then((value) => {
          if (active) setEstimate(value);
        })
        .catch(() => {
          if (active) setEstimate(undefined);
        });
    }
    return () => {
      active = false;
    };
  }, [manager, originalBytes]);

  useEffect(() => {
    let active = true;
    if (manager?.persisted) {
      void manager
        .persisted()
        .then((value) => {
          if (active && value) setProtectedStorage(true);
        })
        .catch(() => undefined);
    }
    return () => {
      active = false;
    };
  }, [manager]);

  async function requestPersistence() {
    setRequesting(true);
    try {
      const granted = await manager.persist();
      setProtectedStorage(granted);
      setMessage(
        granted
          ? "Persistent storage granted."
          : "The browser did not grant persistent storage. Your files remain saved in this browser.",
      );
    } catch {
      setMessage("The browser could not complete the storage request.");
    } finally {
      setRequesting(false);
    }
  }

  return (
    <section
      aria-label="Storage usage"
      className="workspace-panel mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3.5 sm:px-6"
    >
      <div className="flex items-start gap-3 text-sm">
        <HardDrive
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
        />
        <div>
          <p className="font-medium">
            {formatBytes(originalBytes)} in original PDFs
          </p>
          {estimate?.usage !== undefined && estimate.quota !== undefined && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              Browser estimate: {formatBytes(estimate.usage)} used of{" "}
              {formatBytes(estimate.quota)}
            </p>
          )}
        </div>
      </div>
      {protectedStorage ? (
        <span className="flex items-center gap-1.5 text-xs font-medium text-brand">
          <ShieldCheck aria-hidden="true" className="size-4" /> Persistent
          storage
        </span>
      ) : (
        typeof manager?.persist === "function" && (
          <Button
            variant="outline"
            onClick={() => void requestPersistence()}
            disabled={requesting}
          >
            <ShieldCheck aria-hidden="true" />{" "}
            {requesting ? "Requesting…" : "Request persistent storage"}
          </Button>
        )
      )}
      {message && (
        <p role="status" className="w-full text-xs text-muted-foreground">
          {message}
        </p>
      )}
    </section>
  );
}
