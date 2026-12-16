import { PresetProviderRowView } from "@vetta-org/theme-ui/settings";
import { ProviderIcon } from "@vetta-org/theme-ui/shared";
import { useTranslation } from "react-i18next";
import { PresetProviderModelsList } from "./PresetProviderModelsList";
import type {
	PresetProviderRow as PresetProviderRowModel,
	PresetProvidersSectionLabels,
} from "./usePresetProvidersSectionModel";

export function PresetProviderRow({
	row,
	draftKey,
	gatewayUrl,
	onGatewayUrlChange,
	saving,
	labels,
	onToggleExpanded,
	onToggleEditor,
	onDraftKeyChange,
	onAdopt,
	onToggleEnabled,
	onRemove,
	onRefreshModels,
	onCopyApiKey,
	onOpenManagedGuide,
}: {
	row: PresetProviderRowModel;
	draftKey: string;
	gatewayUrl?: string;
	onGatewayUrlChange?: (address: string) => void;
	saving: boolean;
	labels: PresetProvidersSectionLabels;
	onToggleExpanded: (row: PresetProviderRowModel) => void;
	onToggleEditor: (row: PresetProviderRowModel) => void;
	onDraftKeyChange: (rowId: string, key: string) => void;
	onAdopt: (row: PresetProviderRowModel) => Promise<void>;
	onToggleEnabled: (row: PresetProviderRowModel, next: boolean) => Promise<void>;
	onRemove: (row: PresetProviderRowModel) => Promise<void>;
	onRefreshModels: (row: PresetProviderRowModel) => Promise<void>;
	onCopyApiKey: (row: PresetProviderRowModel) => Promise<void>;
	onOpenManagedGuide: () => void;
}): JSX.Element {
	const { t } = useTranslation("settings");
	const gateway = row.id === "magpie" && !row.managedBy && onGatewayUrlChange
		? { label: t("magpieGatewayUrl"), value: gatewayUrl ?? "", onChange: onGatewayUrlChange }
		: undefined;
	return (
		<PresetProviderRowView
			row={row}
			gateway={gateway}
			draftKey={draftKey}
			saving={saving}
			labels={labels}
			onToggleExpanded={() => onToggleExpanded(row)}
			onToggleEditor={() => onToggleEditor(row)}
			onDraftKeyChange={(key) => onDraftKeyChange(row.id, key)}
			onAdopt={() => void onAdopt(row)}
			onToggleEnabled={(next) => void onToggleEnabled(row, next)}
			onRemove={() => void onRemove(row)}
			onRefreshModels={() => void onRefreshModels(row)}
			onCopyApiKey={() => void onCopyApiKey(row)}
			onOpenManagedGuide={row.id === "magpie" ? onOpenManagedGuide : undefined}
			icon={<ProviderIcon symbol={row.icon} className="h-7 w-7 shrink-0" />}
			modelsList={<PresetProviderModelsList row={row} labels={labels} />}
		/>
	);
}
