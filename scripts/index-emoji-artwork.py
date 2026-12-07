"""Build the emoji lookup from OpenMoji annotations and both releases' Git trees."""

import collections
import json
from pathlib import Path
import sys


annotations, twemoji_tree, openmoji_tree = (json.loads(Path(path).read_text()) for path in sys.argv[1:])


def svg_ids(tree, directory):
    if tree["truncated"]:
        raise ValueError(f"Incomplete release tree for {directory}")
    return sorted(
        entry["path"].removeprefix(directory).removesuffix(".svg")
        for entry in tree["tree"]
        if entry["path"].startswith(directory) and entry["path"].endswith(".svg")
    )


def normalize(name):
    return " ".join(name.lower().replace("-", " ").replace("_", " ").split())


twemoji = svg_ids(twemoji_tree, "assets/svg/")
openmoji = svg_ids(openmoji_tree, "color/svg/")
openmoji_ids = set(openmoji)
groups = {"animals-nature", "food-drink", "travel-places", "activities", "objects", "smileys-emotion", "people-body"}
extra_groups = {"animals-nature", "food-drink", "gardening", "objects", "travel-places"}
names = {}
keywords = collections.defaultdict(set)

for row in annotations:
    code = row["hexcode"]
    is_extra = row["group"] == "extras-openmoji" and row["subgroups"] in extra_groups
    if row["skintone"] or code not in openmoji_ids or (row["group"] not in groups and not is_extra):
        continue
    names.setdefault(normalize(row["annotation"]), code)
    for tag in (row["tags"] + "," + row["openmoji_tags"]).split(","):
        if name := normalize(tag):
            keywords[name].add(code)

for name, codes in keywords.items():
    if len(codes) == 1:
        names.setdefault(name, next(iter(codes)))

print(json.dumps({
    "names": dict(sorted(names.items())),
    "twemoji": twemoji,
    "openmoji": openmoji,
}, ensure_ascii=False, separators=(",", ":")))
