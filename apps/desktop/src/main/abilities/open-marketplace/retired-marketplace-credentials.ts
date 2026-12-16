import { getDesktopCredentialVault } from "../../credentials/desktop-credential-vault.js";

const CREDENTIAL_NAMESPACE = "github-marketplace";
const CREDENTIAL_NAME = "contents-token";

export function removeRetiredMarketplaceCredentials(): void {
	const vault = getDesktopCredentialVault();
	for (const ref of vault.listRefs(CREDENTIAL_NAMESPACE)) {
		if (ref.name === CREDENTIAL_NAME) vault.remove(ref);
	}
}
