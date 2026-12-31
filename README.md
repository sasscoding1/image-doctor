# Image doctor

Product photos look blurry, the page is slow, or the text jumps while it loads? This script checks every photo on the page, tells you what is wrong with it, and suggests the fix.

**Try it:** https://codepen.io/shoron-wordpress-shopify-developer/pen/yyXBZxM

## Use it on your page

1. Open the page in Chrome or Edge and press `F12`. Scroll down once, so all photos have loaded, and go back to the top.
2. Copy [`image-doctor.js`](image-doctor.js), paste it into the **Console** and press Enter.
3. Run:

```js
await imageDoctor.check()
```

It changes nothing on the page and sends nothing anywhere. Check the phone size too, with the device toolbar (`Ctrl+Shift+M`), because photos are often shown at another size there.

## What it finds

| Problem | Suggested fix |
|---|---|
| The file is too small for its place, so it looks blurry | A file of the width it names |
| The file is far bigger than its place | A file of the width it names |
| No room is kept while the photo loads, so the page jumps | `width` and `height` attributes |
| The main photo on the first screen has `loading="lazy"` | `loading="eager" fetchpriority="high"` |
| A photo far down the page loads right away | `loading="lazy"` |
| No `alt` attribute | A short description |
| The file does not load | Check the address |

The widths are for sharp screens, which means twice the size on the page. For another density:

```js
await imageDoctor.check(document, { density: 1.5 })
```

## Shopify and WordPress

- **Shopify:** the width goes in the filter, for example `{{ image | image_url: width: 800 | image_tag }}`. `image_tag` adds `width` and `height` itself.
- **WordPress:** `wp_get_attachment_image( $id, 'large' )` prints `width`, `height` and `srcset`. Blurry photos often come from a theme that asks for the `thumbnail` size.

## Why not just look at naturalWidth?

With `srcset`, the browser corrects `naturalWidth`, so it is not the width of the file. This script loads the chosen file once more on its own to get the real number. It normally comes from the browser cache.

## Limits

- It checks `<img>`, not CSS background images.
- It counts pixels, not kilobytes. A photo of the right width can still be saved badly.
- An `alt=""` is accepted, because that is right for decoration. It can't judge whether a product photo needs words.
- The check for jumping needs a Chromium browser.

## Tests

[`test.html`](test.html) builds 16 small pages with photos of known sizes. For 15 of them it also measures whether the text really moves while the photo loads. Serve the folder with any local web server and open it.

See also: [overflow-finder](https://github.com/sasscoding1/overflow-finder), for a photo that makes the page scroll sideways.

Made by [Sheikh Abu Sufian Shoron](https://github.com/sasscoding1), WordPress and Shopify developer at [Thecodude](https://thecodude.com/). Built with help from an AI coding assistant.
