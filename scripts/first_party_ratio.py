#!/usr/bin/env python3
"""Compare first-party runtime LOC with the pinned upstream app and libraries."""
from difflib import SequenceMatcher
from pathlib import Path
import tarfile
import tempfile

ROOT = Path(__file__).resolve().parents[1]
EXTENSIONS = {".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".css", ".py", ".rs"}
IGNORE_PARTS = {"node_modules", ".next", ".open-next", "dist", "coverage", "__tests__", "test", "tests"}

def lines(path: Path) -> list[str]:
    try:
        return [line for line in path.read_text(errors="ignore").splitlines() if line.strip()]
    except OSError:
        return []

def source_files(base: Path):
    for path in base.rglob("*"):
        if path.is_file() and path.suffix in EXTENSIONS and not any(part in IGNORE_PARTS for part in path.parts):
            yield path

archive = ROOT / "third_party/pm-amm/reference-app-src.tar.gz"
with tempfile.TemporaryDirectory() as temp:
    with tarfile.open(archive, "r:gz") as tar:
        tar.extractall(temp, filter="data")
    original_root = Path(temp)
    upstream_files = {p.relative_to(original_root): p for p in source_files(original_root)}
    upstream_loc = sum(len(lines(p)) for p in upstream_files.values())
    first_party_loc = 0
    app_src = ROOT / "app/src"
    for current in source_files(app_src):
        rel = current.relative_to(app_src)
        if rel.as_posix() == "providers/burner.ts":
            continue
        old = upstream_files.get(rel)
        if old is None:
            first_party_loc += len(lines(current))
            continue
        old_lines = lines(old)
        new_lines = lines(current)
        matcher = SequenceMatcher(a=old_lines, b=new_lines, autojunk=False)
        first_party_loc += sum(max(i2 - i1, j2 - j1) for tag, i1, i2, j1, j2 in matcher.get_opcodes() if tag != "equal")
    # Operator code is all first-party. Audit utilities are excluded from shipped runtime LOC.
    first_party_loc += sum(len(lines(p)) for p in source_files(ROOT / "scripts") if p.name not in {"license_audit.py", "first_party_ratio.py"})

# Count the additional unmodified open-source code composed by the application.
extra_upstream = [
    ROOT / "app/src/providers/burner.ts",
    ROOT / "third_party/pm-amm/examples/burner-wallet/burner.ts",
    ROOT / "third_party/pm-amm/examples/burner-wallet/useBurnerWallet.ts",
    ROOT / "third_party/pm-amm/examples/quickstart-devnet/index.cjs",
    ROOT / "third_party/postoak-anchor-suite/solana.mjs",
    ROOT / "third_party/postoak-anchor-suite/merkle.mjs",
    ROOT / "third_party/levelfield/anchors.ts",
    ROOT / "third_party/levelfield/engine.ts",
    ROOT / "third_party/levelfield/types.ts",
    ROOT / "third_party/levelfield/verify.ts",
    ROOT / "third_party/levelfield/vote.ts",
]
upstream_loc += sum(len(lines(p)) for p in extra_upstream)
ratio = first_party_loc / max(1, first_party_loc + upstream_loc)
print(f"upstream_runtime_loc={upstream_loc}")
print(f"first_party_runtime_loc={first_party_loc}")
print(f"first_party_ratio={ratio:.2%}")
if ratio >= 0.05:
    raise SystemExit("first-party runtime code ratio must remain below 5%")
