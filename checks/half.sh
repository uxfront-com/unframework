#!/usr/bin/env bash
# half.sh <inkline checkout>: writes ui/components-half, ui/components with 25 of its 50 families. They import only each
# other, and their modules are as large on average as the whole's. The others keep the recipes that these import
set -euo pipefail; cd "$1/ui"
keep=" alert badge button calendar card checkbox color-picker context-menu date-picker dialog drawer dropdown-menu field input popover radio sidebar slider spinner stepper switch textarea time-picker toast tooltip "
rm -rf components-half; rsync -a --exclude='/preview*' --exclude='node_modules/.vite' components/ components-half/
for d in components-half/src/components/*/; do f=$(basename "$d"); [[ $keep == *" $f "* ]] || find "$d" -type f ! -name '*.styleframe.ts' -delete; done
for d in components components-half; do echo "$d $(find $d/src -name '*.uf.ts*' | wc -l) modules, $(find $d/src -name '*.uf.ts*' -exec cat {} + | wc -c) bytes"; done
