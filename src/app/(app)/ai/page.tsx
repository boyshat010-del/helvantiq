"use client";

import { useState, type FormEvent } from "react";
import { FileText, Send, ShieldCheck, Sparkles } from "lucide-react";

type Evidence = {
  resource: string;
  resourceId: string;
  label: string;
};

type Message = {
  role: "user" | "assistant";
  content: string;
  evidence?: Evidence[];
};

const suggestions = [
  "Summarise the current programme portfolio.",
  "Which workspace tasks need attention?",
  "Explain the available evidence for programme performance.",
];

export default function AIPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError("");
    setMessages((current) => [...current, { role: "user", content: trimmed }]);
    setQuestion("");

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = (await response.json()) as {
        answer?: string;
        evidence?: Evidence[];
        error?: string;
      };
      if (!response.ok) throw new Error(data.error ?? "Unable to answer");
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.answer ?? "Evidence is unavailable for this question.",
          evidence: data.evidence ?? [],
        },
      ]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to answer");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-10">
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#167a5b]">
          HELVANTIQ AI
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Evidence-grounded intelligence
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#61706b]">
          Ask organisational questions using only authorised workspace evidence.
          Responses are labelled and linked to supporting records.
        </p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#dce7e1] bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-[#edf2ef] bg-[#f7f8f5] px-5 py-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#103d32] text-white">
            <Sparkles size={19} />
          </div>
          <div>
            <p className="text-sm font-semibold">HELVANTIQ AI Assistant</p>
            <p className="text-xs text-[#61706b]">Authorised workspace evidence only</p>
          </div>
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#e5efe8] px-3 py-1 text-xs font-semibold text-[#103d32]">
            <ShieldCheck size={14} />
            Evidence scoped
          </span>
        </div>

        <div className="min-h-[420px] max-h-[55vh] overflow-y-auto p-5">
          {messages.length === 0 && (
            <div className="grid min-h-[380px] place-items-center">
              <div className="max-w-lg text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#e5efe8] text-[#167a5b]">
                  <Sparkles size={26} />
                </div>
                <h2 className="mt-5 text-xl font-semibold">What would you like to understand?</h2>
                <p className="mt-2 text-sm leading-6 text-[#61706b]">
                  HELVANTIQ uses your authorised programme, task, indicator and alert
                  records. It does not write official records.
                </p>
                <div className="mt-6 grid gap-2 text-left">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => setQuestion(suggestion)}
                      className="rounded-xl border border-[#dce7e1] px-4 py-3 text-sm hover:border-[#167a5b] hover:bg-[#f7f8f5]"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-5">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                    message.role === "user"
                      ? "bg-[#103d32] text-white"
                      : "border border-[#dce7e1] bg-[#f7f8f5] text-[#202b28]"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{message.content}</p>
                  {message.evidence && message.evidence.length > 0 && (
                    <div className="mt-4 border-t border-[#dce7e1] pt-3">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#61706b]">
                        Supporting evidence
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {message.evidence.map((item) => (
                          <span
                            key={item.resourceId}
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-xs text-[#103d32]"
                          >
                            <FileText size={12} />
                            {item.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="rounded-2xl border border-[#dce7e1] bg-[#f7f8f5] px-4 py-3 text-sm text-[#61706b]">
                Analysing authorised evidence…
              </div>
            )}
          </div>
        </div>

        <form onSubmit={ask} className="border-t border-[#edf2ef] p-4">
          {error && <p className="mb-3 text-sm text-red-700">{error}</p>}
          <div className="flex items-center gap-3 rounded-xl border border-[#cbdad3] bg-white px-4">
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about programmes, tasks, indicators or risks…"
              className="h-14 flex-1 bg-transparent text-sm outline-none"
            />
            <button
              type="submit"
              disabled={loading || question.trim().length < 3}
              aria-label="Send question"
              className="grid h-10 w-10 place-items-center rounded-xl bg-[#103d32] text-white disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
