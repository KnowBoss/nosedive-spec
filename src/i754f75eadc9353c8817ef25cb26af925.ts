import { createHash } from "node:crypto";
import type { Args, Ctx } from "nosedive-core";
import { i01a1335485c67c95b7efdf2f0e03cfd6 as findBridge, i01a138b2b8ee703cab227b010f588b6a as locateKbDoc, i01a13354850c7ba3ba5b8ac41a7b6b11 as listKbDocs } from "nosedive-core";

const QUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;

/**
 * Prints the version of a feat's spec: the first 12 hex of the sha256 of its `## Spec` section, subsections included, each line's
 * trailing space and the section's blank edges trimmed, so rewording changes it and reflowing whitespace does not. Then each doc the
 * feat links by a rel ending `.feat` whose `meta.spec` names a version: those naming this one first, as `implements`, the rest as
 * `older`; or that nothing under the feat names this version, so nothing has been planned against it yet. When something names this
 * version, the last line says `nothing to shape: <names> already plan(s) spec <version>`.
 *
 * @param args What the usage matched: <feat>, a quid, a path ending `<quid>.md`, or a doc's name in the hero's roots.
 * @param ctx Where it runs, and how it reads and prints.
 * @returns Nothing; it throws to fail.
 */
export async function i754f75eadc9353c8817ef25cb26af925(args: Args, ctx: Ctx): Promise<void> {
	const hero = findBridge(ctx.cwd);
	if (!hero) throw new Error("not in a nosedive repo: run it from a hero");
	const ref = String(args.feat ?? "");
	const feat = resolve(hero, ref);
	const name = String(feat.fm.name ?? feat.fm.id);
	const version = specVersion(feat.body);
	if (version === undefined) throw new Error(`${name} has no ## Spec section: write one with \`nosedive crud ${String(feat.fm.id)} --section Spec -\``);
	const under = linked(hero, feat.fm.links).flatMap((doc) => {
		const spec = (doc.fm.meta as { spec?: unknown } | undefined)?.spec;
		return typeof spec === "string" && spec !== "" ? [{ doc, spec }] : [];
	});
	const lines = [`spec of ${name} at ${version}`];
	const current = under.filter((each) => each.spec === version);
	const older = under.filter((each) => each.spec !== version);
	if (current.length === 0) lines.push(`nothing under ${name} names spec ${version} in its meta.spec`);
	for (const { doc } of current) lines.push(`implements ${version}: ${describe(doc)}`);
	for (const { doc, spec } of older) lines.push(`older ${spec}: ${describe(doc)}`);
	// The last line, so an agent shaping the feat cannot miss that there is nothing to do (version-says-nothing-to-shape).
	if (current.length > 0) lines.push(`nothing to shape: ${current.map(({ doc }) => String(doc.fm.name ?? doc.fm.id)).join(", ")} already ${current.length === 1 ? "plans" : "plan"} spec ${version}`);
	ctx.out(lines.join("\n"));
}

/** The version of a body's `## Spec` section, or undefined when it has none. */
export function specVersion(body: string): string | undefined {
	const lines = body.replace(/\r\n/g, "\n").split("\n");
	const start = lines.findIndex((line) => /^##\s+spec\s*$/i.test(line));
	if (start < 0) return undefined;
	const rest = lines.slice(start + 1);
	const end = rest.findIndex((line) => /^#{1,2}\s/.test(line));
	const section = (end < 0 ? rest : rest.slice(0, end)).map((line) => line.trimEnd()).join("\n").trim();
	return createHash("sha256").update(section).digest("hex").slice(0, 12);
}

type Found = NonNullable<ReturnType<typeof locateKbDoc>>;

function resolve(hero: NonNullable<ReturnType<typeof findBridge>>, ref: string): Found {
	const quid = QUID.exec(ref)?.[0];
	if (quid) {
		const doc = locateKbDoc(hero, quid);
		if (!doc) throw new Error(`no doc ${ref} here`);
		return doc;
	}
	const named = hero.roots.flatMap((root) => listKbDocs(root.dir)).filter((doc) => doc.fm.name === ref);
	if (named.length !== 1) throw new Error(named.length === 0 ? `no doc named ${ref} in the hero's roots` : `${named.length} docs are named ${ref}: name it by its quid`);
	return locateKbDoc(hero, String(named[0]!.fm.id))!;
}

/** The docs a doc's links reach by a rel ending `.feat`. */
function linked(hero: NonNullable<ReturnType<typeof findBridge>>, links: unknown): Found[] {
	const found: Found[] = [];
	for (const entry of Array.isArray(links) ? links : []) {
		for (const [path, value] of Object.entries((entry ?? {}) as Record<string, unknown>)) {
			const rel = (value as { rel?: unknown } | null)?.rel;
			const quid = QUID.exec(path)?.[0];
			if (typeof rel !== "string" || !rel.endsWith(".feat") || !quid) continue;
			const doc = locateKbDoc(hero, quid);
			if (doc) found.push(doc);
		}
	}
	return found;
}

function describe(doc: Found): string {
	return `${String(doc.fm.kind)} ${String(doc.fm.name ?? doc.fm.id)} (${String(doc.fm.id)})`;
}
