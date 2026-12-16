import { useAppIcon } from "@shared/hooks/useAppIcon";
import { useUpdateCheckerModel } from "@shared/hooks/useUpdateCheckerModel";
import { UpdateCheckerAction } from "@vetta-org/theme-ui/overlays";
import { AboutSettingsView } from "@vetta-org/theme-ui/settings";
import { useTranslation } from "react-i18next";
import { APP_ICON_PREVIEWS } from "../app-icon-previews";
import { SETTINGS_SECTION } from "../registry";
import { useSettingsPageHeader } from "./useSettingsPageHeader";
import { SquircleIcon } from "./SquircleIcon";

export function AboutSettings(): JSX.Element {
	const { t } = useTranslation(["settings", "common"]);
	const { iconId } = useAppIcon();
	const updates = useUpdateCheckerModel();
	useSettingsPageHeader({ title: t("tabAbout") });

	return (
		<AboutSettingsView
			appIcon={<SquircleIcon src={APP_ICON_PREVIEWS[iconId]} className="size-20" />}
			appName={t("common:appName")}
			versionText={updates.currentVersion ? t("aboutVersion", { version: updates.currentVersion }) : ""}
			labels={{
				version: t(SETTINGS_SECTION["about-version"].titleKey),
				currentVersion: t("appVersion"),
			}}
			sections={{
				version: SETTINGS_SECTION["about-version"],
			}}
			updatesDescription={updates.statusText}
			updatesAction={
				<UpdateCheckerAction
					checking={updates.checking}
					labels={updates.labels}
					onCheck={updates.onCheck}
					onViewCurrent={updates.onViewCurrent}
					phase={updates.phase}
					progress={updates.progress}
				/>
			}
		/>
	);
}
