# sage park portfolio

My design portfolio: [psage0817.github.io/sage-portfolio-site](https://psage0817.github.io/sage-portfolio-site/)

The site is built around an old desktop media player. Every page is a window, the home page opens on a live view of San Diego or St. Louis, and there's a playlist in the corner. It's plain HTML, CSS and JavaScript with no framework or build step, hosted on GitHub Pages.

## Pages

| Page | What's on it |
| --- | --- |
| `index.html` | The home window, selected work, design extras, contact |
| `invetty.html` | invetty, an app for event guests to share dietary needs privately (case study) |
| `softspot.html` | softspot, a pet journal made at the WashUX Designathon (case study) |
| `sens-synth.html` | sens synth, a synth you play in ASL with MediaPipe hand tracking, with the real app running live in a window |
| `kitchenette.html` | kitchenette, a kitchen buddy you text like a friend, made for a friend with a sensitive stomach (case study) |
| `strike.html` | Strike Magazine STL, issues 10 to 12 and social graphics (design extra) |
| `sleep-mode.html` | sleep mode, a redesign of iOS StandBy inspired by the Korean water clock (design extra), with the real app running in an iPhone frame |
| `about.html` | About me, experience and education, photos, fine arts |

## Running it locally

Any static server works. From the repo folder:

```
python3 -m http.server
```

Then open http://localhost:8000.

## How it's organised

`css/aero.css` and the shared scripts (`startmenu.js`, `aero.js`, `player.js`) are used on every page, and `sayhi.js` on every page with the drawing window. Most pages also have their own stylesheet and script, for example `strike.html` uses `css/strike.css` and `js/strike.js`, and the home page uses `js/home.js`. The case studies and `sleep-mode.html` share `css/case.css` and `js/case.js`. `css/site.css` is left over from an older version and isn't used.

```
css/       aero.css (shared), case.css, softspot.css, strike.css, about.css, sens.css (sens synth), kit.css (kitchenette), wake.css (sleep mode), ask.css (the sagebot chat)
js/        shared: startmenu, aero, player, sayhi (the drawing window), ask (the sagebot chat)
           home: glass (the window view), sky, home
           case studies: case, invetty, softspot
           sens synth: sens
           kitchenette: kit
           sleep mode: wake
           strike: strike, social
           about: about, etc, minidesk
img/       images for each page, in folders by page
video/     screen recordings for the case studies and sleep mode
fonts/     the handwriting font
chat/      sagebot's server and notes (see chat/README.md)
```

## Editing content

**Colours.** The few colours at the top of `:root` in `css/aero.css` (`--tint`, `--accent`, `--seek`, `--notes`, `--ground-pick`, `--night-top`, `--night-bot`). Everything else on the site is mixed from these, for both day and night.

**sagebot.** What the chat knows is in `chat/about-sage.md`, and how it answers is in `chat/rules.md`. After changing either, deploy the worker again (`chat/README.md` has the steps). The chat window itself is `js/ask.js` and `css/ask.css`; its suggested questions are `TRY` near the top of `js/ask.js`, and the reload button in its titlebar starts a new chat.

**Start menu.** Each page lists its own menu items in `window.SPMenu`, just above where it loads `js/startmenu.js`.

**Playlist.** The Spotify playlist link, its name and the song count are at the top of `js/player.js`.

**Home.** The rotating words under the headline are the `WORDS` lists in `js/home.js`. To add a project to the work section, copy one of the `<article class="proj">` blocks in `index.html`. Design extras are the smaller `<article class="proj exp-card">` blocks under them; copy one to add another. Every card's picture is a short muted clip (`video/*-loop.mp4`, about 12 seconds, 960×600) with a poster image of its first frame; it plays only while the card is on screen, and not at all for people who turn off animations.

**Case studies.** Each `<section class="sec">` sets its name and icon in the side menu with `data-name` and `data-icon`.

**sens synth.** The live app's address is `LIVE` in `js/sens.js` (and the links in `sens-synth.html`). The hero video is `video/sens-video.mp4`, the clips in "how you play" are `video/sens-letters.mp4`, `sens-picking.mp4` and `sens-hearts.mp4`, and the home card's clip is `video/sens-synth-loop.mp4`. The ASL hand drawings are in `img/sens/hands`. The hand landmark diagram is an inline SVG in the "how it sees your hands" section.

**kitchenette.** The video at the top is the whole prototype recording, `video/kit-full.mp4`. The one in "the working feature" is `video/kit-demo.mp4`, the same recording starting from the tap on the chat tab. The screens are in `img/kit`, and the home card's clip is `video/kitchenette-loop.mp4`.

**Sleep mode.** The live app's address is `LIVE` in `js/wake.js` (and the links in `sleep-mode.html`). The hero video is `video/wake-room.mp4`, and the home card's clip is `video/room-loop.mp4`.

**Strike.** Story names and page numbers for each issue are in the `ISSUES` list at the top of `js/strike.js`. In `strike.html`, `data-pages` on an issue limits it to certain spreads, for example `data-pages="10-25,44-47"`. The look of the page flips is set by the `set` line in `js/strike.js`.

**About.**
- The intro is in `about.html`. Wrap a word in `<mark class="hl">` to highlight it.
- The resume is `sage-park-resume.pdf` in the top folder. To update it, replace that file with the new PDF under the same name.
- Each role in experience is an `<li><details>` in `about.html`. The `<summary>` is the line you see; the list under it is what opens.
- The logo: `img/brand/mark.webp` is the small fish mark in every titlebar and on the s.park button (`.app-orb` in `css/aero.css`). The browser tab icon is `favicon.ico` plus `img/brand/favicon-32.png` and `img/brand/favicon-192.png` (the same round orb; the 192px one is the size Google uses in search results), and `img/brand/apple-touch-icon.png` is the icon when someone saves the site to a phone's home screen. `img/brand/share.jpg` (1200×630) is the picture in link previews when someone shares sagepark.design, set by the `og:image` tag in `index.html`. To change the logo, replace those six files at the same sizes.
- The photos in "currently..." are the `ROLL` list at the top of `js/about.js`. `name` is the caption and `alt` describes the photo for screen readers. Photos go in `img/about/roll/`.
- The fine arts pieces are the `ART` list at the top of `js/etc.js`, with images in `img/etc/` (`m/` small, `l/` large). The three pieces that start open are set in `seed()` in `js/minidesk.js`.

## Testing the home page

- `?city=sd` or `?city=stl` on the URL picks the city.
- `&train` sends a train past straight away, for example `index.html?city=sd&train`.

## Credits

- Type: Satoshi from [Fontshare](https://www.fontshare.com/fonts/satoshi), and SF Pro on Apple devices. The handwriting font is Le Jardin Du Bonheur.
- The playlist plays through Spotify's embed.
