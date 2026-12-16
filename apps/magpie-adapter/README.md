# helAxis Magpie adapter

This package maintains helAxis compatibility with Magpie. It adapts Magpie's
model list and routing groups to the existing local Agent provider format and
points its Library resources at the helAxis Agent directory.

For a direct desktop connection, start Magpie, use an existing gateway key or
run `magpie gateway-key add helAxis` locally, then enter the key in **Settings →
Models → Magpie**. The default gateway is `http://127.0.0.1:3425/v1`. This
path uses the built-in OpenAI-compatible provider independently of this module.

## Build from the repository root

```sh
bun run --cwd apps/magpie-adapter build
```

The build writes `apps/magpie-adapter/dist/index.js`, the entry declared by the
`magpie.agent` package metadata. The adapter writes only the Magpie-owned
provider entry and leaves unrelated provider settings in the local Agent
configuration untouched.

Magpie 1.4.4 exposes remote agent configuration for `codex`, `claude`,
`opencode`, and `dsh`; its CLI does not include `helaxis` in that contract.
This package provides the repository-owned agent module for Magpie builds that
load `magpie.agent` package entries.
