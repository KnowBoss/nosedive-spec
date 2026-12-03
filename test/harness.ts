import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { after } from "node:test";

/** The cape under test: the directory above this one. */
const CAPE = resolve(import.meta.dirname, "..");
const GATES = { ask: "01a19339-0927-7c16-a170-ba37981637a8", answer: "01a19339-0c68-7a56-88bd-a61f692d74f7", supersede: "01a19339-1374-77d1-820b-a3dea24742be", decide: "01a19339-1cdf-71d4-ab77-132cecd88091" };

const OPTIONS = { type: "array", minItems: 2, items: { type: "object", additionalProperties: false, required: ["label", "means"], properties: { label: { type: "string", minLength: 1 }, means: { type: "string", minLength: 1 } } } };
/** Each kind with a Done when is passing work, as a hero's question is; the rest are durable. */
const DONE_WHEN: Record<string, string> = { question: "It is answered." };
const KINDS = {
	question: { schema: { type: "object", additionalProperties: false, required: ["options", "recommended"], properties: { options: OPTIONS, recommended: { type: "string", minLength: 1 }, "deferred-until": { type: "string" } } } },
	decision: { schema: { type: "object", additionalProperties: false, required: ["options", "answer"], properties: { options: OPTIONS, recommended: { type: "string", minLength: 1 }, answer: { type: "string", minLength: 1 } } } },
	memo: { schema: { type: "object", additionalProperties: true } },
};

export type Run = { code: number; out: string; err: string };

/** Runs the installed nosedive against a scratch hero, which is never the user's. */
export function nosedive(args: string[], cwd: string, input = ""): Run {
	const windows = process.platform === "win32";
	const quoted = windows ? args.map((arg) => (/[\s"]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg)) : args;
	const env = { ...process.env, NODE_TEST_CONTEXT: undefined, NOSEDIVE_HERO: undefined, NOSEDIVE_AT: undefined };
	const result = spawnSync("nosedive", quoted, { cwd, input, encoding: "utf8", shell: windows, env: env as NodeJS.ProcessEnv });
	return { code: result.status ?? 1, out: (result.stdout ?? "").trim(), err: (result.stderr ?? "").trim() };
}

export function ok(result: Run): string {
	assert.equal(result.code, 0, result.err);
	return result.out;
}

export function git(args: string[], cwd: string): string {
	const result = spawnSync("git", args, { cwd, encoding: "utf8" });
	assert.equal(result.status, 0, `git ${args.join(" ")}: ${result.stderr}`);
	return result.stdout.trim();
}

const quid = (output: string) => basename(output.split("\n").at(-1)!, ".md");

export type Hero = {
	dir: string;
	/** Where sources are written, outside the repo. */
	files: string;
	/** Mints a doc of the hero's kind and returns its quid. */
	mint(kind: "memo" | "question" | "decision", name: string): string;
	/** The text of a doc. */
	read(id: string): string;
	/** Links the gate of the spec cape from a doc, as the kind would. */
	gate(id: string, sect: keyof typeof GATES): void;
};

/** A scratch hero with the spec cape attached and its gates linked from the kinds a pilot would link them from. */
export function hero(): Hero {
	const dir = mkdtempSync(join(tmpdir(), "spec-cape-"));
	const files = mkdtempSync(join(tmpdir(), "spec-cape-files-"));
	after(() => rmSync(dir, { recursive: true, force: true }));
	after(() => rmSync(files, { recursive: true, force: true }));
	git(["init", "-q", "-b", "main"], dir);
	git(["config", "user.name", "Spec Test"], dir);
	git(["config", "user.email", "spec@example.com"], dir);
	ok(nosedive(["seed", "--workspace"], dir));
	const kinds = Object.fromEntries(Object.entries(KINDS).map(([name, meta]) => [name, quid(ok(nosedive(["crud", "core:kind", `a ${name}`, "--name", name, "--meta", "-"], dir, JSON.stringify(meta))))]));
	for (const [name, doneWhen] of Object.entries(DONE_WHEN)) ok(nosedive(["crud", kinds[name]!, "--section", "Done when", "-"], dir, `${doneWhen}\n`));
	cpSync(CAPE, join(dir, "capes", "spec"), { recursive: true, filter: (path) => !/[\\/](node_modules|\.git)$|\.nosedive[\\/](capes|cache|local)/.test(path) });
	git(["add", "-A"], dir);
	git(["commit", "-qm", "spec cape"], dir);
	// The copy is seeded already; seed lists its root in the hero, as a pilot with a cape of their own would.
	ok(nosedive(["--at", "capes/spec", "seed", "--migrate"], dir));
	ok(nosedive(["pass", "--attach-cape", "capes/spec"], dir));
	const link = (id: string, sect: keyof typeof GATES): void => void ok(nosedive(["crud", id, "--links", "-"], dir, JSON.stringify({ [`capes/spec/kb/${GATES[sect]}.md`]: { rel: `${sect}.gate` } })));
	link(kinds.question!, "answer");
	link(kinds.decision!, "supersede");
	link(kinds.memo!, "ask");
	link(kinds.memo!, "decide");
	const read = (id: string) => readFileSync(join(dir, "kb", `${id}.md`), "utf8");
	return {
		dir,
		files,
		mint: (kind, name) => quid(ok(nosedive(["crud", kind, `A ${kind}`, "--name", name], dir))),
		read,
		gate: link,
	};
}

/** What a source gives, which tests spoil one field at a time. */
export function source(change: Record<string, unknown> = {}): string {
	const base = { name: "pick-a-color", gist: "Which color should the door be?", options: [{ label: "red", means: "The door is red" }, { label: "blue", means: "The door is blue" }], recommended: "blue", body: "The door needs paint." };
	return JSON.stringify(Object.fromEntries(Object.entries({ ...base, ...change }).filter(([, value]) => value !== undefined)));
}

export function write(dir: string, file: string, text: string): string {
	const path = join(dir, file);
	writeFileSync(path, text);
	return path;
}
