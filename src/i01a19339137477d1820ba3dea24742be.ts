import type { ActionCall } from "nosedive-core";
import { i9d0c6289fcd0559c8825cd7fb2d5c44f } from "./i9d0c6289fcd0559c8825cd7fb2d5c44f.ts";

export async function i01a19339137477d1820ba3dea24742be(call: ActionCall): Promise<void> {
	switch (call.usage) {
		case "u9d0c6289fcd0559c8825cd7fb2d5c44f": // pass --supersede <quid> [--by <decision>]
			return i9d0c6289fcd0559c8825cd7fb2d5c44f(call.gate!);
		default:
			throw new Error(`supersede has no impl for ${call.usage}`);
	}
}
