import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { libraryDb, type DocumentRecord } from "@/lib/database/library-db";

type LibraryState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; documents: DocumentRecord[] };

export function useLibrary() {
  const [state, setState] = useState<LibraryState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const subscription = liveQuery(() =>
      libraryDb.documents.orderBy("importedAt").reverse().toArray(),
    ).subscribe({
      next: (documents) => setState({ status: "ready", documents }),
      error: () => setState({ status: "error" }),
    });
    return () => subscription.unsubscribe();
  }, [attempt]);

  return {
    state,
    retry() {
      setState({ status: "loading" });
      setAttempt((value) => value + 1);
    },
  };
}
