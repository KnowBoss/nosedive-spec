// pass --ask <quid> <source>, pass --decide <quid> <source>
import assert from "node:assert/strict";
import { test } from "node:test";
import { git, hero, nosedive, ok, source, write } from "../test/harness.ts";

const h = hero();
let count = 0;
/** A fresh memo to ask about, with the source file for a record about it. */
function setup(change: Record<string, unknown> = {}) {
	const memo = h.mint("memo", `feat-${++count}`);
	return { memo, file: write(h.files, `source-${count}.json`, source(change)) };
}
/** Whether a refused pass left the repo as it was: no new commit, nothing changed or untracked. */
const untouched = (head: string) => git(["rev-parse", "HEAD"], h.dir) === head && git(["status", "--porcelain", "--untracked-files=all"], h.dir) === "";
const head = () => git(["rev-parse", "HEAD"], h.dir);

test("ask mints a question titled by its gist and links it open.spec, in one commit", () => {
	const { memo, file } = setup();
	const out = ok(nosedive(["pass", "--ask", memo, file], h.dir));
	const id = /asked (\S+) of/.exec(out)![1]!;
	assert.match(out, /gate ask: passed/);
	assert.equal(
		h.read(id),
		'---\nkind: question\nid: ' + id + '\nname: pick-a-color\ngist: "Which color should the door be?"\nmeta:\n  options:\n    - label: red\n      means: The door is red\n    - label: blue\n      means: The door is blue\n  recommended: blue\n---\n\n# Which color should the door be?\n\nThe door needs paint.\n',
	);
	assert.match(h.read(memo), new RegExp(`links:\\n {2}- self/${id}\\.md:\\n {6}rel: open\\.spec\\n`));
	assert.equal(git(["show", "--name-only", "--format=%s", "HEAD"], h.dir).split("\n").filter(Boolean).length, 3, "a subject and the two docs");
	assert.equal(git(["status", "--porcelain", "--untracked-files=all"], h.dir), "");
});

test("ask reads its source from stdin, as YAML too", () => {
	const memo = h.mint("memo", "feat-stdin");
	const yaml = "name: from-stdin\ngist: Asked on stdin?\noptions:\n  - {label: a, means: Do a}\n  - {label: b, means: Do b}\nrecommended: a\nbody: Why not.\n";
	assert.match(ok(nosedive(["pass", "--ask", memo, "-"], h.dir, yaml)), /asked /);
	assert.match(h.read(memo), /rel: open\.spec/);
});

test("ask refuses a source that is no mapping, lacks a field, or is wrong, writing and committing nothing", () => {
	const refusals: [Record<string, unknown>, RegExp][] = [
		[{ name: undefined }, /gives no name/],
		[{ gist: undefined }, /gives no gist/],
		[{ body: undefined }, /gives no body/],
		[{ recommended: undefined }, /gives no recommended/],
		[{ options: undefined }, /no options, or fewer than two/],
		[{ options: [{ label: "red", means: "The door is red" }] }, /no options, or fewer than two/],
		[{ options: [{ label: "red" }, { label: "blue", means: "Blue" }] }, /option 1 gives no label and means/],
		[{ options: [{ label: "red", means: "Red" }, { label: "red", means: "Also red" }] }, /label red is given twice/],
		[{ recommended: "green" }, /recommended green is none of the labels: red, blue/],
		[{ answer: "blue" }, /a question has no answer/],
		[{ colour: "blue" }, /a field colour/],
	];
	for (const [change, message] of refusals) {
		const { memo, file } = setup(change);
		const before = head();
		const run = nosedive(["pass", "--ask", memo, file], h.dir);
		assert.notEqual(run.code, 0);
		assert.match(run.err, message);
		assert.ok(untouched(before), `${message} left something behind`);
	}
	const { memo } = setup();
	const before = head();
	assert.match(nosedive(["pass", "--ask", memo, write(h.files, "list.json", "[1]")], h.dir).err, /the source is no mapping/);
	assert.ok(untouched(before));
});

test("ask refuses a name another doc of the kb has, and a doc whose kind links no ask gate", () => {
	const { memo, file } = setup({ name: "dup-name" });
	const question = /asked (\S+) of/.exec(ok(nosedive(["pass", "--ask", memo, file], h.dir)))![1]!;
	const again = setup({ name: "dup-name" });
	assert.match(nosedive(["pass", "--ask", again.memo, again.file], h.dir).err, /a doc named dup-name is in .* already/);
	assert.match(nosedive(["pass", "--ask", question, again.file], h.dir).err, /links no ask\.gate/);
	assert.match(nosedive(["pass", "--ask", memo], h.dir).err, /no gate usage matches/);
});

test("decide mints a decision with its answer and links it closed.spec", () => {
	const { memo, file } = setup({ name: "decided-color", gist: "The door is blue", answer: "blue" });
	const out = ok(nosedive(["pass", "--decide", memo, file], h.dir));
	const id = /decided (\S+) on/.exec(out)![1]!;
	assert.match(h.read(id), /^---\nkind: decision\nid: \S+\nname: decided-color\ngist: "The door is blue"\nmeta:\n {2}options:\n[^]*recommended: blue\n {2}answer: blue\n---\n\n# The door is blue\n\nThe door needs paint\.\n$/);
	assert.match(h.read(memo), new RegExp(`self/${id}\\.md:\\n {6}rel: closed\\.spec`));
	assert.equal(git(["status", "--porcelain", "--untracked-files=all"], h.dir), "");
});

test("decide refuses a source with no answer, or an answer that is no label, and anything ask refuses", () => {
	for (const [change, message] of [
		[{}, /gives no answer/],
		[{ answer: "green" }, /answer green is none of the labels: red, blue/],
		[{ answer: "red", options: [{ label: "red", means: "Red" }] }, /fewer than two/],
		[{ answer: "red", name: undefined }, /gives no name/],
	] as [Record<string, unknown>, RegExp][]) {
		const { memo, file } = setup(change);
		const before = head();
		assert.match(nosedive(["pass", "--decide", memo, file], h.dir).err, message);
		assert.ok(untouched(before), `${message} left something behind`);
	}
});
