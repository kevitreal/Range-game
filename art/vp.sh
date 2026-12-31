#!/bin/bash
cd /home/user/art;S=$1;shift
for k in "$@"; do timeout 170 ../bl/bin/python people.py $k $S 2>&1 | grep -E "Error|line [0-9]|verts" & P="$P $!"; done; wait $P
../bl/bin/python -I - "$@" <<'P'
import sys
from PIL import Image
n=len(sys.argv)-1;o=Image.new('RGB',(800*n,560))
for j,k in enumerate(sys.argv[1:]):
    for i in range(2):o.paste(Image.open(f'/tmp/q{k}{i}.png').convert('RGB'),(j*800+i*400,0))
o.save('/tmp/v.jpg')
P
