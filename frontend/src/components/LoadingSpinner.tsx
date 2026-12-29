
import { LoaderCircle } from "lucide-react";

export default function LoadingSpinner() {

  return (
    <div
      role="status"
      className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50"
    >

      <LoaderCircle
        className="h-8 w-8 animate-spin text-blue-600"
        aria-hidden="true"
      />

      <span className="text-sm text-slate-500">
        Loading application...
      </span>

    </div>
  );
}
