import { magpieHandoverDialogAtom } from "@shared/store/magpie-handover-atoms";
import { showToast } from "@shared/store/toast-atoms";
import type { MagpieHandoverDialogViewLabels } from "@vetta-org/theme-ui/overlays";
import { useAtom } from "jotai";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export const MAGPIE_PLUGIN_NAME = "magpie gateway-key add helAxis";
const COPIED_RESET_MS = 1600;

export interface MagpieHandoverDialogModel {
	readonly visible: boolean;
	readonly defaultModelCleared: boolean;
	readonly noProvidersLeft: boolean;
	readonly copied: boolean;
	readonly labels: MagpieHandoverDialogViewLabels;
	readonly onCopyPluginName: () => void;
	readonly onOpenGuide: () => void;
	readonly onClose: () => void;
}

export function useMagpieHandoverDialogModel(): MagpieHandoverDialogModel {
	const { t } = useTranslation("common");
	const [state, setState] = useAtom(magpieHandoverDialogAtom);
	const [copied, setCopied] = useState(false);
	const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => () => {
		if (copiedTimer.current) clearTimeout(copiedTimer.current);
	}, []);

	const onCopyPluginName = useCallback(() => {
		void navigator.clipboard
			.writeText(MAGPIE_PLUGIN_NAME)
			.then(() => {
				setCopied(true);
				if (copiedTimer.current) clearTimeout(copiedTimer.current);
				copiedTimer.current = setTimeout(() => setCopied(false), COPIED_RESET_MS);
			})
			.catch(() => showToast({ variant: "error", message: t("magpieHandover.copyFailed") }));
	}, [t]);

	const onClose = useCallback(() => setState(null), [setState]);

	return {
		visible: state !== null,
		defaultModelCleared: false,
		noProvidersLeft: false,
		copied,
		labels: {
			eyebrow: t("magpieHandover.guideEyebrow"),
			title: t("magpieHandover.guideTitle"),
			description: t("magpieHandover.guideDescription"),
			stepInstall: t("magpieHandover.stepInstall"),
			stepConnect: t("magpieHandover.stepConnect"),
			stepUse: t("magpieHandover.stepUse"),
			pluginName: MAGPIE_PLUGIN_NAME,
			pluginPublisher: t("magpieHandover.pluginPublisher"),
			copy: t("magpieHandover.copy"),
			copied: t("magpieHandover.copied"),
			primary: t("magpieHandover.primary"),
			close: t("magpieHandover.close"),
		},
		onCopyPluginName,
		onOpenGuide: onClose,
		onClose,
	};
}
