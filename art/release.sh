#!/bin/bash
# builds the standalone copy: release.sh DEST
set -e; D=$1; S=/home/user/game; mkdir -p "$D"; for d in js assets icons; do mkdir -p "$D/$d"; rsync -a --delete "$S/$d/" "$D/$d/" 2>/dev/null || { rm -rf "$D/$d"; cp -r "$S/$d" "$D/$d"; }; done; cp "$S"/{index.html,style.css,manifest.webmanifest} "$D/"; touch "$D/.nojekyll"
cd "$D"; V=$(cat index.html style.css manifest.webmanifest js/* assets/*.* assets/shop/* icons/* | sha1sum | cut -c1-10); L=$( (echo ./; find index.html style.css manifest.webmanifest js assets icons -type f | sort) | python3 -c "import sys,json;print(json.dumps([l.strip() for l in sys.stdin]))")
python3 - "$V" "$L" <<'P'
import sys;s=open('/home/user/art/sw.template.js').read();open('sw.js','w').write(s.replace('__VERSION__',sys.argv[1]).replace('__FILES__',sys.argv[2]))
P
echo "$V $(du -sh . --exclude=.git | cut -f1)"
