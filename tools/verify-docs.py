#!/usr/bin/env python3
"""Validate only repository-managed root/kit/guidance docs against physical source."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import re
import sys

root = Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
overlay = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else root

def get(rel):
    relative = Path(rel)
    alt = overlay / relative
    return alt if alt.is_file() else root / relative

def read(rel):
    return get(rel).read_text(encoding="utf-8")

def require(ok, msg):
    if not ok:
        raise AssertionError(msg)

manifest = json.loads(read("kits/manifest.json"))
require(len(manifest) == 253, "Catalog count changed: review scope")
group = defaultdict(Counter)
for key, record in manifest.items():
    folder = Path(record["preview"].lstrip("/")).parent
    require(folder.parts[0] == "kits" and len(folder.parts) == 3, f"Invalid folder: {key}")
    count = group[folder.parts[1]]
    count["catalog"] += 1
    needed = set(record.get("requiredFiles", ())) | {"README.md", "index.html", "package.json", "component.js"}
    for file in needed:
        require(not Path(file).is_absolute() and ".." not in Path(file).parts, f"Invalid file path: {key}")
    ready = all((root / folder / file).is_file() for file in needed)
    if ready:
        package = json.loads((root / folder / "package.json").read_text())
        ready = all((root / folder / file).is_file() for file in package.get("files", ())) and (root / folder / package["main"]).is_file()
    count["complete" if ready else "preview"] += 1
    doc = read(Path("kits") / folder.parts[1] / "README.md")
    slug = folder.name
    link = f"({slug}/README.md)"
    demo = f"({slug}/index.html)"
    require((link in doc) == ready and (demo in doc) == ready, f"Availability link mismatch: {key}")
    if ready:
        require(package.get("private") is True, f"Package privacy changed: {key}")
        is_attributed = bool(record.get("licensed"))
        require(package.get("license") == ("MIT" if is_attributed else "UNLICENSED"), f"License review required: {key}")
        count["attributed" if is_attributed else "reconstruction"] += 1
        require(str(folder) in doc, f"Ready local installation path absent: {key}")
    else:
        require(f"./{folder}" not in doc, f"Unavailable package installation claim: {key}")

require(len(group) == 21, "Theme count changed: review scope")
aggregate = sum(group.values(), Counter())
require(aggregate == Counter(catalog=253, complete=137, preview=116, attributed=82, reconstruction=55), f"Source scope changed: update audited documentation facts: {aggregate}")

root_doc = read("README.md")
kit_index = read("kits/README.md")
for slug, c in group.items():
    numbers = f"| {c['catalog']} | {c['complete']} | {c['preview']} | {c['attributed']} | {c['reconstruction']} |"
    require(any(f"(kits/{slug}/README.md)" in line and numbers in line for line in root_doc.splitlines()), f"Root table mismatch: {slug}")
    require(any(f"({slug}/README.md)" in line and numbers in line for line in kit_index.splitlines()), f"Kit index mismatch: {slug}")
    require(f"**{c['complete']} complete standalone source packages**" in read(f"kits/{slug}/README.md"), f"Kit prose count mismatch: {slug}")

docs = {"README.md", "SECURITY.md", "SUPPORT.md", "CONTRIBUTING.md", "CODE_OF_CONDUCT.md", "CHANGELOG.md", ".github/pull_request_template.md", "kits/README.md"}
docs |= {f"kits/{slug}/README.md" for slug in group}
docs |= {f"docs/{name}.md" for name in ("README", "installation", "integration", "architecture", "accessibility", "testing", "provenance", "governance", "reference-audit")}
docs |= {f".github/ISSUE_TEMPLATE/{name}.md" for name in ("bug_report", "accessibility", "documentation")}
count_links = 0
for filename in sorted(docs):
    path = Path(filename)
    source = read(path)
    for link in re.findall(r"\]\(([^)]+)\)", source):
        if re.match(r"^(https?://|mailto:|#)", link):
            continue
        target = link.split("#", 1)[0]
        if not target:
            continue
        normalized = Path(__import__("os").path.normpath(path.parent / target))
        require(not normalized.is_absolute() and ".." not in normalized.parts, f"Link escapes checkout: {filename} -> {link}")
        require((overlay / normalized).exists() or (root / normalized).exists(), f"Broken relative link: {filename} -> {link}")
        count_links += 1
print(f"PASS: {len(docs)} maintained documents, {count_links} relative links, exact partial availability {dict(aggregate)}")
