import type { ActionCall } from "nosedive-core";
import { i229b847424ac5ad386a6bb830fd37d91 } from "./i229b847424ac5ad386a6bb830fd37d91.ts";

export async function i01a193391cdf71d4ab77132cecd88091(call: ActionCall): Promise<void> {
	switch (call.usage) {
		case "u229b847424ac5ad386a6bb830fd37d91": // pass --decide <quid> <source>
			return i229b847424ac5ad386a6bb830fd37d91(call.gate!, call.ctx);
		default:
			throw new Error(`decide has no impl for ${call.usage}`);
	}
}
