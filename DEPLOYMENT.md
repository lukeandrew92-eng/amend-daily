# GitHub Pages Deployment

## Create the repository

1. Sign in to GitHub.
2. Create a new repository, for example `amend-daily-prototype`.
3. Choose Public for the simplest free GitHub Pages setup, or use the visibility supported by the organisation's plan.
4. Do not initialise with another application template.

## Upload the project

Upload the contents of this folder to the repository root. `index.html` must be at the root, not inside another nested folder.

The repository should begin like this:

```text
amend-daily-prototype/
  index.html
  manifest.webmanifest
  service-worker.js
  css/
  js/
  data/
  assets/
```

You can upload through the GitHub website or use Git:

```bash
git init
git add .
git commit -m "Add Amend Daily prototype"
git branch -M main
git remote add origin YOUR_REPOSITORY_ADDRESS
git push -u origin main
```

## Enable GitHub Pages

1. Open the repository.
2. Open Settings.
3. Open Pages.
4. Under Build and deployment, choose Deploy from a branch.
5. Select `main` and `/ (root)`.
6. Save.
7. Wait for GitHub to publish the HTTPS address.

The URL will normally resemble:

```text
https://ACCOUNT.github.io/amend-daily-prototype/
```

All app paths are relative, so repository-subfolder hosting is supported.

## First deployment test

Open the published HTTPS URL in Android Chrome and verify:

1. The splash screen loads.
2. The wordmark displays correctly.
3. Onboarding completes.
4. The assessment can be paused and resumed.
5. Refresh preserves progress.
6. Chrome offers Install app or Add to Home screen.
7. The installed icon uses the Amend symbol.
8. Airplane mode relaunches the cached app after one successful online load.
9. A new deployment produces the Update now banner.

## Deploying an update

1. Change the relevant files.
2. Increase `version` or `contentVersion` in `app-config.js` when appropriate.
3. Change `CACHE_VERSION` in `service-worker.js`.
4. Commit and push.
5. Wait for GitHub Pages to redeploy.
6. Open the app online and confirm the update banner.
7. Press Update now and confirm local data remains.

## Common issues

### The app does not install

Check:

- The site is using the GitHub Pages HTTPS URL.
- `manifest.webmanifest` returns successfully.
- 192px and 512px icons return successfully.
- `service-worker.js` is registered within the same repository scope.
- The start URL loads successfully.
- The app is not already installed.

### The page is blank after an update

1. Open Chrome site settings for the deployed URL.
2. Clear site data only after exporting a backup if participant data matters.
3. Reload online.
4. Inspect the browser console and service-worker status.

The application includes a fallback screen rather than intentionally rendering a blank page when local state is malformed.

### Changes do not appear

Increase `CACHE_VERSION` in `service-worker.js`, then redeploy. An installed service worker can continue serving its previous cached application shell until the new worker activates.

## Custom domain

A custom domain can be configured later through GitHub Pages. Keep HTTPS enabled and test the install path again after changing domains.
