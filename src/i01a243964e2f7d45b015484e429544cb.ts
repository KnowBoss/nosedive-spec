import type { ActionCall } from "nosedive-core";
import { i754f75eadc9353c8817ef25cb26af925 } from "./i754f75eadc9353c8817ef25cb26af925.ts";

export async function i01a243964e2f7d45b015484e429544cb(call: ActionCall): Promise<void> {
	switch (call.usage) {
		case "u754f75eadc9353c8817ef25cb26af925": // version <feat>
			return i754f75eadc9353c8817ef25cb26af925(call.args, call.ctx);
		default:
			throw new Error(`version has no impl for ${call.usage}`);
	}
}
