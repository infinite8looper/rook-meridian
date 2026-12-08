#!/usr/bin/env python3
"""Extract one or more occupied bars from decoded MBase and original room data.

Inputs are local copies. Supply --rooms with the room INIs named li01_02_bar.ini
etc. and --sets with their original *_hardpoint*.thn files. Output is factual
gameplay data. Character dialogue, names and art belong in separate modules.
"""
import argparse
import io
import json
import operator
import re
from pathlib import Path

STAGES = {'base_0_rank': 0, 'mission_01a_loaded': 1, 'mission_01a_accepted': 2,
          'mission_01b_loaded': 3, 'mission_01b_accepted': 4, 'freetime_01_02': 5,
          'mission_end': 42}
for chapter in range(2, 14):
    loaded = 7 + (chapter - 2) * 3
    STAGES[f'mission_{chapter:02}_loaded'] = loaded
    STAGES[f'mission_{chapter:02}_accepted'] = loaded + 1
    if chapter < 13:
        STAGES[f'freetime_{chapter:02}_{chapter + 1:02}'] = loaded + 2


def sections(path):
    section, values = None, {}
    for line in path.read_text(encoding='cp1252').splitlines():
        line = line.partition(';')[0].strip()
        if line.startswith('['):
            if section:
                yield section, values
            section, values = line.strip('[]').lower(), {}
        elif section and '=' in line:
            key, value = [item.strip() for item in line.split('=', 1)]
            values.setdefault(key.lower(), []).append(value)
    if section:
        yield section, values


def split(row):
    return [v.strip() for v in row.split(',')]


def read_literals(path):
    # Lua 3.2 portable number chunks. Room sets only need literal table
    # constructors and names for Thorn's external enum constants. No Lua code
    # is executed, and an unrecognized instruction fails the import.
    source = io.BytesIO(path.read_bytes())
    def take(n):
        data = source.read(n)
        if len(data) != n:
            raise ValueError(f'Truncated room set {path}')
        return data
    def number(n):
        return int.from_bytes(take(n), 'big')
    def string():
        return take(number(4)).rstrip(b'\0').decode('cp1252')
    if take(6) != b'\x1bLua2\x00':
        raise ValueError(f'Expected a portable Lua 3.2 data set in {path}')
    take(4)
    string()
    program = take(number(4))
    for _ in range(number(4)):
        take(4)
        string()
    constants = []
    for _ in range(number(4)):
        kind = number(1)
        if kind == 1:
            constants.append(float(take(number(1))))
        elif kind == 2:
            constants.append(string())
        elif kind == 6:
            constants.append(None)
        else:
            raise ValueError(f'Unexpected constant {kind} in {path}')
    code = iter(program[2:])
    stack, names = [], {}
    wide = {6, 8, 10, 14, 21, 24, 28}
    for opcode in code:
        if opcode == 0:
            break
        if opcode in (37, 38, 39):
            right, left = stack.pop(), stack.pop()
            op = {37: operator.add, 38: operator.sub, 39: operator.mul}[opcode]
            # Flag expressions may reference the engine's external enum names.
            # They are irrelevant to geometry. Keep them symbolic so a nonliteral
            # transform still fails rather than silently becoming zero.
            if isinstance(left, (float, int)) and isinstance(right, (float, int)):
                stack.append(op(left, right))
            else:
                stack.append((opcode, left, right))
            continue
        if opcode == 43:
            stack[-1] = -stack[-1]
            continue
        arg = next(code)
        if opcode in wide:
            arg = 256 * arg + next(code)
        if opcode in (6, 7, 8, 9):
            stack.append(-arg if opcode in (8, 9) else arg)
        elif opcode in (10, 11):
            stack.append(constants[arg])
        elif opcode in (14, 15):
            stack.append(names.get(constants[arg], constants[arg]))
        elif opcode in (21, 22):
            stack.append({})
        elif opcode in (24, 25):
            names[constants[arg]] = stack.pop()
        elif opcode in (28, 29):
            count = next(code)
            for i in range(count, 0, -1):
                value = stack.pop()
                stack[-i][64 * arg + i] = value
        elif opcode == 30:
            for i in range(arg + 1, 0, -1):
                value, key = stack.pop(), stack.pop()
                stack[1 - 2 * i][key] = value
        else:
            raise ValueError(f'Unsupported room set instruction {opcode} in {path}')
    return names['entities']


def geometry(path, fixture):
    seats = {}
    entities = read_literals(path)
    for _, entity in sorted(entities.items()):
        name = entity.get('entity_name', '')
        key = name.lower()
        if key != fixture.lower() and not re.fullmatch(r'zg/npc/[^/]+/\d+/a/(?:stand|sitlow|sithigh)', key):
            continue
        transform = entity['spatialprops']
        pos, orientation = transform['pos'], transform['orient']
        xyz = [pos[i] for i in (1, 2, 3)]
        axes = [orientation[i][j] for i in (1, 2, 3) for j in (1, 2, 3)]
        seats[name] = [round(v, 6) for v in xyz + axes]
    if fixture not in seats:
        raise ValueError(f'Missing fixed counter {fixture} in {path}')
    return seats


def room(base, args):
    nickname, db = base
    bar = next(row for row in db['mroom'] if row['nickname'][0].lower() == 'bar')
    fixed, place, *_ = split(bar['fixture'][0])
    people = {r['nickname'][0].lower(): r for r in db['gf_npc']}
    members = [fixed.lower()]
    groups = []
    for faction in db['basefaction']:
        weight = int(faction['weight'][0])
        allowed = [n.lower() for n in faction.get('npc', []) if n.lower() in people
                   and ('room' not in people[n.lower()] or 'bar' in [x.lower() for x in people[n.lower()]['room']])]
        if allowed and weight > 0:
            members.extend(allowed)
            groups.append([faction['faction'][0], weight])
    actors, rumors = [], {}
    for name in dict.fromkeys(members):
        row = people[name]
        actor = {'id': name, 'group': row['affiliation'][0], 'nameId': int(row['individual_name'][0]),
                 'voice': row['voice'][0], 'rumors': []}
        for line in row.get('rumor', []) + row.get('rumor_type2', []):
            start, end, level, rid = split(line)
            condition = (int(rid), int(level), STAGES[start], STAGES[end])
            if condition not in rumors:
                rumors[condition] = len(rumors)
            actor['rumors'].append(rumors[condition])
        if row.get('misn'):
            if len(row['misn']) != 1 or split(row['misn'][0])[0].lower() != 'destroymission':
                raise ValueError(f'Unsupported personal mission {name}')
            actor['misn'] = list(map(float, split(row['misn'][0])[1:]))
        if row.get('bribe'):
            actor['bribes'] = [[f, int(price), int(text)] for f, price, text in map(split, row['bribe'])]
        if row.get('know'):
            actor['knowledge'] = [list(map(int, split(q))) for q in row['know']]
        actors.append(actor)
    file = next(v for k, v in sections(args.rooms / (nickname[:-5] + '_bar.ini')) if k == 'room_info')
    set_file = file['set_script'][0].replace('\\', '/').split('/')[-1].lower()
    seats = geometry(args.sets / set_file, place)
    return {'id': nickname, 'density': int(bar['character_density'][0]), 'counter': place, 'set': set_file,
            'seats': seats, 'placements': [s for s in seats if s.lower().startswith('zg/npc/m')],
            'weights': groups, 'rumors': list(rumors), 'people': actors}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for flag in ('mbases', 'rooms', 'sets'):
        parser.add_argument('--' + flag, required=True, type=Path)
    parser.add_argument('--base', required=True, nargs='+')
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    bases, active = {}, None
    for section, record in sections(args.mbases):
        if section == 'mbase':
            active = record['nickname'][0].lower()
            bases[active] = {'mroom': [], 'gf_npc': [], 'basefaction': []}
        elif active and section in bases[active]:
            bases[active][section].append(record)
    data = [room((name.lower(), bases[name.lower()]), args) for name in args.base]
    # Compact each source row but leave individual residents and conditions easy to diff.
    def dump(v):
        return json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    lines = ["'use strict';", '// Generated by scripts/residents/import-room.py from original gameplay measurements.', 'const meridianBarSurvey=[']
    for i, item in enumerate(data):
        lines.append(' {')
        for key, value in item.items():
            if key == 'people':
                lines.extend(['  people:[', ',\n'.join('   ' + dump(actor) for actor in value), '  ]'])
            elif key == 'rumors':
                lines.append('  rumors:[')
                rows = list(map(dump, value))
                lines.append(',\n'.join('   ' + ','.join(rows[j:j+6]) for j in range(0, len(rows), 6)))
                lines.append('  ],')
            else:
                lines.append(f'  {key}:{dump(value)},')
        lines.append(' }' + (',' if i < len(data)-1 else ''))
    args.output.write_text('\n'.join(lines + ['];', '']))


if __name__ == '__main__':
    main()
