
import { LoaderCircle } from "lucide-react";

export default function LoadingSpinner() {

  return (
    <div
      role="status"
      className="flex min-h-screen items-center justify-center"
    >
      <LoaderCircle
        className="h-8 w-8 animate-spin text-blue-600"
        aria-hidden="true"
      />

      <span className="sr-only">
        Loading application
      </span>
    </div>
  );
}
