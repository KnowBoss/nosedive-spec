import type { Ctx, GateCtx } from "nosedive-core";
import { i01a19339225579639a9aaf46cb211ed6 as mintRecord } from "./i01a19339225579639a9aaf46cb211ed6.ts";

export async function i2bb7add81b6e5fa3b28a683173a9e12f(gate: GateCtx, ctx: Ctx): Promise<void> {
	const id = await mintRecord(gate, ctx, "question", String(gate.args.source));
	gate.out(`asked ${id} of ${String(gate.doc.fm.name)}`);
}
