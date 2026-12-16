export const BUNDLED_MARKETPLACE_SOURCE_ID = "helaxis-local";

export const DEFAULT_MARKETPLACE_SOURCE_ID = BUNDLED_MARKETPLACE_SOURCE_ID;

export const BUNDLED_MARKETPLACE_SOURCE = {
	id: BUNDLED_MARKETPLACE_SOURCE_ID,
	name: "helAxis",
	type: "bundled",
	enabled: true,
	builtin: true,
	autoUpdate: false,
	priority: 0,
	createdAt: "1970-01-01T00:00:00.000Z",
	updatedAt: "1970-01-01T00:00:00.000Z",
} as const;
