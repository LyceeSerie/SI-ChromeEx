"""Build and verify a dependency-free Chrome extension release (Python 3.10+)."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
EXT = ROOT / "ChordTubeCompanion"
FILES = (
    "manifest.json", "background.js", "content.js", "site-adapter.js",
    "panel.html", "panel.css", "panel.js", "music.js", "visuals.js",
    "live-feed.js", "circle-of-fifths.js",
    "README.md", "INSTALL.md", "CHANGELOG.md", "PRIVACY.md",
)


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ValueError(message)


def package_bytes(name: str) -> bytes:
    data = (EXT / name).read_bytes()
    return data.replace(b"\r\n", b"\n") if Path(name).suffix in {".js", ".json", ".html", ".css", ".md"} else data


def validate() -> str:
    manifest = json.loads((EXT / "manifest.json").read_text(encoding="utf-8"))
    package = json.loads((EXT / "package.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    require(bool(re.fullmatch(r"\d+\.\d+\.\d+", version)), "Expected a three-part release version")
    require(package["version"] == version, "package.json and manifest versions differ")
    require(manifest["manifest_version"] == 3, "Expected Manifest V3")
    require(manifest["minimum_chrome_version"] == "116", "Review the minimum Chrome version")
    require(set(manifest["permissions"]) == {"sidePanel", "storage"}, "Review changed extension permissions")
    require(not manifest.get("host_permissions"), "Review new host permissions")
    require(f"## {version} " in (EXT / "CHANGELOG.md").read_text(encoding="utf-8"), "Missing changelog entry")
    require((ROOT / f"releases/v{version}.md").is_file(), "Missing release notes")
    for name in FILES:
        path = EXT / name
        require(path.is_file() and not path.is_symlink(), f"Missing file or symlink: {name}")

    def reference(source: str, target: str) -> None:
        require(not re.match(r"[a-z]+:|/|\\", target, re.I), f"Nonlocal reference in {source}: {target}")
        resolved = (EXT / PurePosixPath(source).parent / target).resolve()
        require(resolved.is_relative_to(EXT), f"Reference escapes package: {target}")
        require(resolved.relative_to(EXT).as_posix() in FILES, f"Unpackaged reference in {source}: {target}")

    reference("manifest.json", manifest["background"]["service_worker"])
    reference("manifest.json", manifest["side_panel"]["default_path"])
    for entry in manifest["content_scripts"]:
        require(set(entry["matches"]) == {"https://chordtube.net/*", "https://www.chordtube.net/*"}, "Review changed site access")
        for script in entry["js"]:
            reference("manifest.json", script)
    for name in FILES:
        if name.endswith(".js"):
            source = (EXT / name).read_text(encoding="utf-8")
            for target in re.findall(r"\bfrom\s+['\"](\.[^'\"]+)['\"]", source):
                reference(name, target)
        elif name.endswith(".html"):
            for target in re.findall(r"\b(?:src|href)=[\"]([^\"]+)[\"]", (EXT / name).read_text(encoding="utf-8")):
                reference(name, target)
    node = shutil.which("node")
    require(node is not None, "Node.js 20+ is required")
    node_version = subprocess.check_output([node, "--version"], text=True).strip()
    require(int(node_version.lstrip("v").split(".")[0]) >= 20, "Node.js 20+ is required")
    for name in FILES:
        if name.endswith(".js"):
            subprocess.run([node, "--check", str(EXT / name)], check=True)
    tests = sorted(str(p) for p in (EXT / "tests").glob("*.test.js"))
    require(bool(tests), "No tests found")
    subprocess.run([node, "--test", *tests], check=True, cwd=EXT)
    print(f"Validated ChordTube Companion {version} ({len(FILES)} packaged files).", flush=True)
    return version


def build() -> None:
    version = validate()
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name in sorted(FILES):
            info = zipfile.ZipInfo(name, date_time=(2026, 11, 30, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, package_bytes(name))
    data = stream.getvalue()
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        require(archive.testzip() is None, "ZIP CRC verification failed")
        require(set(archive.namelist()) == set(FILES), "ZIP contents differ from allowlist")
        for name in FILES:
            require(archive.read(name) == package_bytes(name), f"ZIP contents differ: {name}")
    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    destination = dist / f"ChordTubeCompanion-{version}.zip"
    if not destination.exists() or destination.read_bytes() != data:
        destination.write_bytes(data)
    checksum = hashlib.sha256(data).hexdigest()
    destination.with_suffix(".zip.sha256").write_text(f"{checksum}  {destination.name}\n", encoding="ascii")
    print(f"Built {destination} ({len(data):,} bytes)\nSHA-256 {checksum}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("build", "check"), nargs="?", default="build")
    command = parser.parse_args().command
    try:
        if command == "check":
            validate()
        else:
            build()
    except (ValueError, KeyError, OSError, subprocess.SubprocessError) as error:
        print(f"Release preparation failed: {error}", file=sys.stderr)
        sys.exit(1)
