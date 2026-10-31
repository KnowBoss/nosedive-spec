import type { GateCtx } from "nosedive-core";
import { checkDocMeta, kindOfDoc } from "nosedive-core";
import { i01a193392a16738baef09ca110352814 as relink } from "./i01a193392a16738baef09ca110352814.ts";

type Option = { label: string; means: string };

/** Serves both usages: `--own` is bound only by the second. */
export async function i6cff74263df35f93a31d250bf869b851(gate: GateCtx): Promise<void> {
	const { doc, args, edit } = gate;
	const name = String(doc.fm.name);
	if (String(doc.fm.kind).split(":").at(-1) !== "question") throw new Error(`${name} is no question, so it cannot be answered`);
	const options = ((doc.fm.meta ?? {}) as { options?: Option[] }).options ?? [];
	const labels = options.map((option) => option.label);
	const label = String(args.label);
	const own = typeof args.own === "string" ? args.own : undefined;
	let chosen = options.find((option) => option.label === label);
	if (own === undefined) {
		if (!chosen) throw new Error(`${label} is none of ${name}'s options: ${labels.join(", ")}`);
	} else {
		if (chosen) throw new Error(`${label} is an option of ${name} already: answer with it, or give your own answer another label`);
		chosen = { label, means: own };
	}

	// The meta fits the decision kind, not the question's, so it is checked once the kind has changed.
	edit.unchecked = new Set();
	gate.crud(doc.id, "gist", chosen.means);
	gate.crud(doc.id, "kind", "decision");
	gate.crud(doc.id, "meta", { answer: label, "deferred-until": null, ...(own === undefined ? {} : { options: [...options, chosen] }) });
	const closed = relink(gate, doc.id, "open.spec", "closed.spec");
	const capes = [gate.core, ...gate.capes];
	const pending = new Map([...edit.unchecked].map((each) => [each.id, kindOfDoc(each, gate.bridge, capes).identity]));
	for (const each of edit.unchecked) for (const warning of checkDocMeta(each, gate.bridge, capes, pending)) gate.err(`nosedive: ${warning}`);
	gate.out(`answered ${name}: ${label}, closing ${closed} open.spec link${closed === 1 ? "" : "s"}`);
}
