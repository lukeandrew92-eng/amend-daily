# Upload this flat package to GitHub Pages

This build contains **no folders**. Every app file is at the same level so GitHub's web uploader can accept the full project in one selection.

## Upload

1. Extract `amend-daily-flat-upload.zip`.
2. Open the extracted `amend-daily-flat-upload` folder.
3. Press `Ctrl + A` to select every file.
4. In your empty GitHub repository, choose **Add file → Upload files**.
5. Drag the full selection into the upload area, or press **choose your files** and select all files.
6. Confirm `index.html`, `app.js`, `app.css`, `manifest.webmanifest`, `service-worker.js`, the PNG files, and all data files are shown.
7. Enter `Upload complete Amend Daily app` as the commit message.
8. Press **Commit changes**.

## Publish

1. Open **Settings → Pages**.
2. Choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**.
4. Press **Save**.
5. Wait for GitHub to provide the live HTTPS address.

Do not upload the ZIP itself. Extract it first and upload all of the files inside it.
