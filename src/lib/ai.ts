import OpenAI from "openai";

export type EvidenceItem = {
  resource: string;
  resourceId: string;
  label: string;
  data: Record<string, unknown>;
};

export type AIAnswer = {
  answer: string;
  evidenceIds: string[];
};

export interface AIProvider {
  answer(question: string, evidence: EvidenceItem[]): Promise<AIAnswer>;
}

export class OpenAIProvider implements AIProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor() {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured");
    }
    this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    this.model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  }

  async answer(question: string, evidence: EvidenceItem[]): Promise<AIAnswer> {
    const evidenceText = evidence
      .map(
        (item) =>
          `[${item.resource}:${item.resourceId}] ${item.label}\n${JSON.stringify(item.data)}`,
      )
      .join("\n\n");
    const response = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0,
      messages: [
        {
          role: "system",
          content:
            "You are HELVANTIQ's evidence-grounded assistant. Use only the supplied evidence. Never invent organisational statistics. Distinguish verified facts, calculated metrics, interpretations and recommendations. Cite evidence using [resource:id] references. If evidence is unavailable, explicitly say so.",
        },
        {
          role: "user",
          content: `Question:\n${question}\n\nAuthorised evidence:\n${evidenceText || "No evidence available."}`,
        },
      ],
    });
    const answer =
      response.choices[0]?.message.content ??
      "Evidence is unavailable for this question.";
    const evidenceIds = evidence
      .filter((item) => answer.includes(`[${item.resource}:${item.resourceId}]`))
      .map((item) => item.resourceId);
    return { answer, evidenceIds };
  }
}

export function getAIProvider(): AIProvider {
  return new OpenAIProvider();
}
