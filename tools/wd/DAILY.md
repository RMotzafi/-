# Daily YouTube run (songs + singers)
Needs env var YOUTUBE_API_KEY. State lives in /mnt/project-files/nadiron/songs/ and /mnt/project-files/nadiron/wdcache/wd.tgz.
1. tar xzf /mnt/project-files/nadiron/wdcache/wd.tgz -C /tmp   (restores /tmp/wd and /tmp/lex.json)
2. mkdir -p /tmp/wdscripts && cp tools/wd/*.py /tmp/wdscripts/ && cp /mnt/project-files/nadiron/songs/hw_song.json /tmp/wd/
3. cd /tmp/wdscripts && python3 songpop.py youtube singers   (60 songs + 35 singers; stops on quota)
4. cd <repo> && python3 /tmp/wdscripts/build.py && node tools/coverage.js
5. bump ?v= in index.html, commit, push to main.
