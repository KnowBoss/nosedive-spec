import type { ActionCall } from "nosedive-core";
import { i2bb7add81b6e5fa3b28a683173a9e12f } from "./i2bb7add81b6e5fa3b28a683173a9e12f.ts";

export async function i01a1933909277c16a170ba37981637a8(call: ActionCall): Promise<void> {
	switch (call.usage) {
		case "u2bb7add81b6e5fa3b28a683173a9e12f": // pass --ask <quid> <source>
			return i2bb7add81b6e5fa3b28a683173a9e12f(call.gate!, call.ctx);
		default:
			throw new Error(`ask has no impl for ${call.usage}`);
	}
}
