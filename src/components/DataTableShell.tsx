import React, { useMemo, useState } from "react";
import {
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  ListFilter,
} from "lucide-react";

export interface FilterOption {
  value: string;
  label: string;
}

interface DataTableShellProps<T> {
  title: string;
  icon?: React.ReactNode;
  items: T[];
  filterLabel?: string;
  filterOptions?: FilterOption[];
  onFilter?: (item: T, filterValue: string) => boolean;
  sortOptions?: { value: string; label: string; compare: (a: T, b: T) => number }[];
  exportFileName: string;
  exportColumns: { header: string; value: (item: T) => string | number }[];
  defaultPageSize?: number;
  showTopToolbar?: boolean;
  children: (visibleItems: T[], startIndex: number) => React.ReactNode;
}

function downloadFile(content: string, fileName: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function DataTableShell<T>({
  title,
  icon,
  items,
  filterLabel = "Filtrer",
  filterOptions,
  onFilter,
  sortOptions,
  exportFileName,
  exportColumns,
  defaultPageSize = 10,
  showTopToolbar = true,
  children,
}: DataTableShellProps<T>) {
  const [filterVal, setFilterVal] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [sortVal, setSortVal] = useState(sortOptions?.[0]?.value ?? "");
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [page, setPage] = useState(1);

  const processed = useMemo(() => {
    let list = [...items];
    if (filterVal !== "all" && onFilter) {
      list = list.filter((item) => onFilter(item, filterVal));
    }
    const activeSort = sortOptions?.find((s) => s.value === sortVal);
    if (activeSort) {
      list.sort(activeSort.compare);
    }
    return list;
  }, [items, filterVal, onFilter, sortOptions, sortVal]);

  const totalPages = Math.max(1, Math.ceil(processed.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const visibleItems = processed.slice(startIndex, startIndex + pageSize);

  const handleExportCsv = () => {
    const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = exportColumns.map((c) => esc(c.header)).join(",");
    const rows = processed.map((item) =>
      exportColumns.map((c) => esc(c.value(item))).join(",")
    );
    downloadFile("\uFEFF" + [header, ...rows].join("\n"), `${exportFileName}.csv`, "text/csv;charset=utf-8;");
    setExportOpen(false);
  };

  const handleExportJson = () => {
    const rows = processed.map((item) => {
      const obj: Record<string, string | number> = {};
      for (const col of exportColumns) obj[col.header] = col.value(item);
      return obj;
    });
    downloadFile(JSON.stringify(rows, null, 2), `${exportFileName}.json`, "application/json");
    setExportOpen(false);
  };

  return (
    <div className="space-y-3">
      {/* DentDz Top Toolbar Card */}
      {showTopToolbar && (
        <div className="bg-white border border-slate-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900">
            {icon}
            <span>
              {processed.length} {title}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Filter Dropdown */}
            {filterOptions && filterOptions.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setFilterOpen((v) => !v);
                    setExportOpen(false);
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 border text-xs font-semibold transition cursor-pointer ${
                    filterVal !== "all"
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  {filterLabel}
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {filterOpen && (
                  <div className="absolute end-0 mt-1 w-48 bg-white border border-slate-200 shadow-lg z-30">
                    {filterOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setFilterVal(opt.value);
                          setPage(1);
                          setFilterOpen(false);
                        }}
                        className={`w-full text-start px-3.5 py-2 text-xs font-medium border-b border-slate-100 last:border-none cursor-pointer ${
                          filterVal === opt.value
                            ? "bg-primary-soft text-primary font-bold"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Export Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setExportOpen((v) => !v);
                  setFilterOpen(false);
                }}
                className="inline-flex items-center gap-2 px-3 py-1.5 border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Exporter
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {exportOpen && (
                <div className="absolute end-0 mt-1 w-40 bg-white border border-slate-200 shadow-lg z-30">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="w-full text-start px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 border-b border-slate-100 cursor-pointer"
                  >
                    Exporter CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="w-full text-start px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Exporter JSON
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Table Card + Bottom Pagination Bar */}
      <div className="bg-white border border-slate-200 overflow-x-auto">
        {children(visibleItems, startIndex)}

        {/* DentDz Bottom Pagination & Sort Footer */}
        <div className="border-t border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 tabular-nums">
              {processed.length} éléments
            </span>
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              {safePage}/{totalPages}
            </span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="w-7 h-7 border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="w-7 h-7 border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Page Size */}
            <div className="inline-flex items-center border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
              <ListFilter className="w-3.5 h-3.5 text-slate-400 me-1.5" />
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                {[5, 10, 25, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}/par page
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Order */}
            {sortOptions && sortOptions.length > 0 && (
              <div className="inline-flex items-center border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 me-1.5" />
                <select
                  value={sortVal}
                  onChange={(e) => {
                    setSortVal(e.target.value);
                    setPage(1);
                  }}
                  className="bg-transparent focus:outline-none cursor-pointer"
                >
                  {sortOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
