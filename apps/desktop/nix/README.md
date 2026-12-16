# helAxis Nix flake

Nix builds require a published AppImage URL and its official SHA-256 SRI digest.
Pass both values through the environment that evaluates the flake:

```sh
export HELAXIS_RELEASE_URL="https://updates.your-domain.example/desktop/stable/Vetta-0.6.49.AppImage"
export HELAXIS_RELEASE_HASH="sha256-<official-SRI-digest>"
nix build --impure .#helAxis
nix flake check --impure
```

`--impure` allows Nix to read the two environment variables during flake
evaluation. The flake omits package and check outputs when either value is
missing. It never substitutes a placeholder URL or a made-up digest. Replace
both values for every release using the AppImage URL and official SRI digest
from your release feed.
