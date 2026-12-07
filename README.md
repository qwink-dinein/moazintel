# Moazintel website

Static five-page website for moazintel.com. Plain HTML, CSS and JavaScript: no build step, no dependencies, no node_modules.

```
index.html          Home
reports.html        Get the Report (report builder)
capabilities.html   Capabilities
about.html          About
contact.html        Request a briefing
styles.css          All styles
app.js              All behaviour (map, forms, builder, animations)
assets/             Emblem; add founder-portrait.png here
```

## Upload to any Git repository

### Option A: in the browser (GitHub, GitLab or Bitbucket)
1. Unzip the file. You get a folder called `moazintel-website`.
2. Open your repository's page and choose **Add file → Upload files** (GitLab: **+ → Upload file**; Bitbucket: **… → Add file**).
3. Open the `moazintel-website` folder and drag in **everything inside it**, including the `assets` folder. Don't drag the outer folder itself, so `index.html` sits at the top of the repository.
4. Write a message such as `Add Moazintel website` and commit.

### Option B: from a terminal
Create an empty repository on GitHub, GitLab or Bitbucket first, then run these commands from inside the unzipped folder. Replace the URL with your repository's URL.

```bash
cd moazintel-website
git init
git add .
git commit -m "Add Moazintel website"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
git push -u origin main
```

If the repository already has files, such as a README created by GitHub, run this before `git push`:

```bash
git pull origin main --allow-unrelated-histories
```

## Put it live on Cloudflare Pages
1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**, then choose the repository.
2. Framework preset: **None**. Leave **Build command** empty and set **Build output directory** to `/`.
3. Click **Deploy**, then add `moazintel.com` under **Custom domains**.

Every later commit to the repository updates the live site automatically.

To preview the site locally, open `index.html` in a browser.

## Before launch
- Add the founder photo as `assets/founder-portrait.png` (portrait, 4:5). Until then the About page shows the emblem.
- Optional: add `assets/hero-map.jpg` as a backdrop behind the theatre map.
- Confirm the general desk address. It's written as `infro@moazintel.com`, as in the PRD; if it should be `info@`, find and replace it in the five HTML files.
- Forms open the visitor's email app with a pre-filled message to yousuf@moazintel.com. The site has no server to receive them directly; a Cloudflare Pages Function or a form service can add that later.
