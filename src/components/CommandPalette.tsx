"use client";

import Link from "next/link";
import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type SearchResult = {
  id: string;
  kind: string;
  title: string;
  detail: string;
  href: string;
};

const quickLinks = [
  { title: "Executive dashboard", detail: "Command centre", href: "/dashboard" },
  { title: "Programme management", detail: "Plan and monitor", href: "/programmes" },
  { title: "HELVANTIQ AI", detail: "Evidence-grounded questions", href: "/ai" },
  { title: "Tasks & accountability", detail: "Owners and deadlines", href: "/tasks" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    if (query.trim().length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(query.trim())}`,
          { signal: controller.signal },
        );
        if (response.ok) {
          const data = (await response.json()) as { results: SearchResult[] };
          setResults(data.results);
        }
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="hidden items-center gap-3 rounded-xl border border-[#dce7e1] bg-[#f7f8f5] px-4 py-2 text-sm text-[#61706b] hover:border-[#167a5b] md:flex"
      >
        <Search size={16} />
        <span>Search workspace</span>
        <kbd className="ml-6 rounded-md border border-[#cbdad3] bg-white px-2 py-0.5 text-[10px]">
          ⌘ K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[80] bg-[#103d32]/45 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className="mx-auto mt-[10vh] max-w-xl overflow-hidden rounded-2xl border border-white/40 bg-white shadow-2xl">
            <div className="flex items-center gap-3 border-b border-[#dce7e1] px-5">
              <Search size={20} className="text-[#167a5b]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search programmes, tasks and workspace records…"
                className="h-16 flex-1 bg-transparent text-sm outline-none"
              />
              <button
                aria-label="Close search"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-[#61706b] hover:bg-[#e5efe8]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-3">
              {query.trim().length < 2 && (
                <div>
                  <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#61706b]">
                    Quick access
                  </p>
                  {quickLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-3 hover:bg-[#e5efe8]"
                    >
                      <div>
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="mt-1 text-xs text-[#61706b]">{item.detail}</p>
                      </div>
                      <span className="text-[#167a5b]">→</span>
                    </Link>
                  ))}
                </div>
              )}

              {query.trim().length >= 2 && loading && (
                <p className="p-6 text-center text-sm text-[#61706b]">Searching…</p>
              )}

              {query.trim().length >= 2 &&
                !loading &&
                results.map((result) => (
                  <Link
                    key={`${result.kind}-${result.id}`}
                    href={result.href}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between rounded-xl px-3 py-3 hover:bg-[#e5efe8]"
                  >
                    <div>
                      <p className="text-sm font-medium">{result.title}</p>
                      <p className="mt-1 text-xs capitalize text-[#61706b]">
                        {result.kind} · {result.detail}
                      </p>
                    </div>
                    <span className="text-[#167a5b]">→</span>
                  </Link>
                ))}

              {query.trim().length >= 2 && !loading && results.length === 0 && (
                <p className="p-6 text-center text-sm text-[#61706b]">
                  No authorised workspace results found.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
