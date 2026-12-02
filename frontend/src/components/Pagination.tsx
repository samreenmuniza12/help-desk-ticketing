import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./ui";

interface Props {
  page: number;
  pages: number;
  total: number;
  limit: number;
  onPage: (page: number) => void;
}

export function Pagination({ page, pages, total, limit, onPage }: Props) {
  if (total === 0) return null;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between px-1 pt-4 text-sm">
      <p className="text-muted">
        Showing <span className="tabular-nums text-ink">{from}</span> to <span className="tabular-nums text-ink">{to}</span> of{" "}
        <span className="tabular-nums text-ink">{total}</span>
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="size-4" aria-hidden />
          Previous
        </Button>
        <Button variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
