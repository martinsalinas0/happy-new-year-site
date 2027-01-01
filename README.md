# Happy New Year 2027

A one-page animated New Year's greeting from Martin & Scout. Plain HTML, CSS and JavaScript with no build step: open `index.html` to play it.

## Put it on GitHub Pages

The 2027 page is developed on the `2027` branch and published from `main`.

1. Make sure the repository is **public** (**Settings → General → Danger Zone**).
2. Push the branch, then publish it to `main`:

   ```sh
   git push -u origin 2027
   git push origin 2027:main
   ```

   If `main` has commits that `2027` doesn't, the second push is refused. Open a pull request from `2027` into `main` instead.

3. In the repository, go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose `main` and `/ (root)`, then **Save**.
5. After a minute or so the page is live at <https://martinsalinas0.github.io/happy-new-year-site/>.
