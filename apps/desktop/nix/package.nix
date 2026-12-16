{
  lib,
  appimageTools,
  bubblewrap,
  coreutils,
  desktop-file-utils,
  fetchurl,
  nix,
  releaseHash,
  releaseUrl,
  version,
  util-linux,
  writeShellApplication,
  writeShellScript,
}:

let
  storeView = "/.vetta-store";
  sandbox = writeShellApplication {
    name = "helaxis-sandbox-store";
    runtimeInputs = [
      bubblewrap
      coreutils
      nix
      util-linux
    ];
    text = builtins.readFile ./sandbox.sh;
  };
in
appimageTools.wrapType2 (finalAttrs: {
  pname = "helaxis";
  inherit version;
  src = fetchurl {
    url = releaseUrl;
    hash = releaseHash;
  };

  # AppRun uses unshare to detect whether the Chromium sandbox can run.
  extraPkgs = pkgs: [ pkgs.util-linux ];
  extraBwrapArgs = [
    "--dir"
    storeView
  ];
  extraPreBwrapCmds =
    let
      bwrap = writeShellScript "helaxis-bwrap" ''
        exec ${util-linux}/bin/unshare --map-current-user --mount --keep-caps \
          ${lib.getExe sandbox} ${finalAttrs.finalPackage.fhsenv} ${storeView} "$@"
      '';
    in
    ''
      unset APPIMAGE
      export VETTA_LINUX_BWRAP_PATH="''${VETTA_LINUX_BWRAP_PATH-${bwrap}}"
    '';

  nativeBuildInputs = [ desktop-file-utils ];

  extraInstallCommands = ''
    cp ${finalAttrs.contents}/*.desktop helaxis.desktop
    desktop-file-install --dir="$out/share/applications" \
      --set-key=Exec --set-value="$out/bin/helaxis %U" \
      --set-key=StartupWMClass --set-value=vetta \
      --remove-key=X-AppImage-Version helaxis.desktop
    cp -r ${finalAttrs.contents}/usr/share/icons "$out/share/"
    install -Dm444 -t "$out/share/mime/packages" ${finalAttrs.contents}/usr/share/mime/packages/Vetta.xml
  '';

  meta = {
    description = "helAxis AI agent desktop application";
    platforms = [ "x86_64-linux" ];
    license = lib.licenses.asl20;
  };
})
