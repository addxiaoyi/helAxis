import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { stripReleaseNoteHeader } from "../shared/release-note-header.js";
import { type ReleaseNoteLanguage, selectReleaseNoteLanguage } from "../shared/release-note-language.js";

export { stripReleaseNoteHeader };

const IMAGE_MIME: Record<string, string> = {
	".webp": "image/webp",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".gif": "image/gif",
	".avif": "image/avif",
};

/** 当前版本发布说明的语言分段和离线图片映射。 */
export function readCurrentReleaseNote(options: {
	readonly version: string;
	readonly isPackaged: boolean;
	readonly resourcesPath: string;
	readonly cwd: string;
	readonly language: ReleaseNoteLanguage;
}): string | undefined {
	const fileName = `v${options.version}.md`;
	const filePath = options.isPackaged
		? join(options.resourcesPath, "release-notes", fileName)
		: join(options.cwd, "..", "..", ".github", "release-notes", fileName);
	if (!existsSync(filePath)) return undefined;
	try {
		const markdown = stripReleaseNoteHeader(
			selectReleaseNoteLanguage(readFileSync(filePath, "utf-8"), options.language),
		);
		if (!markdown) return undefined;
		const imagesDir = join(
			options.isPackaged ? options.resourcesPath : join(options.cwd, "resources"),
			"release-notes",
			"images",
			`v${options.version}`,
		);
		return inlineReleaseImages(markdown, imagesDir);
	} catch {
		return undefined;
	}
}

function inlineReleaseImages(markdown: string, imagesDir: string): string {
	return markdown.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (match, alt: string, source: string) => {
		if (/^data:/i.test(source)) return match;
		if (/^https?:\/\//i.test(source)) return "";
		const name = source.trim();
		if (!name || name.includes("/") || name.includes("\\")) return match;
		const mime = IMAGE_MIME[extname(name).toLowerCase()];
		const file = join(imagesDir, name);
		if (!mime || !existsSync(file)) return "";
		try {
			return `![${alt}](data:${mime};base64,${readFileSync(file).toString("base64")})`;
		} catch {
			return match;
		}
	});
}
