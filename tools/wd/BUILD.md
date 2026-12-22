# Rebuilding bank.js
State lives in /mnt/project-files/nadiron/songs/ and /mnt/project-files/nadiron/wdcache/wd.tgz.
Songs and singers are ranked by Hebrew Wikipedia pageviews; songs in the Apple Music Israel chart (apple_il.json) are always common.
1. tar xzf /mnt/project-files/nadiron/wdcache/wd.tgz -C /tmp   (restores /tmp/wd and /tmp/lex.json)
2. mkdir -p /tmp/wdscripts && cp tools/wd/*.py /tmp/wdscripts/ && cp /mnt/project-files/nadiron/songs/hw_song.json /tmp/wd/
3. cd <repo, at /home/user/-> && python3 /tmp/wdscripts/build.py && node tools/coverage.js
4. bump ?v= in index.html, commit, push to main.
