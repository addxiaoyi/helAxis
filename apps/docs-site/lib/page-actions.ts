import { getDocsMessages, type DocsLanguage } from "./i18n";

export interface PageActionLink {
	id: "markdown";
	href: string;
	label: string;
	external: boolean;
}

export type PageActionLanguage = DocsLanguage;

export function buildPageActionLinks(input: {
	markdownUrl: string;
	language?: PageActionLanguage;
}): PageActionLink[] {
	const language = input.language ?? "zh";
	const text = getDocsMessages(language);

	return [
		{
			id: "markdown",
			href: input.markdownUrl,
			label: text.viewMarkdown,
			external: false,
		},
	];
}
