// Finds photos that look blurry, waste data, make the page jump or load at the wrong moment.
// Paste into the browser console, then run: await imageDoctor.check()

globalThis.imageDoctor = (() => {
  const style = (el) => el.ownerDocument.defaultView.getComputedStyle(el);

  function name(img) {
    const url = img.currentSrc || img.src;
    if (url && !/^(data|blob):/.test(url)) return decodeURIComponent(url.split(/[?#]/)[0].split("/").pop()) || url;
    return img.id ? "#" + img.id : img.classList[0] ? "." + img.classList[0] : "img";
  }
  const isVector = (url) => /^data:image\/svg|\.svg([?#]|$)/i.test(url);

  // The real pixels of the file. With srcset, naturalWidth is not the file's own width, so load it on its own.
  async function pixels(img) {
    const url = img.currentSrc || img.src;
    if (!url || isVector(url) || !img.complete || !img.naturalWidth) return null;
    if (!img.srcset && !img.closest("picture")) return { width: img.naturalWidth, height: img.naturalHeight };
    const copy = new Image();
    copy.src = url;
    try { await copy.decode(); } catch { return null; }
    return { width: copy.naturalWidth, height: copy.naturalHeight };
  }

  // How wide the whole photo is on the page, also when object-fit cuts a part off
  function shownWidth(img, real) {
    const x = img.clientWidth / real.width, y = img.clientHeight / real.height;
    const fit = style(img).objectFit;
    return real.width * (fit === "cover" ? Math.max(x, y) : fit === "contain" ? Math.min(x, y) : x);
  }

  // Does the page keep room for the photo before it has loaded?
  function keepsRoom(img) {
    const s = style(img);
    if (/absolute|fixed/.test(s.position)) return true;
    if (s.aspectRatio !== "auto") return true;   // from CSS, or from the width and height attributes
    const height = img.computedStyleMap?.().get("height")?.toString();
    return height === undefined || height !== "auto";
  }

  // density 2 means: sharp on phones and good laptops
  async function check(doc = document, { density = 2 } = {}) {
    const view = doc.defaultView, screen = view.innerHeight, problems = [];
    const add = (id, img, reason, fix, extra) => problems.push({ id, element: img, name: name(img), reason, fix, ...extra });
    const images = [...doc.images].filter((img) => img.src || img.srcset);
    const top = (img) => img.getBoundingClientRect().top + view.scrollY;
    const seen = images.filter((img) => img.clientWidth > 0 && style(img).visibility === "visible");

    // The biggest photo on the first screen is the one people wait for
    const area = (img) => img.clientWidth * Math.min(img.clientHeight, Math.max(0, screen - top(img)));
    const main = seen.filter((img) => top(img) < screen && img.clientHeight > 0).sort((a, b) => area(b) - area(a))[0];

    for (const img of images) {
      if (img.complete && !img.naturalWidth && !isVector(img.src)) { add("broken", img, "does not load", "Check the address of the file"); continue; }
      if (!img.hasAttribute("alt")) add("alt", img, "has no alt text, so screen readers and Google get no description", 'alt="What the photo shows"');
      if (!seen.includes(img)) continue;

      const real = await pixels(img);
      if (real) {
        const shown = shownWidth(img, real), need = Math.ceil(shown * density / 10) * 10;
        if (real.width < need * 0.6) add("blurry", img, `is ${real.width}px wide but shown at ${Math.round(shown)}px, so it looks blurry`, `Use a file about ${need}px wide`, { need });
        else if (real.width > need * 1.6 && real.width - need > 300) add("heavy", img, `is ${real.width}px wide but shown at ${Math.round(shown)}px, so visitors download pixels they never see`, `A file about ${need}px wide is enough`, { need });
      }
      if (!keepsRoom(img)) add("jump", img, "keeps no room while it loads, so the page jumps", real ? `width="${real.width}" height="${real.height}"` : "Add the width and height attributes");
      if (img === main && img.loading === "lazy") add("late", img, "is the main photo on the first screen, but it is told to wait", 'loading="eager" fetchpriority="high"');
      if (top(img) > screen * 2.5 && img.loading !== "lazy") add("early", img, "is far down the page, but loads right away", 'loading="lazy"');
    }
    if (problems.length) console.table(problems.map(({ name, reason, fix }) => ({ photo: name, reason, fix })));
    else console.log(`${images.length} photo(s) checked. Nothing to fix.`);
    return problems;
  }

  return { check };
})();
