# Lugh Autohaus

Website for Lugh Autohaus: detailing, paint correction, PPF, ceramic coating and tints.

The home page is an action-driven film. It plays itself up to each chapter, then waits for the visitor to click, scroll, swipe or press a key before playing the next part. At the end, tiles link to the Services, About and Contact pages.

Plain HTML, CSS and JavaScript. There is no build step.

## Files

- `index.html`, `app.js`: the film experience
- `packages.html`, `about.html`, `contact.html`, `pages.js`: inner pages
- `styles.css`: all styles
- `video/lugh-1080.mp4` (desktop) and `video/lugh-720.mp4` (mobile): the film
- `img/`: logo, poster and page images

## Run locally

```bash
python3 serve.py 5201 .
```

Then open http://localhost:5201. Use `serve.py` rather than `python3 -m http.server`: the video needs HTTP Range support so Skip and the timeline can jump around in it.

## Deploy

Any static host works (Vercel, Netlify, Cloudflare Pages, GitHub Pages). On Vercel, the framework preset must be **Other**, with no build command. `vercel.json` sets this.

## To do

- Real phone number, email, address and opening hours on `contact.html`
- Connect the booking form to a backend or form service (see `pages.js`)

## Image credits

- `img/ph-audi-studio*.webp`: edited from [Audi RS7 C8](https://commons.wikimedia.org/wiki/File:Audi_RS7_C8_IMG_2068.jpg) by Alexander Migl, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The edited image is shared under the same licence.
