#!/bin/bash
# renders the named body variants side by side
cd /home/user/art
for k in "$@"; do timeout 100 ../bl/bin/python human.py $k 2>&1 | grep -E "Error|line [0-9]" & P="$P $!"; done; wait $P
../bl/bin/python -I - "$@" <<'P'
import sys
from PIL import Image
o=Image.new('RGB',(780*len(sys.argv[1:]),440))
for j,k in enumerate(sys.argv[1:]):
    for i in range(3):o.paste(Image.open(f'/tmp/h{k}{i}.png').convert('RGB'),(j*780+i*260,0))
o.save('/tmp/v.jpg')
P
