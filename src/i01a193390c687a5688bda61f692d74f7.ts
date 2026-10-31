import type { ActionCall } from "nosedive-core";
import { i6cff74263df35f93a31d250bf869b851 } from "./i6cff74263df35f93a31d250bf869b851.ts";
import { i2e007c1203865387a975150a2fc4ba63 } from "./i2e007c1203865387a975150a2fc4ba63.ts";

export async function i01a193390c687a5688bda61f692d74f7(call: ActionCall): Promise<void> {
	switch (call.usage) {
		case "u6cff74263df35f93a31d250bf869b851": // pass --answer <quid> <label>
			return i6cff74263df35f93a31d250bf869b851(call.gate!);
		case "u2e007c1203865387a975150a2fc4ba63": // pass --answer <quid> --own <text> --label <label>
			return i2e007c1203865387a975150a2fc4ba63(call.gate!);
		default:
			throw new Error(`answer has no impl for ${call.usage}`);
	}
}
