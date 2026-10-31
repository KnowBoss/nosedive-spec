// pass --answer <quid> <label>, pass --answer <quid> --own <text> --label <label>, pass --supersede <quid> [--by <decision>]
import assert from "node:assert/strict";
import { test } from "node:test";
import { git, hero, nosedive, ok, source, write } from "../test/harness.ts";

const h = hero();
let count = 0;
const head = () => git(["rev-parse", "HEAD"], h.dir);
const clean = () => git(["status", "--porcelain", "--untracked-files=all"], h.dir) === "";

/** A memo that asks a question, and the question's quid. */
function question(change: Record<string, unknown> = {}) {
	const memo = h.mint("memo", `feat-${++count}`);
	const file = write(h.files, `source-${count}.json`, source({ name: `question-${count}`, ...change }));
	const asked = /asked (\S+) of/.exec(ok(nosedive(["pass", "--ask", memo, file], h.dir)))![1]!;
	return { memo, question: asked };
}
/** A memo that records a decision made, and the decision's quid. */
function decision() {
	const memo = h.mint("memo", `feat-${++count}`);
	const file = write(h.files, `source-${count}.json`, source({ name: `decision-${count}`, gist: "The door is blue", answer: "blue" }));
	return { memo, decision: /decided (\S+) on/.exec(ok(nosedive(["pass", "--decide", memo, file], h.dir)))![1]! };
}
const refused = (args: string[], message: RegExp) => {
	const before = head();
	assert.match(nosedive(["pass", ...args], h.dir).err, message);
	assert.equal(head(), before);
	assert.ok(clean(), "nothing left behind");
};

test("answer makes the question a decision of the chosen means and closes every open.spec link to it, in one commit", () => {
	const { memo, question: id } = question();
	const other = h.mint("memo", `feat-other-${count}`);
	ok(nosedive(["crud", other, "--links", "-"], h.dir, JSON.stringify({ [`self/${id}.md`]: { rel: "open.spec" } })));
	ok(nosedive(["crud", id, "--meta", "-"], h.dir, JSON.stringify({ "deferred-until": "2030-01-01T00:00:00Z" })));
	assert.match(ok(nosedive(["pass", "--answer", id, "red"], h.dir)), /answered question-\d+: red, closing 2 open\.spec links/);
	const text = h.read(id);
	assert.match(text, /^---\nkind: decision\n/);
	assert.match(text, /\ngist: "The door is red"\n/);
	assert.match(text, /\n {2}recommended: blue\n {2}answer: red\n---\n/);
	assert.doesNotMatch(text, /deferred-until/);
	for (const linking of [memo, other]) {
		assert.match(h.read(linking), new RegExp(`self/${id}\\.md:\\n {6}rel: closed\\.spec`));
		assert.doesNotMatch(h.read(linking), /open\.spec/);
	}
	assert.equal(git(["show", "--name-only", "--format=%s", "HEAD"], h.dir).split("\n").filter(Boolean).length, 4, "a subject and the three docs");
	assert.ok(clean());
});

test("answer --own adds the pilot's own option and answers with it", () => {
	const { memo, question: id } = question();
	ok(nosedive(["pass", "--answer", id, "--own", "Leave the door unpainted", "--label", "bare"], h.dir));
	const text = h.read(id);
	assert.match(text, /\ngist: "Leave the door unpainted"\n/);
	assert.match(text, /- label: bare\n {6}means: Leave the door unpainted\n {2}recommended: blue\n {2}answer: bare\n/);
	assert.match(h.read(memo), /rel: closed\.spec/);
});

test("answer refuses a label that is no option, an own label that is one, a decision, and a doc that is no question", () => {
	const { question: id } = question();
	refused(["--answer", id, "green"], /green is none of question-\d+'s options: red, blue/);
	refused(["--answer", id, "--own", "Red, but darker", "--label", "red"], /red is an option of question-\d+ already/);
	refused(["--answer", id], /no gate usage matches/);
	const { decision: decided } = decision();
	refused(["--answer", decided, "red"], /links no answer\.gate/);
	// A memo that links the gate itself is still no question.
	const memo = h.mint("memo", `feat-gated-${++count}`);
	h.gate(memo, "answer");
	refused(["--answer", memo, "red"], /feat-gated-\d+ is no question/);
});

test("supersede turns every closed.spec link to a decision into legacy.spec, and --by links the replacement", () => {
	const { memo, decision: old } = decision();
	const { decision: replacing } = decision();
	assert.match(ok(nosedive(["pass", "--supersede", old, "--by", replacing], h.dir)), /superseded decision-\d+, retiring 1 closed\.spec link/);
	assert.match(h.read(memo), new RegExp(`self/${old}\\.md:\\n {6}rel: legacy\\.spec`));
	assert.doesNotMatch(h.read(memo), /closed\.spec/);
	assert.match(h.read(old), new RegExp(`self/${replacing}\\.md:\\n {6}rel: superseded\\.spec`));
	assert.equal(git(["show", "--name-only", "--format=%s", "HEAD"], h.dir).split("\n").filter(Boolean).length, 3, "a subject and the two docs");
	assert.ok(clean());
	// Without --by it only retires the links.
	const { memo: later, decision: alone } = decision();
	ok(nosedive(["pass", "--supersede", alone], h.dir));
	assert.match(h.read(later), /rel: legacy\.spec/);
	assert.doesNotMatch(h.read(alone), /superseded\.spec/);
});

test("supersede refuses a doc that is no decision, and a --by that is none, is itself, or is no quid", () => {
	const { decision: old } = decision();
	const memo = h.mint("memo", `feat-gated-${++count}`);
	h.gate(memo, "supersede");
	refused(["--supersede", memo], /feat-gated-\d+ is no decision/);
	const { question: asked } = question();
	refused(["--supersede", asked], /links no supersede\.gate/);
	refused(["--supersede", old, "--by", old], /cannot be superseded by itself/);
	refused(["--supersede", old, "--by", memo], /feat-gated-\d+ is no decision/);
	refused(["--supersede", old, "--by", "decision"], /--by takes a decision's quid/);
	refused(["--supersede", old, "--by", "01a19331-0000-7000-8000-000000000000"], /no doc 01a19331-0000-7000-8000-000000000000/);
});
