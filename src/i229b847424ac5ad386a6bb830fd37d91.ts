import type { Ctx, GateCtx } from "nosedive-core";
import { i01a19339225579639a9aaf46cb211ed6 as mintRecord } from "./i01a19339225579639a9aaf46cb211ed6.ts";

export async function i229b847424ac5ad386a6bb830fd37d91(gate: GateCtx, ctx: Ctx): Promise<void> {
	const id = await mintRecord(gate, ctx, "decision", String(gate.args.source));
	gate.out(`decided ${id} on ${String(gate.doc.fm.name)}`);
}
