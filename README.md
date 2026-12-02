# One Percent

A free task and goal tracker that installs on your phone like an app (PWA).
Everything is saved on your device. There is no server and no account.

## Put it online with GitHub Pages (free)

1. On GitHub, create a new **public** repository, for example `one-percent`.
2. Upload every file and folder from this project (index.html, sw.js, manifest.webmanifest, css, js, icons) to the repository root.
   Use **Add file > Upload files**, drag everything in, then **Commit changes**.
3. Open **Settings > Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**,
   choose the **main** branch and the **/ (root)** folder, then **Save**.
4. After a minute your app is at `https://YOUR-USERNAME.github.io/one-percent/`.

## Install on your phone

- **iPhone:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the link in Chrome, tap the menu, then **Install app**.

## Updating the app later

Upload the changed files to the repository again. If the old version still shows,
change `CACHE = 'one-percent-v2'` in `sw.js` to `one-percent-v2` (and so on) so phones fetch the new files.

## Back up your data

More > Backup > Export backup. Keep the file somewhere safe. Clearing your browser data erases the app's data.
