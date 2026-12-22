# Stargazer Lily Bouquet

[Explore the bouquet](https://nasafuriy.github.io/stargazer-lily-bouquet/) · [Download the source](https://github.com/nasafuriy/stargazer-lily-bouquet/archive/refs/heads/main.zip)

A blue butterfly flies between pink stargazer lilies as the bouquet takes shape. The camera moves in close to the petals, then pulls back. Drag left or right to see the flowers from another angle.

<p align="center">
  <img src="bouquet.jpg" width="48%" alt="Pink stargazer lilies in a folded paper bouquet">
  <img src="petals.jpg" width="48%" alt="A blue butterfly flying above the petals">
</p>

## Run it locally

Download and unzip the source, then open `index.html` in a WebGL browser with graphics acceleration enabled. Three.js and the soundtrack are included. The scene runs offline without a build step.

- **Drag** the bouquet with a mouse or finger to rotate it.
- **Replay** restarts the bloom, flight and camera movement.
- **Music** toggles *Blue Wings*, a harp instrumental. If autoplay is blocked, tap the scene to start the music.
- With reduced motion enabled, the page opens on the assembled bouquet. You can still rotate it by hand.

## Customize the scene

| File | What to change |
| --- | --- |
| [bouquet.js](bouquet.js) | Flower geometry, colors, leaves and wrapping |
| [formation.js](formation.js) | How the flowers assemble and open |
| [butterfly.js](butterfly.js) | Wings, body, flight and trail |
| [track.js](track.js) | Flight coordinates sampled ten times per second |
| [flight.js](flight.js) | Camera, lights, timing and interaction |

Edit [soundtrack.py](soundtrack.py) and run `python soundtrack.py` with NumPy and FFmpeg installed to render a new MP3. The optional [track.py](track.py) tool estimates a blue butterfly's path from a 15-second portrait clip with matching framing. It overwrites `track.js`, so keep a copy before experimenting.

To publish your fork, go to **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/ (root)**, then save.

## License

The original code, previews and *Blue Wings* are available under the [MIT License](LICENSE). The bundled Three.js library retains its [own MIT notice](licenses/three.js.txt).
