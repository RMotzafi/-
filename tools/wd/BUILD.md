# Rebuilding bank.js
State lives in /mnt/project-files/nadiron/songs/ and /mnt/project-files/nadiron/wdcache/wd.tgz.
Songs and singers are ranked by Deezer (75%: artist fans / track rank, as percentiles) and Hebrew Wikipedia pageviews (25%); not found on Deezer = pushed down. Songs in the Apple Music Israel chart (apple_il.json) are always common.
To refresh Deezer: delete deezer_singers.json / deezer_songs.json, run build.py once (writes singer_items.json), then `python3 deezer.py labels singers songs latin` (~40 min, resumable), then build.py again.
1. tar xzf /mnt/project-files/nadiron/wdcache/wd.tgz -C /tmp   (restores /tmp/wd and /tmp/lex.json)
2. mkdir -p /tmp/wdscripts && cp tools/wd/*.py /tmp/wdscripts/ && cp /mnt/project-files/nadiron/songs/hw_song.json /tmp/wd/
3. cd <repo, at /home/user/-> && python3 /tmp/wdscripts/build.py && node tools/coverage.js
4. bump ?v= in index.html, commit, push to main.
