#!/bin/sh
cd /home/user/art
while pgrep -x -f "../bl/bin/python pano.py 6144 700000" >/dev/null; do sleep 2; done
for k in m1 m2 m3 f1 f2; do ../bl/bin/python people.py $k 1024 > /tmp/p_$k.log 2>&1; done
