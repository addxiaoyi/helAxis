import { atom } from "jotai";

export type MagpieHandoverDialogState = { readonly reason: "guide" };

export const magpieHandoverDialogAtom = atom<MagpieHandoverDialogState | null>(null);
