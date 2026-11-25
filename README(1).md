# U-GROOVE

Select a folder of your songs to play through. Add tags to build playlists on the fly. Edit out silence or parts you don't like or change the speed to your liking. Get full control over your sound. 

## Demo songs (the `Defaults` folder)

Songs in `Defaults/` ship with the site. Visitors see a **Try Demo Songs** button that loads them, tags and all.

**Setting it up**

1. Put the audio files in `Defaults/` (keep the set small, visitors download all of it).
2. Tag/edit them in U-Groove. Either use your normal library (your config already has them), or pick the `Defaults` folder itself as the music folder.
3. From the repo root run `node build-defaults.js` (or `node build-defaults.js path/to/u-groove-config.json`). This writes `Defaults/defaults.json`: the file list plus the tags/settings for only those songs.
4. Commit `Defaults/` and push. Re-run step 3 any time you change the demo songs or their tags.

Add `Defaults/u-groove-config.json` to `.gitignore` if you used the "pick the Defaults folder" route.

**How visitor edits work**

- Shipped tags/settings are the starting point for each demo song.
- If a person edits a demo song (tags, speed, trim, fades...), the edit is saved in their own config and always wins over the shipped version.
- Demo songs they haven't touched are not stored in their config, so they pick up any updates you ship later.
- With no folder selected, edits autosave to the browser's localStorage; the save button downloads them as a normal `u-groove-config.json`.
