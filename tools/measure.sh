#!/usr/bin/env bash
# Measures a frozen copy of the current rules, so cards can be edited while it runs.
# Usage: bash tools/measure.sh <tag> <cards|levels|matches|ladder|builds> [salt]
# Work is split into independent parts, two single-worker processes at a time (a shared PC).
tag=$1; kind=$2; salt=${3:-1}; root=$(pwd); dir=.shots/frozen-$tag-$kind; mkdir -p "$dir/.shots" results; cp -r src tools package.json "$dir/"; cd "$dir"; export WORKERS=1
two() { local n=0; while read -r line; do bash -c "$line" & n=$((n + 1)); if [ $((n % 2)) = 0 ]; then wait; fi; done; wait; }
case $kind in
  cards) for k in 1 2 3 4 5 6 7 8 9; do echo "node tools/run.mjs lab-part ${N:-400} $((salt * 100 + k)) > /dev/null"; done | two; node tools/run.mjs lab-report $salt > "$root/results/$tag-cards.txt";;
  levels) for l in 2 3 4 5; do echo "LEVEL=$l node tools/run.mjs levels ${N:-210} $salt > lv$l.txt"; done | two; cat lv*.txt | grep level > "$root/results/$tag-levels.txt";;
  builds) for k in 0 1 2 3; do echo "PART=$k/4 node tools/run.mjs builds ${N:-120} $salt > b$k.txt"; done | two; cat b*.txt | grep 'n=' | sort -rn > "$root/results/$tag-builds.txt";;
  ladder) for l in newcomer 1 2 3 4; do echo "LEVEL=$l node tools/run.mjs ladder ${N:-30} $salt > ld$l.txt"; done | two; cat ld*.txt | grep beats > "$root/results/$tag-ladder.txt";;
  matches) for t in 3 5 7; do echo "TARGET=$t node tools/run.mjs matches ${N:-160} $salt > m$t.txt"; done | two; for t in 3 5 7; do echo "== first to $t"; cat m$t.txt; done > "$root/results/$tag-matches.txt";;
esac
