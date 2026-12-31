# HKDSE Quick-Study

[Open the student hub](https://ntts15.github.io/quick-study-hub/)

Choose Mathematics, Biology, Chemistry, BAFS, Economics, Geography or THS after entering the class password. Use **All subjects** in the chapter panel to switch notebooks. Use **Lock** before leaving a shared device. Locking clears the current tab’s access key. Notebook progress stays in the browser.

GitHub Pages serves `docs/` on main. The notebooks are encrypted locally. This shared password offers casual classroom access control only. Anyone can download the encrypted files and try guesses offline.

## Updating lessons

Use Node 22 or later on the teaching computer with the sibling source folders specified in `build.mjs`. The hub uses biology.mjs to assemble Biology chapters 2–30 in memory from the original Quick-Study HTML, including past-paper years and references. Only the chapter navigation and badges are adapted from the student site. The separate Biology site has its own release list. Economics and Geography use the topic pages linked from their respective directories. THS uses the bilingual units linked from `THS_DSE/Quick Study_THS/Live_Version/index.html`. The Chemistry, BAFS and THS icons come from their source notebooks. Run `node build.mjs` with STUDY_PASSWORD supplied through the environment. Preview `docs/index.html` and commit the regenerated files together. Each rebuild requires a fresh login. Keep passwords and readable lesson files out of this repository.

## Published files

Each folder under `docs/` for mathematics, biology, chemistry, bafs, economics, geography and ths contains an encrypted `index.js` with the directory and shared assets. Each lesson has its own encrypted file alongside it, such as `biology/ch02.js` or `bafs/1a.js`. The browser loads the selected lesson on demand. The website icons live in `docs/icons/`. Student links keep the same query parameters, for example `?subject=biology&ch=ch02`.
