#!/usr/bin/env python3
"""Print the story-log.tsv that campaign-driver.mjs --story-log writes.

  python3 scripts/play/story-log.py OUT/story-log.tsv
  python3 scripts/play/story-log.py OUT/story-log.tsv --kinds caption,comms,step --width 200
  python3 scripts/play/story-log.py OUT/story-log.tsv --from 480 --to 770

Each line gives the time in seconds, how long until the next entry of that kind,
the kind, the text, and the distance to the nearest hostile ship if there was one.
Captions and radio calls share one line on the console, so either one ends the other.
The time is an upper limit: a text that clears early can count until the next one.
"""
import argparse

parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument('log')
parser.add_argument('--kinds', default='caption,comms,step,due,mode,film,scene',
                    help='any of mode, place, step, order, caption, comms, notice, due, film, scene, voice')
parser.add_argument('--width', type=int, default=150, help='letters of text to print')
parser.add_argument('--from', dest='start', type=float, default=0)
parser.add_argument('--to', dest='end', type=float, default=float('inf'))
args = parser.parse_args()

rows, last = [], {}
with open(args.log, encoding='utf8') as log:
    for line in log:
        time, kind, text, *extra = line.rstrip('\n').split('\t')
        row = [float(time), kind, text, extra[0] if extra else '', None]
        channel = 'comms' if kind == 'caption' else kind
        if channel in last:
            last[channel][4] = row[0] - last[channel][0]
        last[channel] = row
        rows.append(row)

kinds = set(args.kinds.split(','))
for time, kind, text, extra, length in rows:
    if kind in kinds and text and args.start <= time <= args.end:
        shown = '' if length is None else f'{length:.1f}'
        near = f' [{extra}]' if extra.strip() not in ('', 'hostile') else ''
        print(f'{time:7.1f} {shown:>6} {kind:7} {text[:args.width]}{near}')
