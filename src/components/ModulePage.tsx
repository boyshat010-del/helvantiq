"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  X,
} from "lucide-react";
import type { ModuleDefinition } from "@/lib/modules";

type RecordItem = {
  id: string;
  name: string;
  summary: string | null;
  status: string;
  recordType: string;
};

export function ModulePage({ module }: { module: ModuleDefinition }) {
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editing, setEditing] = useState<RecordItem | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/modules/${module.key}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(await response.text());
        return response.json();
      })
      .then((data: { records: RecordItem[] }) => {
        if (active) setRecords(data.records);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "Unable to load records");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [module.key]);

  async function createRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/modules/${module.key}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(form.get("name")),
          summary: String(form.get("summary")),
          recordType: String(form.get("recordType")),
        }),
      });
      if (!response.ok) throw new Error(await response.text());
      const data = (await response.json()) as { record: RecordItem };
      setRecords((current) => [data.record, ...current]);
      setShowForm(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to create record");
    } finally {
      setSaving(false);
    }

  }

  async function updateRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(
        `/api/modules/${module.key}/${editing.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: String(form.get("name")),
            summary: String(form.get("summary")),
            recordType: String(form.get("recordType")),
            status: String(form.get("status")),
          }),
        },
      );
      if (!response.ok) throw new Error(await response.text());
      const data = (await response.json()) as { record: RecordItem };
      setRecords((current) =>
        current.map((record) =>
          record.id === data.record.id ? data.record : record,
        ),
      );
      setEditing(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update record");
    } finally {
      setSaving(false);
    }
  }

  const visibleRecords = records.filter((record) => {
    const searchText =
      `${record.name} ${record.summary ?? ""} ${record.recordType}`.toLowerCase();
    return (
      (statusFilter === "all" || record.status === statusFilter) &&
      searchText.includes(query.trim().toLowerCase())
    );
  });

  return (
    <div className="mx-auto max-w-[1500px] p-6 lg:p-10">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#167a5b]">
            {module.accent}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#202b28]">
            {module.label}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#61706b]">
            {module.description}
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#167a5b]"
        >
          <Plus size={18} />
          Add record
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <form
            onSubmit={createRecord}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">Add {module.label} record</h2>
                <p className="mt-1 text-sm text-[#61706b]">
                  The record is written to the current authorised workspace.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 hover:bg-[#e5efe8]"
              >
                <X size={20} />
              </button>
            </div>
            <label className="mt-6 block text-sm font-medium">
              Name
              <input
                name="name"
                required
                minLength={2}
                className="mt-2 w-full rounded-xl border border-[#cbdad3] px-4 py-3 outline-none focus:border-[#167a5b]"
              />
            </label>
            <label className="mt-4 block text-sm font-medium">
              Record type
              <input
                name="recordType"
                required
                defaultValue="record"
                className="mt-2 w-full rounded-xl border border-[#cbdad3] px-4 py-3 outline-none focus:border-[#167a5b]"
              />
            </label>
            <label className="mt-4 block text-sm font-medium">
              Summary
              <textarea
                name="summary"
                rows={3}
                className="mt-2 w-full resize-none rounded-xl border border-[#cbdad3] px-4 py-3 outline-none focus:border-[#167a5b]"
              />
            </label>
            {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-6 w-full rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#167a5b] disabled:opacity-60"
            >
              {saving ? "Saving…" : "Create record"}
            </button>
          </form>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
          <form
            onSubmit={updateRecord}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold">Edit record</h2>
                <p className="mt-1 text-sm text-[#61706b]">
                  Update the authorised workspace record.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEditing(null)}
                className="rounded-lg p-2 hover:bg-[#e5efe8]"
              >
                <X size={20} />
              </button>
            </div>
            <label className="mt-6 block text-sm font-medium">
              Name
              <input
                name="name"
                required
                minLength={2}
                defaultValue={editing.name}
                className="mt-2 w-full rounded-xl border border-[#cbdad3] px-4 py-3 outline-none focus:border-[#167a5b]"
              />
            </label>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">
                Record type
                <input
                  name="recordType"
                  required
                  defaultValue={editing.recordType}
                  className="mt-2 w-full rounded-xl border border-[#cbdad3] px-4 py-3 outline-none focus:border-[#167a5b]"
                />
              </label>
              <label className="block text-sm font-medium">
                Status
                <select
                  name="status"
                  defaultValue={editing.status}
                  className="mt-2 w-full rounded-xl border border-[#cbdad3] bg-white px-4 py-3 outline-none focus:border-[#167a5b]"
                >
                  <option value="active">Active</option>
                  <option value="review">In review</option>
                  <option value="archived">Archived</option>
                </select>
              </label>
            </div>
            <label className="mt-4 block text-sm font-medium">
              Summary
              <textarea
                name="summary"
                rows={3}
                defaultValue={editing.summary ?? ""}
                className="mt-2 w-full resize-none rounded-xl border border-[#cbdad3] px-4 py-3 outline-none focus:border-[#167a5b]"
              />
            </label>
            {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
            <button
              type="submit"
              disabled={saving}
              className="mt-6 w-full rounded-xl bg-[#103d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#167a5b] disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </form>
        </div>
      )}

      <div className="rounded-2xl border border-[#dce7e1] bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Workspace records</h2>
            <p className="mt-1 text-xs text-[#61706b]">
              Authorised records for the current workspace
            </p>
          </div>
          <span className="rounded-full bg-[#e5efe8] px-3 py-1 text-xs font-semibold text-[#103d32]">
            {records.length} records
          </span>
        </div>

        <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_180px]">
          <label className="relative block">
            <span className="sr-only">Search records</span>
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#61706b]"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, summary or type…"
              className="w-full rounded-xl border border-[#cbdad3] py-3 pl-11 pr-4 text-sm outline-none focus:border-[#167a5b]"
            />
          </label>
          <label>
            <span className="sr-only">Filter by status</span>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-xl border border-[#cbdad3] bg-white px-4 py-3 text-sm outline-none focus:border-[#167a5b]"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="review">In review</option>
              <option value="archived">Archived</option>
            </select>
          </label>
        </div>

        {loading && (
          <div className="grid min-h-48 place-items-center text-[#61706b]">
            <LoaderCircle className="animate-spin" />
          </div>
        )}

        {!loading && error && (
          <div className="flex items-center gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {!loading && !error && visibleRecords.length === 0 && (
          <div className="grid min-h-48 place-items-center rounded-xl border border-dashed border-[#cbdad3] text-center">
            <div>
              <p className="font-semibold">
                {records.length === 0 ? "No records yet" : "No matching records"}
              </p>
              <p className="mt-1 text-sm text-[#61706b]">
                {records.length === 0
                  ? "Create the first authorised record in this module."
                  : "Try changing your search or status filter."}
              </p>
            </div>
          </div>
        )}

        {!loading &&
          !error &&
          visibleRecords.map((record) => (
            <article
              key={record.id}
              className="flex items-center justify-between border-t border-[#edf2ef] py-4 first:border-0"
            >
              <div>
                <p className="font-medium">{record.name}</p>
                <p className="mt-1 text-sm text-[#61706b]">
                  {record.summary ?? record.recordType}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[#e5efe8] px-3 py-1 text-xs font-semibold capitalize text-[#103d32]">
                  {record.status === "review" ? "In review" : record.status}
                </span>
                <button
                  onClick={() => setEditing(record)}
                  aria-label={`Edit ${record.name}`}
                  className="grid h-9 w-9 place-items-center rounded-lg border border-[#dce7e1] text-[#61706b] hover:border-[#167a5b] hover:text-[#167a5b]"
                >
                  <Pencil size={16} />
                </button>
              </div>
            </article>
          ))}
      </div>
    </div>
  );
}
