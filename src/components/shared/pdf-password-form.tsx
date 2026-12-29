import { LockKeyhole } from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import type { PdfPasswordRequest } from "@/lib/pdf/load-pdf";

export function PdfPasswordForm({
  request,
  cancelLabel = "Cancel",
}: {
  request: PdfPasswordRequest;
  cancelLabel?: string;
}) {
  const error = useId();
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const password = new FormData(form).get("password");
        form.reset();
        if (typeof password === "string") request.submit(password);
      }}
    >
      <p className="flex items-center gap-2 text-sm font-medium">
        <LockKeyhole aria-hidden="true" className="size-4" /> Password-protected
        PDF
      </p>
      <label className="block text-sm">
        PDF password
        <input
          name="password"
          type="password"
          required
          autoFocus
          autoComplete="off"
          aria-invalid={request.incorrect}
          aria-describedby={request.incorrect ? error : undefined}
          className="mt-1.5 block h-10 w-full rounded-md border border-input bg-background px-3"
        />
      </label>
      {request.incorrect && (
        <p role="alert" id={error} className="text-sm text-destructive">
          Incorrect password. Try again.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Unlock PDF</Button>
        <Button variant="outline" onClick={request.cancel}>
          {cancelLabel}
        </Button>
      </div>
    </form>
  );
}
