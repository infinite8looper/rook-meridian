#!/usr/bin/env python3
"""Compare decoded retail system placements to both live sandboxes; emit Markdown."""
import argparse
import collections
import json
from pathlib import Path
import re
import subprocess
import tarfile
import unicodedata

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source_tar", type=Path, help="Makeshift/freelancer_binis GitHub tar.gz")
parser.add_argument("name_resources", type=Path, help="FreelancerDecomp NameResources.rc")
args = parser.parse_args()
repo = Path(__file__).resolve().parents[2]
archive = tarfile.open(args.source_tar)
files = {m.name.lower().split("/fl_release/data/")[-1]: m for m in archive
         if "/fl_release/data/" in m.name.lower() and m.isfile()}


def sections(path):
    rows = []
    for raw in archive.extractfile(files[path.lower()]).read().decode("cp1252").splitlines():
        line = raw.split(";")[0].strip()
        if line.startswith("[") and line.endswith("]"):
            rows.append({"section": line[1:-1].lower()})
        elif rows and "=" in line:
            key, value = line.split("=", 1)
            rows[-1].setdefault(key.strip().lower(), []).append(value.strip())
    return rows


def val(row, key):
    return row.get(key, [""])[0]


names = {int(k): v for k, v in re.findall(r'^\s*(\d+),\s*"([^"]+)"',
                                          args.name_resources.read_text(), re.M)}


def label(row):
    return names[int(val(row, "strid_name")) % 65536].removeprefix("Planet ")


universe = sections("universe/universe.ini")
bases = {val(r, "nickname").lower(): r for r in universe if r["section"] == "base"}
sectors = [r for r in universe if r["section"] == "system"]
archetypes = {val(r, "nickname").lower(): r for r in sections("solar/solararch.ini")}
sector_names = {val(r, "nickname").lower(): label(r) for r in sectors}
sector_names.update(ew05="Unknown Alpha", ew06="Unknown Gamma")
story = {"st01", "st02", "st02c", "st03", "st03b", "fp7_system"}
ordinary = {k: v for k, v in sector_names.items() if k not in story}

# Keep the stage and save paths genuine. Gathering contacts directly avoids a scanner
# range dependency in the inventory; it does not play the 220 individual crossings.
script = """
import {game} from './scripts/play/seed-chapter.mjs';
import fs from 'node:fs';
const {run}=game(),rows={},input=JSON.parse(fs.readFileSync(0,'utf8'));
const registry=Object.fromEntries(input.names.map(v=>[v,run('Registry.text('+JSON.stringify(v)+')')]));
for(const system of input.systems){
 rows[system]=['free','classic'].map(slot=>JSON.parse(run(`
  p=newPilot(${JSON.stringify(slot)});if(p.slot==='classic')p.chapter=13;
  arrive(${JSON.stringify(system)});
  JSON.stringify({alias:DisplayNames.text(p.system),
   named:world.filter(e=>!e.dead&&['station','planet'].includes(e.kind)&&!e.uninhabited&&!e.gasGiant).map(e=>e.name),
   routes:world.filter(e=>e.destination&&['hole','gate'].includes(e.kind)).map(e=>[e.kind,e.destination]),
   industry:world.filter(e=>guildMoor(e)||fieldGasRefinery(e)).map(e=>{
    const pos=e.ashenwaldRig?V.sub(e.pos,nativeWreckPoint('Dresden',[0,0,0])):e.winterRig?V.sub(e.pos,nativeWreckPoint('Hokkaido',[0,0,0])):p.system==='Sigma-19'&&e.veil19Miner!=null?V.sub(e.pos,veil19Point([0,0,0])):e.pos;
    return pos.map(v=>Math.round(v)).join(',')})})`)));
}
console.log(JSON.stringify({rows,registry}));
"""
sample = subprocess.run(["node", "--input-type=module", "--eval", script], cwd=repo,
                        input=json.dumps({"systems": list(ordinary.values()), "names": [label(r) for r in bases.values() if int(val(r, "strid_name")) % 65536 in names]}),
                        capture_output=True, text=True, check=True)
results = json.loads(sample.stdout)
actual = results["rows"]
aliases = {"Tekagi's Base": "Takase's Arch", "Tau-31 Gate Construction Site": "Tau-31 Construction Site"}


def normalized(s):
    s = unicodedata.normalize("NFKD", aliases.get(s, results["registry"].get(s, s))).lower()
    return "".join(c for c in s if c.isalnum())


totals = collections.Counter()
issues = []
print("| Sector | Named | Passages | Industry | Encounters / fields / wrecks | Outstanding survey |")
print("| --- | ---: | ---: | ---: | ---: | --- |")
for sector in sectors:
    key = val(sector, "nickname").lower()
    if key in story:
        continue
    placements = sections("universe/" + val(sector, "file").replace("\\", "/"))
    zone_count = sum(r["section"] == "zone" and "encounter" in r for r in placements)
    field_count = sum(r["section"] == "asteroids" for r in placements)
    wreck_count = sum(r["section"] == "object" and val(r, "archetype").lower().startswith("suprise")
                      for r in placements)
    named, routes, rigs, inert = {}, collections.Counter(), [], []
    for r in placements:
        if r["section"] != "object":
            continue
        dock = val(r, "dock_with").lower()
        arch = val(r, "archetype").lower()
        if dock:
            if val(bases[dock], "strid_name") == "60225":
                (rigs if archetypes[arch].get("docking_sphere") else inert).append(r)
            else:
                named[dock] = label(bases[dock])
        dest = val(r, "goto").split(",")[0].strip().lower()
        if dest in ordinary and dest != key:
            routes["gate" if "gate" in arch else "hole", ordinary[dest]] += 1
    fly = actual[ordinary[key]]
    matches = []
    for live in fly:
        names_here = {normalized(v) for v in live["named"]}
        named_found = sum(normalized(n) in names_here for n in named.values())
        route_found = sum((routes & collections.Counter(tuple(v) for v in live["routes"])).values())
        rig_found = sum(",".join(str(round(float(v))) for v in val(r, "pos").split(",")) in live["industry"] for r in rigs)
        matches.append((named_found, route_found, rig_found))
        issues.extend(f"{key} missing named {n}" for n in named.values() if normalized(n) not in names_here)
    if matches[0] != matches[1]:
        raise ValueError(f"{key}: Free Flight and chapter 13 differ: {matches}")
    found = matches[0]
    counts = [len(named), sum(routes.values()), len(rigs)]
    for i, n in enumerate(("named", "passages", "industry")):
        totals[n] += counts[i]
        totals[n + "_found"] += found[i]
    pending = []
    if counts[2] > found[2]:
        pending.append(f"{counts[2] - found[2]} mining installation" + ("" if counts[2] - found[2] == 1 else "s"))
    if inert:
        pending.append("original unmoorable excavation satellite")
    if key == "li01":
        pending.append("separate scripted Badlands lock pair")
    if key in {"bw08", "bw09"}:
        pending.append("independent NPC ore hauls")
    if key == "br02":
        pending.append("freight traffic on other corridors and trade lanes")
    if key == "br04":
        pending.append("other patrols and port services")
    if key == "bw10":
        pending.append("field scavengers and other patrols")
    if key in {"ew05", "ew06"}:
        pending.append("ordinary encounter frequency and room services")
    if not pending:
        pending.append("port services and traffic" if named else "hazards and traffic")
    cols = [f"{a}/{b}" for a, b in zip(found, counts)]
    print(f"| {fly[0]['alias']} ({key.upper()}) | " + " | ".join(cols + [f"{zone_count} / {field_count} / {wreck_count}", ", ".join(pending)]) + " |")
print(f"| **47 ordinary systems** | {totals['named_found']}/{totals['named']} | "
      f"{totals['passages_found']}/{totals['passages']} | {totals['industry_found']}/{totals['industry']} | | |")
if issues:
    raise ValueError("; ".join(sorted(set(issues))))
