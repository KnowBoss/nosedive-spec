import type { GateCtx } from "nosedive-core";
import { i01a13354850c7ba3ba5b8ac41a7b6b11 as listKbDocs } from "nosedive-core";

type Link = Record<string, { rel?: unknown } | null>;

export function i01a193392a16738baef09ca110352814(gate: GateCtx, target: string, from: string, to: string): number {
	const dirs = new Set([...gate.bridge.roots.map((root) => root.dir), gate.doc.kbDir]);
	let changed = 0;
	for (const dir of dirs) {
		for (const linking of listKbDocs(dir)) {
			const patch: Record<string, { rel: string }> = {};
			for (const link of Array.isArray(linking.fm.links) ? (linking.fm.links as Link[]) : []) {
				for (const [key, value] of Object.entries(link ?? {})) {
					if (key.includes(target) && value?.rel === from) patch[key] = { rel: to };
				}
			}
			if (Object.keys(patch).length === 0) continue;
			gate.crud(String(linking.fm.id), "links", patch);
			changed += Object.keys(patch).length;
		}
	}
	return changed;
}
