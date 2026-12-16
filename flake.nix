{
  description = "helAxis desktop for NixOS";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-26.11";

  outputs =
    { nixpkgs, ... }:
    let
      system = "x86_64-linux";
      pkgs = nixpkgs.legacyPackages.${system};
      releaseUrl = builtins.getEnv "HELAXIS_RELEASE_URL";
      releaseHash = builtins.getEnv "HELAXIS_RELEASE_HASH";
      releaseConfigured = releaseUrl != "" && releaseHash != "";
      version = (builtins.fromJSON (builtins.readFile ./apps/desktop/package.json)).version;
      helAxis = pkgs.callPackage ./apps/desktop/nix/package.nix { inherit releaseHash releaseUrl version; };
    in
    {
      packages.${system} = pkgs.lib.optionalAttrs releaseConfigured {
        inherit helAxis;
        default = helAxis;
      };

      checks.${system} = pkgs.lib.optionalAttrs releaseConfigured {
        sandbox = pkgs.callPackage ./apps/desktop/nix/sandbox-test.nix { inherit helAxis; };
      };
    };
}
