// @vitest-environment jsdom
import settings from "@/shared/i18n/locales/zh/settings.json";
import { updaterStateAtom } from "@shared/store/updater-atoms";
import { cleanup, render, screen } from "@testing-library/react";
import { createInstance } from "i18next";
import { createStore, Provider } from "jotai";
import { I18nextProvider } from "react-i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AboutSettings } from "./AboutSettings";

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

async function renderAbout() {
	const i18n = createInstance();
	await i18n.init({ lng: "zh", resources: { zh: { settings } } });
	const store = createStore();
	store.set(updaterStateAtom, { currentVersion: "0.6.49", phase: "idle" });
	vi.stubGlobal("vetta", {
		appIcon: { get: async () => "default", onChanged: () => () => {} },
	});
	render(
		<Provider store={store}>
			<I18nextProvider i18n={i18n}>
				<AboutSettings />
			</I18nextProvider>
		</Provider>,
	);
}

describe("AboutSettings", () => {
	it("图标下方显示当前版本，版本分区里能看版本介绍和检查更新", async () => {
		await renderAbout();
		expect(screen.getByText("版本 0.6.49")).toBeTruthy();
		expect(screen.getByRole("button", { name: settings.updaterViewCurrent })).toBeTruthy();
		expect(screen.getByTestId("updater-check")).toBeTruthy();
	});

	it("关于页没有项目推广或社区外链", async () => {
		await renderAbout();
		expect(screen.getAllByRole("button")).toHaveLength(2);
		expect(screen.queryByRole("link")).toBeNull();
	});
});
