#!/usr/bin/env bash
# Measures a frozen copy of the current rules, so cards can be edited while it runs.
# Usage: bash tools/measure.sh <tag> <cards|levels|matches|ladder|builds> [salt]
# Each kind is split into independent parts, three processes of two workers at a time.
tag=$1; kind=$2; salt=${3:-1}; root=$(pwd); dir=.shots/frozen-$tag-$kind; mkdir -p "$dir/.shots" results; cp -r src tools package.json "$dir/"; cd "$dir"; export WORKERS=2
case $kind in
  cards) for g in 0 1 2; do for k in 1 2 3; do node tools/run.mjs lab-part ${N:-400} $((salt * 100 + g * 3 + k)) > /dev/null & done; wait; done; node tools/run.mjs lab-report $salt > "$root/results/$tag-cards.txt";;
  levels) for pair in "2 3" "4 5"; do for l in $pair; do LEVEL=$l node tools/run.mjs levels ${N:-210} $salt > lv$l.txt & done; wait; done; cat lv*.txt | grep level > "$root/results/$tag-levels.txt";;
  builds) for k in 0 1 2; do PART=$k/3 node tools/run.mjs builds ${N:-120} $salt > b$k.txt & done; wait; cat b*.txt | grep 'n=' | sort -rn > "$root/results/$tag-builds.txt";;
  ladder) for l in 2 3 4; do LEVEL=$l node tools/run.mjs ladder ${N:-30} $salt > ld$l.txt & done; wait; cat ld*.txt | grep beats > "$root/results/$tag-ladder.txt";;
  matches) for t in 3 5 7; do TARGET=$t node tools/run.mjs matches ${N:-160} $salt > m$t.txt & done; wait; for t in 3 5 7; do echo "== first to $t"; cat m$t.txt; done > "$root/results/$tag-matches.txt";;
esac
