import { MagpieHandoverDialogView } from "@vetta-org/theme-ui/overlays";
import { ProviderIcon } from "@vetta-org/theme-ui/shared";
import { useTranslation } from "react-i18next";
import { useMagpieHandoverDialogModel } from "./useMagpieHandoverDialogModel";

export function MagpieHandoverDialog(): JSX.Element {
	const { t } = useTranslation("common");
	const model = useMagpieHandoverDialogModel();
	return (
		<MagpieHandoverDialogView
			{...model}
			vettaIcon={<img src="./icon.png" alt={t("appName")} draggable={false} className="size-full object-cover select-none" />}
			magpieIcon={<ProviderIcon symbol="magpie" className="size-10" />}
		/>
	);
}
