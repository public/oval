// Lets the agent compact its own conversation at a boundary between pieces of work, instead of only
// when pi's automatic compaction interrupts it at the limit wicket sets.
//
// - A note after a round of tool results says how full the context is, and when to compact: from
//   NOTE_FROM tokens, then every NOTE_EVERY. It is a message that stays in the conversation. One added to a single request
//   and gone from the next would change the history, and wicket's Claude provider (claude-sdk.ts)
//   continues its session only when the history is exactly what that session saw: it would start
//   again and resend everything.
// - The `compact` tool asks for a compaction, which runs when its round of tool calls ends, before the
//   next model call, with pi's own summariser. ctx.compact() isn't used: it aborts the run, so the
//   agent's turn would end there, and wicket would tell whoever briefed it that it had finished.
//
// Neither starts a turn: both only add to the history a next model call will read.
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { buildSessionProjection, estimateTokens, generateSummaryWithUsage } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

const NOTE_FROM = 150_000;
const NOTE_EVERY = 25_000;
/** Below this a summary and the kept tail save too little to be worth what they lose. */
const COMPACT_FROM = 60_000;
/** pi's default for compaction.keepRecentTokens. */
const KEEP_RECENT = 20_000;

/** Said here, not in the role skills, so every agent has it, and has it when it matters. */
const RULE =
  "Compact when you have finished a whole piece of work (a bead, a review, an investigation, a batch of messages) and the next one doesn't need what you read for it: first write down anything that exists only in this conversation, then call compact. A step within a piece of work isn't a boundary: carry on";

const k = (n: number) => `${Math.round(n / 1000)}k`;

/** Summarises the conversation so far, keeping its newest part as it is. */
async function summarise(pi: ExtensionAPI, ctx: ExtensionContext, keep: string) {
  if (!ctx.model) throw new Error("no model is selected");
  const { entries } = buildSessionProjection(ctx.sessionManager.getBranch());
  // An earlier compaction's summary comes first: the new one updates it.
  const last = entries.findIndex((e) => e.sourceEntry.type === "compaction" && e.messages.length > 0);
  const earlier = last < 0 ? undefined : (entries[last].sourceEntry as { summary: string }).summary;
  // The kept part starts at one of the agent's own messages, so no tool result loses its call.
  let first = -1;
  let kept = 0;
  const keepTokens = pi.getSettings().compaction?.keepRecentTokens ?? KEEP_RECENT;
  for (let i = entries.length - 1; i > last; i--) {
    kept += entries[i].messages.reduce((n, m) => n + estimateTokens(m), 0);
    if (first >= 0 && kept > keepTokens) break;
    if (entries[i].messages.some((m) => m.role === "assistant")) first = i;
  }
  const old = entries.slice(last + 1, Math.max(first, 0)).flatMap((e) => e.messages.filter((m) => m.role !== "system"));
  if (!old.length) throw new Error("there is nothing to compact");
  // The registry signs each request itself, so there is no key to pass.
  const stream = (m: any, c: any, o: any) => ctx.modelRegistry.streamSimple(m, c, o);
  // As pi's own compaction does: a passing provider error is tried again (settings.json's retry).
  const { enabled = true, maxRetries = 3, baseDelayMs = 2_000 } = pi.getSettings().retry ?? {};
  const r = await generateSummaryWithUsage(old, ctx.model, undefined, undefined, undefined, ctx.signal, keep, earlier, ctx.thinkingLevel, stream as any, undefined, { enabled, maxRetries, baseDelayMs });
  if (!r.text.trim()) throw new Error("the summary came back empty");
  return { type: "compaction" as const, summary: r.text, firstKeptEntryId: entries[first].sourceEntry.id, usage: r.usage };
}

export default function (pi: ExtensionAPI) {
  /** What the agent asked the summary to keep, until its round of tool calls ends. */
  let asked: string | undefined;
  /** The size the last note gave. */
  let noted = 0;

  const note = (content: string) => ({ type: "custom_message" as const, customType: "oval-context", content: `[automatic note, not from a person: ${content}]`, display: false });

  pi.registerTool({
    name: "compact",
    label: "Compact",
    description:
      "Replace the conversation so far with a summary, keeping its newest part, and carry on in the same turn. For a boundary between pieces of work, when what comes next doesn't depend on what you just read. What isn't in the summary is gone, so first write down (in beads, the branch or your notes) anything that exists only in this conversation.",
    promptSnippet: "Compact the conversation at a boundary between pieces of work",
    parameters: Type.Object({
      keep: Type.String({ description: "What the summary must keep: the task and its rules, decisions, where your notes are, and the exact next step." }),
    }),
    async execute(_id, params, _signal, _update, ctx) {
      const tokens = ctx.getContextUsage()?.tokens;
      if (tokens != null && tokens < COMPACT_FROM) throw new Error(`Not compacted: the context is only ${k(tokens)} tokens. Carry on.`);
      asked = params.keep;
      return { content: [{ type: "text", text: "The conversation is compacted before your next step." }], details: {} };
    },
  });

  pi.on("turn_end", async (event, ctx) => {
    const keep = asked;
    asked = undefined;
    // Without tool results the run is ending: there is no next call to tell anything.
    if (event.outcome !== "completed" || event.toolResults.length === 0) return;
    if (keep !== undefined) {
      try {
        const compaction = await summarise(pi, ctx, keep);
        noted = 0;
        return { entries: [...event.entries, compaction, note("the conversation was compacted, as you asked. Carry on with the next step")] };
      } catch (e) {
        // Someone stopped the agent: nothing to tell it.
        if (ctx.signal?.aborted) return;
        const why = e instanceof Error ? e.message : String(e);
        return { entries: [...event.entries, note(`the compaction you asked for failed (${why.slice(0, 200)}). The conversation is unchanged. Carry on, and don't ask again before the next piece of work`)] };
      }
    }
    const usage = ctx.getContextUsage();
    if (usage?.tokens == null) return;
    // Smaller than at the last note: pi compacted by itself.
    if (usage.tokens < noted) noted = 0;
    if (usage.tokens < NOTE_FROM || usage.tokens < noted + NOTE_EVERY) return;
    noted = usage.tokens;
    return { entries: [...event.entries, note(`the context is ${k(usage.tokens)} tokens. ${RULE}`)] };
  });

  pi.on("session_start", () => {
    asked = undefined;
    noted = 0;
  });
}
