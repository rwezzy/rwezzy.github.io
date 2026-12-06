# rwezzy.github.io

My personal site: https://rwezzy.github.io

The home page is a 3D desk built with Three.js. A model of a Lite 6 robot arm picks up a panel for each section (Projects, Research, Background, Beyond) and brings it to the camera. If you would rather skip the animation, `?mode=lite` gives a plain version of the same page, and the site follows your system's reduced-motion setting.

It is plain HTML, CSS and JavaScript, with no build step.

## Run it locally

```bash
python -m http.server 8145
```

Then open http://127.0.0.1:8145. It needs a local server instead of opening `index.html` directly, because the page loads JavaScript modules and 3D models.

## Where things are

| Path | What it is |
|---|---|
| `index.html` | All the page text, section by section |
| `js/` | The 3D desk, the arm animation and the photo gallery |
| `css/` | Styles |
| `models/` | 3D models, including the SoundScope mount |
| `images/`, `videos/`, `assets/` | Photos and project videos |
| `classic.html` | The older, flat version of the site |
| `resume.pdf` | My résumé, without my phone number |
