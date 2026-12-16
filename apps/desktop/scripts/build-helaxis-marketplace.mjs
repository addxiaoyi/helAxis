import { join } from "node:path";
import { buildBundledMarketplace } from "./stage-helaxis-marketplace.mjs";

buildBundledMarketplace(join(import.meta.dirname, "..", ".artifacts", "helaxis-marketplace"));
