# HKDSE Quick-Study

[Open the student hub](https://ntts15.github.io/quick-study-hub/)

Choose Mathematics, Biology, Chemistry or BAFS after entering the class password. Use **All subjects** in the chapter panel to switch notebooks. Use **Lock** before leaving a shared device. Locking clears the current tab’s access key. Notebook progress stays in the browser.

GitHub Pages serves `docs/` on main. The notebooks are encrypted locally. This shared password offers casual classroom access control only. Anyone can download the encrypted files and try guesses offline.

## Updating lessons

Use Node 22 or later on the teaching computer with the sibling source folders specified in `build.mjs`. The hub uses biology.mjs to assemble Biology chapters 2–30 in memory from Quick-Study and the student styles and scripts. The separate Biology site has its own release list. The Chemistry and BAFS icons come from their source notebooks. Run `node build.mjs` with STUDY_PASSWORD supplied through the environment. Preview `docs/index.html` and commit the regenerated files together. Each rebuild requires a fresh login. Keep passwords and readable lesson files out of this repository.

Mathematics uses `docs/mathematics/index.js` for the directory and shared assets, with one encrypted file per chapter alongside it (`ch01.js`, etc.).
