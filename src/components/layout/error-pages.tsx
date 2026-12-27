import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export function NotFoundPage() {
  return (
    <section className="space-y-4">
      <h1 className="page-title">Page not found</h1>
      <p className="text-sm text-muted-foreground">
        Check the address or go back to the library.
      </p>
      <Button asChild>
        <Link to="/">
          <ArrowLeft aria-hidden="true" />
          Back to library
        </Link>
      </Button>
    </section>
  );
}

export function ErrorPage() {
  return (
    <main className="workspace-content space-y-4">
      <h1 className="page-title">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">
        Reload the workspace to try again.
      </p>
      <Button onClick={() => window.location.reload()}>Reload workspace</Button>
    </main>
  );
}
