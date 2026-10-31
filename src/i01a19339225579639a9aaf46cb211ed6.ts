import { spawnSync } from "node:child_process";
import { unlinkSync } from "node:fs";
import { relative } from "node:path";
import type { Ctx, GateCtx } from "nosedive-core";
import { i01a13354850c7ba3ba5b8ac41a7b6b11 as listKbDocs, i01a1335487317576a0afd03506ef5555 as readSource, i01a141f869c07c4da8288927a559c8ae as mintKbDoc } from "nosedive-core";

const FIELDS = ["name", "gist", "body", "options", "recommended", "answer"];

export async function i01a19339225579639a9aaf46cb211ed6(gate: GateCtx, ctx: Ctx, kind: "question" | "decision", source: string): Promise<string> {
	const record = await readSource(source, ctx);
	if (record === null || typeof record !== "object" || Array.isArray(record)) throw new Error("the source is no mapping");
	const fields = record as Record<string, unknown>;
	for (const field of Object.keys(fields)) if (!FIELDS.includes(field)) throw new Error(`the source has a field ${field}, which none of ${FIELDS.join(", ")} is`);
	const text = (field: string): string => {
		const value = fields[field];
		if (typeof value !== "string" || value.trim() === "") throw new Error(`the source gives no ${field}`);
		return value;
	};
	const [name, gist, body, recommended] = [text("name"), text("gist"), text("body"), text("recommended")];
	if (!Array.isArray(fields.options) || fields.options.length < 2) throw new Error("the source gives no options, or fewer than two");
	const options = fields.options.map((option: unknown, index) => {
		const { label, means } = (option ?? {}) as Record<string, unknown>;
		if (typeof label !== "string" || label === "" || typeof means !== "string" || means === "") throw new Error(`option ${index + 1} gives no label and means`);
		return { label, means };
	});
	const labels = options.map((option) => option.label);
	const repeated = labels.find((label, index) => labels.indexOf(label) !== index);
	if (repeated !== undefined) throw new Error(`the label ${repeated} is given twice`);
	if (!labels.includes(recommended)) throw new Error(`recommended ${recommended} is none of the labels: ${labels.join(", ")}`);
	let answer: string | undefined;
	if (kind === "decision") {
		answer = text("answer");
		if (!labels.includes(answer)) throw new Error(`answer ${answer} is none of the labels: ${labels.join(", ")}`);
	} else if (fields.answer !== undefined) throw new Error("a question has no answer: record one with decide, or answer the question");

	const { doc } = gate;
	if (listKbDocs(doc.kbDir).some((other) => other.fm.name === name)) throw new Error(`a doc named ${name} is in ${doc.kbDir} already`);
	const minted = mintKbDoc(doc.kbDir, { kind, gist, name, title: gist });
	try {
		// The pass's edit finds only docs git tracks.
		git(doc.repoDir, "add", "-N", "--", minted.path);
		gate.crud(minted.id, "meta", { options, recommended, ...(answer === undefined ? {} : { answer }) });
		gate.crud(minted.id, "body", body);
		gate.crud(doc.id, "links", { [relative(doc.repoDir, minted.path).replace(/\\/g, "/")]: { rel: kind === "question" ? "open.spec" : "closed.spec" } });
	} catch (error) {
		spawnSync("git", ["rm", "--cached", "-q", "-f", "--", minted.path], { cwd: doc.repoDir });
		try {
			unlinkSync(minted.path);
		} catch {
			// The original error is the one to report.
		}
		throw error;
	}
	return minted.id;
}

function git(cwd: string, ...args: string[]): void {
	const result = spawnSync("git", args, { cwd, encoding: "utf8" });
	if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${(result.stderr || result.stdout).trim()}`);
}
