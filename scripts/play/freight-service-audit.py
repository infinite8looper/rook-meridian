#!/usr/bin/env python3
"""Exercise retail freight couplings against the shipped VM. Write one JSON report."""
import argparse
import hashlib
import json
import re
import subprocess
import tarfile
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path


def read_ini(archive, paths, path):
    rows = []
    for raw in archive.extractfile(paths[path.lower()]).read().decode("cp1252").splitlines():
        line = raw.partition(";")[0].strip()
        if line.startswith("[") and line.endswith("]"):
            rows.append({"section": line[1:-1].casefold()})
        elif rows and "=" in line:
            key, value = line.split("=", 1)
            rows[-1].setdefault(key.strip().casefold(), []).append(value.strip())
    return rows


def first(row, key):
    return row.get(key, [""])[0]


def indexed(rows, key="nickname"):
    return {first(row, key).casefold(): row for row in rows if first(row, key)}


def xyz(value):
    return [float(field.strip()) for field in value.split(",")]


def source_sites(tar_path, name_path):
    names = {int(i): text for i, text in re.findall(r'^\s*(\d+),\s*"([^"]+)"', name_path.read_text(), re.M)}
    with tarfile.open(tar_path) as archive:
        root = "/fl_release/data/"
        paths = {m.name.casefold().split(root, 1)[1]: m for m in archive if root in m.name.casefold() and m.isfile()}
        def sections(path):
            return read_ini(archive, paths, path)
        universe = sections("universe/universe.ini")
        bases = indexed(row for row in universe if row["section"] == "base")
        solar = indexed(sections("solar/solararch.ini"))
        markets = indexed(sections("equipment/market_commodities.ini"), "base")
        goods = indexed(sections("equipment/goods.ini"))
        equipment = indexed(sections("equipment/select_equip.ini"))
        sites = []
        for system in (row for row in universe if row["section"] == "system"):
            for placement in sections("universe/" + first(system, "file").replace("\\", "/")):
                market = first(placement, "dock_with").casefold()
                if placement["section"] != "object" or not market or first(bases[market], "strid_name") != "60225":
                    continue
                archetype = first(placement, "archetype").casefold()
                mounts = solar[archetype].get("docking_sphere", [])
                if not mounts:
                    continue
                sockets = []
                for mount in mounts:
                    size, point, radius = [part.strip() for part in mount.split(",")]
                    sockets.append({"size": size.removeprefix("moor_"), "socket": point, "radius": float(radius)})
                quotes = {}
                for raw in markets[market]["marketgood"]:
                    item, _, _, minimum, maximum, sold_by_player_only, factor = [p.strip() for p in raw.split(",")]
                    good = goods[item.casefold()]
                    equip = equipment[first(good, "equipment").casefold()]
                    name = names[int(first(equip, "ids_name")) % 65536]
                    base = Decimal(first(good, "price"))
                    quotes[name] = {"price": max(1, int((base * Decimal(factor)).quantize(Decimal("1"), rounding=ROUND_HALF_UP))),
                                    "export": int(maximum) > 0 and int(minimum) > 0 and int(sold_by_player_only) == 0}
                sites.append({"id": first(placement, "nickname"), "system": names[int(first(system, "strid_name")) % 65536],
                              "archetype": archetype, "position": xyz(first(placement, "pos")),
                              "rotation": xyz(first(placement, "rotate") or "0,0,0"), "market": market,
                              "quotes": quotes, "sockets": sockets})
    return sites


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="decoded retail freelancer_binis archive")
    parser.add_argument("names", type=Path, help="matching English NameResources.rc")
    parser.add_argument("--system", help="limit the run to one retail system")
    parser.add_argument("--output", type=Path, required=True, help="JSON with per-socket outcomes and failures")
    args = parser.parse_args()
    sites = source_sites(args.archive, args.names)
    if len(sites) != 57 or len({s["id"].casefold() for s in sites}) != 57:
        parser.error("expected 57 unique retail installations")
    if args.system:
        sites = [s for s in sites if s["system"].casefold() == args.system.casefold()]
        if not sites:
            parser.error("unknown freight system")
    specimen = {"source": {"archiveSha256": hashlib.sha256(args.archive.read_bytes()).hexdigest(),
                           "nameRegistrySha256": hashlib.sha256(args.names.read_bytes()).hexdigest()},
                "sites": sites}
    child = subprocess.run(["node", str(Path(__file__).with_suffix(".mjs")), str(args.output.resolve())],
                           input=json.dumps(specimen), text=True)
    raise SystemExit(child.returncode)
