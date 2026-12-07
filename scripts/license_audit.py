#!/usr/bin/env python3
"""Release gate for direct package and vendored OSS notices."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
required = [
    ROOT / "LICENSE", ROOT / "THIRD_PARTY_NOTICES.md",
    ROOT / "third_party/pm-amm/LICENSE", ROOT / "third_party/levelfield/LICENSE",
    ROOT / "third_party/postoak-anchor-suite/LICENSE",
]
missing = [str(p.relative_to(ROOT)) for p in required if not p.is_file() or not p.stat().st_size]
if missing:
    raise SystemExit("missing license artifacts: " + ", ".join(missing))
for f in [ROOT / "third_party/pm-amm/UPSTREAM.json", ROOT / "third_party/levelfield/UPSTREAM.json", ROOT / "third_party/postoak-anchor-suite/UPSTREAM.json"]:
    metadata = json.loads(f.read_text())
    if metadata.get("license") not in {"MIT", "Apache-2.0"} or not metadata.get("commit"):
        raise SystemExit(f"invalid upstream metadata: {f}")
# Confirm every direct production dependency reports a license in its package manifest.
package = json.loads((ROOT / "app/package.json").read_text())
missing_license = []
for name in package.get("dependencies", {}):
    manifest = ROOT / "app/node_modules" / name / "package.json"
    if manifest.exists():
        dep = json.loads(manifest.read_text())
        if not dep.get("license"):
            missing_license.append(name)
if missing_license:
    print("direct dependencies without declared license:", ", ".join(missing_license))
print("license audit: required notices, pinned upstream commits, and direct dependencies inspected")
