// version <feat>
import assert from "node:assert/strict";
import { test } from "node:test";
import { hero, nosedive, ok } from "../test/harness.ts";
import { specVersion } from "./i754f75eadc9353c8817ef25cb26af925.ts";

test("a spec's version is its Spec section's digest, subsections in, whitespace at line ends and edges aside", () => {
	const body = "# Feat\n\nIntro.\n\n## Spec\n\nGreets by name.\n\n### Thing\n\nAlso waves.\n\n## Code\n\nx\n";
	const version = specVersion(body)!;
	assert.match(version, /^[0-9a-f]{12}$/);
	assert.equal(specVersion(body.replace("Greets by name.", "Greets by name.   ").replace("## Spec\n\n", "## Spec\n\n\n")), version, "trailing space and blank edges don't count");
	assert.equal(specVersion(body.replace("## Code\n\nx\n", "## Code\n\ny\n")), version, "other sections don't count");
	assert.notEqual(specVersion(body.replace("Also waves.", "Also bows.")), version, "a subsection does");
	assert.equal(specVersion("# Feat\n\nNo spec.\n"), undefined);
});

test("version prints the feat's spec version and which docs under it name it, by quid or by name", () => {
	const h = hero();
	const feat = h.mint("memo", "greeting");
	const refused = nosedive(["version", feat], h.dir);
	assert.equal(refused.code, 1);
	assert.match(refused.err, /greeting has no ## Spec section/);

	ok(nosedive(["crud", feat, "--section", "Spec", "-"], h.dir, "Greets by name.\n"));
	const first = /at ([0-9a-f]{12})/.exec(ok(nosedive(["version", feat], h.dir)))![1]!;
	assert.equal(ok(nosedive(["version", "greeting"], h.dir)), `spec of greeting at ${first}\nnothing under greeting names spec ${first} in its meta.spec`);

	const goal = h.mint("memo", "implement-greeting");
	ok(nosedive(["crud", goal, "--meta:spec", first], h.dir));
	ok(nosedive(["crud", feat, "--links", "-"], h.dir, JSON.stringify({ [`kb/${goal}.md`]: { rel: "child.feat" } })));
	assert.equal(ok(nosedive(["version", feat], h.dir)), `spec of greeting at ${first}\nimplements ${first}: memo implement-greeting (${goal})\nnothing to shape: implement-greeting already plans spec ${first}`, "unchanged: something implements it, and the last line says there is nothing to shape");
	ok(nosedive(["crud", feat, "--section", "Spec", "-"], h.dir, "Greets by name.\n\n### Waves\n\nIt waves too.\n"));
	const second = /at ([0-9a-f]{12})/.exec(ok(nosedive(["version", feat], h.dir)))![1]!;
	assert.notEqual(second, first);
	assert.equal(ok(nosedive(["version", feat], h.dir)), `spec of greeting at ${second}\nnothing under greeting names spec ${second} in its meta.spec\nolder ${first}: memo implement-greeting (${goal})`);

	for (const name of ["build-waves", "also-waves"]) {
		const plan = h.mint("memo", name);
		ok(nosedive(["crud", plan, "--meta:spec", second], h.dir));
		ok(nosedive(["crud", feat, "--links", "-"], h.dir, JSON.stringify({ [`kb/${plan}.md`]: { rel: "child.feat" } })));
	}
	const lines = ok(nosedive(["version", feat], h.dir)).split("\n");
	assert.match(lines.at(-1)!, new RegExp(`^nothing to shape: (build-waves, also-waves|also-waves, build-waves) already plan spec ${second}$`), "the last line, naming every plan of the version");
	assert.equal(lines.filter((line) => line.startsWith(`older ${first}`)).length, 1, "the other lines stay");
});
