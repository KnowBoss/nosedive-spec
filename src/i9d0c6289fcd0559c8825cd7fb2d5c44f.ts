import { relative } from "node:path";
import type { GateCtx } from "nosedive-core";
import { i01a193392a16738baef09ca110352814 as relink } from "./i01a193392a16738baef09ca110352814.ts";

const QUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const isDecision = (doc: GateCtx["doc"]) => String(doc.fm.kind).split(":").at(-1) === "decision";

export async function i9d0c6289fcd0559c8825cd7fb2d5c44f(gate: GateCtx): Promise<void> {
	const { doc, args } = gate;
	const name = String(doc.fm.name);
	if (!isDecision(doc)) throw new Error(`${name} is no decision, so it cannot be superseded`);
	const by = typeof args.by === "string" ? args.by.toLowerCase() : undefined;
	let link: Record<string, { rel: string }> | undefined;
	if (by !== undefined) {
		if (!QUID.test(by)) throw new Error(`--by takes a decision's quid, not ${by}`);
		if (by === doc.id) throw new Error(`${name} cannot be superseded by itself`);
		const replacing = gate.edit.doc(by);
		if (!isDecision(replacing)) throw new Error(`${String(replacing.fm.name)} is no decision, so it cannot replace ${name}`);
		if (replacing.repoDir !== doc.repoDir) throw new Error(`${String(replacing.fm.name)} is in another repo than ${name}`);
		link = { [relative(doc.repoDir, replacing.path).replace(/\\/g, "/")]: { rel: "superseded.spec" } };
	}
	const retired = relink(gate, doc.id, "closed.spec", "legacy.spec");
	if (link) gate.crud(doc.id, "links", link);
	gate.out(`superseded ${name}, retiring ${retired} closed.spec link${retired === 1 ? "" : "s"}`);
}
