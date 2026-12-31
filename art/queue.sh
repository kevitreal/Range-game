#!/bin/sh
cd /home/user/art
while [ -e /proc/$1 ]; do sleep 1; done
../bl/bin/python pano.py 6144 700000 > /tmp/pano.log 2>&1
