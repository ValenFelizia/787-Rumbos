/**
 * Mide el carrusel de logos de la home (PartnersMarquee) en un navegador real.
 *
 * No depende de la implementación: ubica la sección por el logo de Copa,
 * graba en cada frame la caja de cada logo y la ventana visible del carrusel,
 * y de eso saca saltos, solapes, huecos y scroll horizontal de página.
 *
 * Uso (con el sitio ya servido, por ejemplo `next start -p 3200`):
 *   npm run measure:marquee -- --base-url http://127.0.0.1:3200 --label after
 * Opciones:
 *   --out <dir>        carpeta de capturas y JSON (default .artifacts/partners)
 *   --only a,b         corre solo esos escenarios (ver SCENARIOS)
 *   --viewports 390,1280,2560
 *   --sample-ms 8000   duración del muestreo por escenario
 *   --full-cycle       suma una corrida a velocidad real de un ciclo completo por viewport
 *   --no-assert        no termina con código 1 si algo falla
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";

const { values: args } = parseArgs({
  options: {
    "base-url": { type: "string", default: "http://127.0.0.1:3100" },
    label: { type: "string", default: "measure" },
    out: { type: "string", default: ".artifacts/partners" },
    only: { type: "string" },
    viewports: { type: "string", default: "390,1280,2560" },
    "sample-ms": { type: "string", default: "8000" },
    "full-cycle": { type: "boolean", default: false },
    "no-assert": { type: "boolean", default: false },
  },
});

const BASE_URL = args["base-url"].replace(/\/$/, "");
const LABEL = args.label;
const OUT_DIR = path.resolve(args.out);
const SAMPLE_MS = Number(args["sample-ms"]);
const VIEWPORTS = args.viewports.split(",").map(Number);
const ONLY = args.only ? new Set(args.only.split(",")) : null;

const LIMITS = {
  jumpPx: 2,
  overlapPx: 0,
  pageOverflowPx: 0,
  reducedMotionTravelPx: 0.5,
  hoverTravelPx: 0.5,
};

const ANCHOR_SELECTOR = 'img[alt="Copa Airlines"]';

mkdirSync(OUT_DIR, { recursive: true });

function viewportFor(width) {
  return { width, height: width <= 480 ? 844 : width >= 2000 ? 1440 : 800 };
}

function slowImageDelay(url) {
  const name = new URL(url).pathname;
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 3001;
  return 1000 + hash;
}

async function openPage(browser, width, { reducedMotion = "no-preference", cpu = 1, slowImages = false, noCache = false, touch = false } = {}) {
  const context = await browser.newContext({
    viewport: viewportFor(width),
    deviceScaleFactor: 1,
    reducedMotion,
    hasTouch: touch,
    isMobile: touch,
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  if (noCache) {
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  }
  if (slowImages) {
    await page.route("**/partners/**", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, slowImageDelay(route.request().url())));
      await route.continue();
    });
  }
  await page.addInitScript(() => {
    window.__marqueeShifts = [];
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const anchor = document.querySelector('img[alt="Copa Airlines"]');
        const section = anchor?.closest("section");
        const inSection = entry.sources?.some((source) => source.node && section?.contains(source.node));
        window.__marqueeShifts.push({ value: entry.value, inSection: Boolean(inSection), t: entry.startTime });
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  return { context, page, cdp };
}

async function gotoHome(page) {
  const started = Date.now();
  await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(ANCHOR_SELECTOR, { state: "attached", timeout: 60_000 });
  return Date.now() - started;
}

async function scrollToMarquee(page) {
  await page.evaluate((selector) => {
    const section = document.querySelector(selector).closest("section");
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, top - window.innerHeight / 3), behavior: "instant" });
  }, ANCHOR_SELECTOR);
}

/**
 * Corre dentro de la página: un rAF por frame durante `ms`, devolviendo para
 * cada frame la caja de cada logo (la parte dibujada, respetando
 * object-fit: contain), si ya cargó, la ventana visible y el estado de las
 * animaciones de la sección.
 */
async function sample(page, ms) {
  return page.evaluate(
    ({ ms, selector }) =>
      new Promise((resolve) => {
        const anchor = document.querySelector(selector);
        const section = anchor.closest("section");
        let clip = anchor.parentElement;
        while (clip && clip !== section) {
          const style = getComputedStyle(clip);
          if (style.overflowX !== "visible") break;
          clip = clip.parentElement;
        }
        const imgs = [...section.querySelectorAll("img")];
        const keyOf = (img) => {
          const src = img.currentSrc || img.src;
          return src.split("/").pop().split(/[-.?]/)[0];
        };
        const frames = [];
        const startedAt = performance.now();
        const tick = (now) => {
          const clipRect = clip.getBoundingClientRect();
          const windowRect = {
            left: Math.max(0, clipRect.left),
            right: Math.min(document.documentElement.clientWidth, clipRect.right),
          };
          const items = imgs.map((img) => {
            const rect = img.getBoundingClientRect();
            const loaded = img.complete && img.naturalWidth > 0;
            let drawnLeft = rect.left;
            let drawnRight = rect.right;
            if (loaded && getComputedStyle(img).objectFit === "contain") {
              const drawnWidth = Math.min(rect.width, (rect.height * img.naturalWidth) / img.naturalHeight);
              drawnLeft = rect.left + (rect.width - drawnWidth) / 2;
              drawnRight = drawnLeft + drawnWidth;
            }
            return [keyOf(img), +rect.left.toFixed(3), +rect.width.toFixed(3), +drawnLeft.toFixed(3), +drawnRight.toFixed(3), loaded ? 1 : 0, +rect.top.toFixed(3), +rect.bottom.toFixed(3)];
          });
          const animations = section
            .getAnimations({ subtree: true })
            .map((animation) => [
              animation.effect.getComputedTiming().duration,
              animation.currentTime,
              animation.playState,
              +animation.effect.target.getBoundingClientRect().width.toFixed(3),
            ]);
          frames.push({
            t: now,
            window: windowRect,
            items,
            animations,
            pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            visibility: document.visibilityState,
          });
          if (now - startedAt < ms) requestAnimationFrame(tick);
          else resolve(frames);
        };
        requestAnimationFrame(tick);
      }),
    { ms, selector: ANCHOR_SELECTOR },
  );
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length * p) / 100))];
}

function isVisible(item, win) {
  return item[4] > win.left && item[3] < win.right;
}

/**
 * Por cada par de frames: el desplazamiento de la escena es la mediana del
 * delta de cada logo (mismo nodo), medido desde el borde izquierdo de la
 * ventana para que recentrar el layout al cambiar el viewport no cuente. Un
 * salto es (a) una escena que se movió distinto de su velocidad local, o (b)
 * un logo visible que no aparece donde la escena lo predice, comparado contra
 * cualquier logo con el mismo archivo (así la costura de un loop bien hecho no
 * cuenta como salto). En el frame en que todos los nodos dan la vuelta a la
 * vez no hay delta propio: la escena se predice con la velocidad local.
 */
function analyze(frames, { expectStill = false } = {}) {
  const shifts = [];
  for (let k = 1; k < frames.length; k += 1) {
    const prev = frames[k - 1];
    const next = frames[k];
    const winWidth = next.window.right - next.window.left;
    const deltas = next.items
      .map((item, index) => item[1] - next.window.left - (prev.items[index][1] - prev.window.left))
      .filter((delta) => Math.abs(delta) < winWidth / 2);
    shifts.push({ dt: next.t - prev.t, shift: deltas.length ? median(deltas) : null });
  }

  const jumps = [];
  const popIns = [];
  const widthChanges = [];
  let maxOverlap = Number.NEGATIVE_INFINITY;
  let overlapFrames = 0;
  let maxEdgeGap = 0;
  const innerGaps = [];
  let maxPageOverflow = 0;
  let travel = 0;

  for (let k = 0; k < frames.length; k += 1) {
    const frame = frames[k];
    const win = frame.window;
    maxPageOverflow = Math.max(maxPageOverflow, frame.pageOverflow);

    const visible = frame.items.filter((item) => item[5] && isVisible(item, win)).sort((a, b) => a[6] - b[6] || a[3] - b[3]);
    const rows = [];
    for (const item of visible) {
      const row = rows.find((candidate) => item[6] < candidate.bottom && item[7] > candidate.top);
      if (row) {
        row.items.push(item);
        row.top = Math.min(row.top, item[6]);
        row.bottom = Math.max(row.bottom, item[7]);
      } else {
        rows.push({ top: item[6], bottom: item[7], items: [item] });
      }
    }
    for (const row of rows) {
      row.items.sort((a, b) => a[3] - b[3]);
      for (let i = 1; i < row.items.length; i += 1) {
        const overlap = row.items[i - 1][4] - row.items[i][3];
        maxOverlap = Math.max(maxOverlap, overlap);
        if (overlap > LIMITS.overlapPx) overlapFrames += 1;
        innerGaps.push(-overlap);
      }
    }
    if (rows.length === 1) {
      const [row] = rows;
      maxEdgeGap = Math.max(maxEdgeGap, row.items[0][3] - win.left, win.right - row.items.at(-1)[4]);
    } else if (!rows.length) {
      maxEdgeGap = Math.max(maxEdgeGap, win.right - win.left);
    }

    if (k === 0) continue;
    const prev = frames[k - 1];
    const { dt, shift: ownShift } = shifts[k - 1];
    const neighbours = shifts
      .slice(Math.max(0, k - 6), k + 5)
      .filter((entry) => entry !== shifts[k - 1] && entry.dt > 0 && entry.shift !== null)
      .map((entry) => entry.shift / entry.dt);
    const expected = (expectStill ? 0 : median(neighbours)) * dt;
    const shift = ownShift ?? expected;
    const sceneAnomaly = ownShift === null ? 0 : Math.abs(ownShift - expected);
    travel += Math.abs(shift);

    let residual = 0;
    let residualKey = null;
    for (let index = 0; index < frame.items.length; index += 1) {
      const item = frame.items[index];
      const before = prev.items[index];
      if (Math.abs(item[2] - before[2]) > 0.5) widthChanges.push({ t: frame.t, key: item[0], from: before[2], to: item[2] });
      if (!item[5] || !isVisible(item, win)) continue;
      if (!before[5]) {
        popIns.push({ t: frame.t, key: item[0] });
        continue;
      }
      let best = Number.POSITIVE_INFINITY;
      for (const candidate of prev.items) {
        if (candidate[0] !== item[0] || !candidate[5]) continue;
        best = Math.min(best, Math.abs(item[3] - win.left - (candidate[3] - prev.window.left + shift)));
      }
      if (best > residual) {
        residual = best;
        residualKey = item[0];
      }
    }
    const jump = Math.max(sceneAnomaly, residual);
    if (jump > LIMITS.jumpPx) {
      jumps.push({ t: +(frame.t - frames[0].t).toFixed(0), jump: +jump.toFixed(2), scene: +sceneAnomaly.toFixed(2), residual: +residual.toFixed(2), key: residualKey, dt: +dt.toFixed(1) });
    }
  }

  const speeds = shifts.filter((entry) => entry.dt > 0 && entry.shift !== null).map((entry) => (entry.shift / entry.dt) * 1000);
  const dts = shifts.map((entry) => entry.dt);
  const allJumps = jumps.map((entry) => entry.jump);
  const animations = frames.map((frame) => frame.animations);
  const durations = [...new Set(animations.flat().map((entry) => Math.round(entry[0])))];
  const copyWidthMismatch = Math.max(
    0,
    ...animations.map((list) => {
      const widths = list.map((entry) => entry[3]);
      return widths.length > 1 ? Math.max(...widths) - Math.min(...widths) : 0;
    }),
  );

  return {
    frames: frames.length,
    seconds: +((frames.at(-1).t - frames[0].t) / 1000).toFixed(2),
    medianFrameMs: +median(dts).toFixed(1),
    maxFrameMs: +Math.max(0, ...dts).toFixed(1),
    speedPxPerS: +median(speeds).toFixed(2),
    travelPx: +travel.toFixed(1),
    maxJumpPx: +Math.max(0, ...allJumps).toFixed(2),
    jumpsOver2px: jumps.length,
    firstJumps: jumps.slice(0, 5),
    popIns: popIns.length,
    widthChanges: widthChanges.length,
    firstWidthChanges: widthChanges.slice(0, 5).map((entry) => ({ ...entry, t: +(entry.t - frames[0].t).toFixed(0) })),
    maxOverlapPx: +(Number.isFinite(maxOverlap) ? maxOverlap : 0).toFixed(2),
    overlapFrames,
    minGapPx: +percentile(innerGaps, 0).toFixed(2),
    medianGapPx: +median(innerGaps).toFixed(2),
    maxInnerGapPx: +percentile(innerGaps, 100).toFixed(2),
    maxEdgeGapPx: +maxEdgeGap.toFixed(2),
    maxPageOverflowPx: maxPageOverflow,
    animationDurationsMs: durations.slice(0, 6),
    animationCount: Math.max(0, ...animations.map((list) => list.length)),
    copyWidthMismatchPx: +copyWidthMismatch.toFixed(3),
    hiddenFrames: frames.filter((frame) => frame.visibility !== "visible").length,
  };
}

async function sectionScreenshot(page, name) {
  const handle = await page.evaluateHandle((selector) => document.querySelector(selector).closest("section"), ANCHOR_SELECTOR);
  await handle.asElement().screenshot({ path: path.join(OUT_DIR, name), animations: "allow" });
}

/**
 * Pausa las animaciones de la sección y las lleva paso a paso alrededor del
 * fin de una iteración: es la costura del loop, medida sin esperar un ciclo.
 */
async function seamSweep(page, { steps = 120, stepMs = 1000 / 60, shots = 0, shotPrefix = "" } = {}) {
  const frames = [];
  const info = await page.evaluate((selector) => {
    const section = document.querySelector(selector).closest("section");
    const animations = section.getAnimations({ subtree: true });
    if (!animations.length) return null;
    for (const animation of animations) animation.pause();
    return { duration: animations[0].effect.getComputedTiming().duration };
  }, ANCHOR_SELECTOR);
  if (!info) return { frames, duration: null };
  const shotEvery = shots ? Math.floor(steps / shots) : 0;
  for (let step = 0; step < steps; step += 1) {
    const time = info.duration * 2 - (steps / 2) * stepMs + step * stepMs;
    await page.evaluate(
      ({ selector, time }) => {
        const section = document.querySelector(selector).closest("section");
        for (const animation of section.getAnimations({ subtree: true })) animation.currentTime = time;
      },
      { selector: ANCHOR_SELECTOR, time },
    );
    const [frame] = await sample(page, 0);
    frame.t = step * stepMs;
    frames.push(frame);
    if (shotEvery && step % shotEvery === 0 && frames.length <= steps) {
      await sectionScreenshot(page, `${shotPrefix}${String(step).padStart(3, "0")}.png`);
    }
  }
  await page.evaluate((selector) => {
    const section = document.querySelector(selector).closest("section");
    for (const animation of section.getAnimations({ subtree: true })) animation.play();
  }, ANCHOR_SELECTOR);
  return { frames, duration: info.duration };
}

async function jumpNearSeam(page, beforeEndMs) {
  return page.evaluate(
    ({ selector, beforeEndMs }) => {
      const section = document.querySelector(selector).closest("section");
      const animations = section.getAnimations({ subtree: true });
      for (const animation of animations) {
        const duration = animation.effect.getComputedTiming().duration;
        animation.currentTime = duration - beforeEndMs;
      }
      return animations.length;
    },
    { selector: ANCHOR_SELECTOR, beforeEndMs },
  );
}

async function ssrLogoCount() {
  const html = await fetch(`${BASE_URL}/`).then((response) => response.text());
  return (html.match(/<img[^>]+alt="Copa Airlines"/g) ?? []).length;
}

const SCENARIOS = {
  baseline: async (browser, width) => {
    const { context, page } = await openPage(browser, width);
    await gotoHome(page);
    await page.waitForLoadState("load");
    await scrollToMarquee(page);
    const frames = await sample(page, SAMPLE_MS);
    await sectionScreenshot(page, `${LABEL}-${width}.png`);
    const shifts = await page.evaluate(() => window.__marqueeShifts);
    await context.close();
    return { ...analyze(frames), clsInSection: +shifts.filter((s) => s.inSection).reduce((sum, s) => sum + s.value, 0).toFixed(4) };
  },
  lateArrival: async (browser, width) => {
    const { context, page } = await openPage(browser, width);
    await gotoHome(page);
    await page.waitForTimeout(6000);
    await scrollToMarquee(page);
    const frames = await sample(page, SAMPLE_MS);
    await context.close();
    return analyze(frames);
  },
  cpu4: async (browser, width) => {
    const { context, page } = await openPage(browser, width, { cpu: 4 });
    await gotoHome(page);
    await scrollToMarquee(page);
    const frames = await sample(page, SAMPLE_MS);
    await context.close();
    return analyze(frames);
  },
  cpu6: async (browser, width) => {
    const { context, page } = await openPage(browser, width, { cpu: 6 });
    await gotoHome(page);
    await scrollToMarquee(page);
    const frames = await sample(page, SAMPLE_MS);
    await context.close();
    return analyze(frames);
  },
  slowImages: async (browser, width) => {
    const { context, page } = await openPage(browser, width, { slowImages: true });
    await gotoHome(page);
    await scrollToMarquee(page);
    const frames = await sample(page, Math.max(SAMPLE_MS, 7000));
    await context.close();
    return analyze(frames);
  },
  noCacheReload: async (browser, width) => {
    const { context, page } = await openPage(browser, width, { noCache: true });
    await gotoHome(page);
    await page.waitForLoadState("load");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(ANCHOR_SELECTOR, { state: "attached" });
    await scrollToMarquee(page);
    const frames = await sample(page, SAMPLE_MS);
    await context.close();
    return analyze(frames);
  },
  background: async (browser, width) => {
    const { context, page } = await openPage(browser, width);
    await gotoHome(page);
    await page.waitForLoadState("load");
    await scrollToMarquee(page);
    await page.waitForTimeout(1000);
    const other = await context.newPage();
    await other.bringToFront();
    const hiddenState = await page.evaluate(() => document.visibilityState);
    await other.waitForTimeout(8000);
    const framesWhileHidden = await page.evaluate(() => new Promise((resolve) => {
      let count = 0;
      const startedAt = performance.now();
      const tick = () => { count += 1; if (performance.now() - startedAt < 500) requestAnimationFrame(tick); else resolve(count); };
      requestAnimationFrame(tick);
      setTimeout(() => resolve(count), 1500);
    }));
    await page.bringToFront();
    await other.close();
    const frames = await sample(page, 4000);
    await context.close();
    return { ...analyze(frames), hiddenState, rafWhileHidden: framesWhileHidden };
  },
  resize: async (browser, width) => {
    const { context, page } = await openPage(browser, width);
    await gotoHome(page);
    await page.waitForLoadState("load");
    await scrollToMarquee(page);
    await page.waitForTimeout(500);
    const sampling = sample(page, 9000);
    for (const size of [390, 1280, 2560, width]) {
      await page.waitForTimeout(1500);
      await page.setViewportSize(viewportFor(size));
      await scrollToMarquee(page);
    }
    const frames = (await sampling).filter((frame) => frame.items.some((item) => item[5]));
    await context.close();
    return { ...analyze(frames), sizes: [390, 1280, 2560, width] };
  },
  idleMainThread: async (browser, width) => {
    const { context, page, cdp } = await openPage(browser, width);
    await gotoHome(page);
    await page.waitForLoadState("load");
    await scrollToMarquee(page);
    await page.waitForTimeout(2000);
    await cdp.send("Performance.enable");
    const read = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
    const start = await read();
    await page.waitForTimeout(4000);
    const end = await read();
    await context.close();
    const perSecond = (name) => +((end[name] - start[name]) / ((end.Timestamp - start.Timestamp) || 1)).toFixed(3);
    return {
      layoutsPerS: perSecond("LayoutCount"),
      styleRecalcsPerS: perSecond("RecalcStyleCount"),
      scriptMsPerS: +(perSecond("ScriptDuration") * 1000).toFixed(2),
      taskMsPerS: +(perSecond("TaskDuration") * 1000).toFixed(2),
      maxJumpPx: 0,
      maxOverlapPx: 0,
      maxPageOverflowPx: 0,
    };
  },
  touchTap: async (browser, width) => {
    const { context, page } = await openPage(browser, width, { touch: true });
    await gotoHome(page);
    await page.waitForLoadState("load");
    await scrollToMarquee(page);
    await page.waitForTimeout(500);
    const point = await page.evaluate((selector) => {
      const rect = document.querySelector(selector).closest("section").getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.7 };
    }, ANCHOR_SELECTOR);
    await page.touchscreen.tap(point.x, point.y);
    await page.waitForTimeout(300);
    const afterTap = analyze(await sample(page, 3000));
    await context.close();
    return { ...afterTap, keepsMovingAfterTap: afterTap.travelPx > 25 };
  },
  hover: async (browser, width) => {
    const { context, page } = await openPage(browser, width);
    await gotoHome(page);
    await page.waitForLoadState("load");
    await scrollToMarquee(page);
    await page.waitForTimeout(500);
    const point = await page.evaluate((selector) => {
      const rect = document.querySelector(selector).closest("section").getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height * 0.7 };
    }, ANCHOR_SELECTOR);
    const running = analyze(await sample(page, 1500));
    await page.mouse.move(point.x, point.y);
    await page.waitForTimeout(200);
    const hovered = analyze(await sample(page, 2000), { expectStill: true });
    await page.mouse.move(point.x, 5);
    const resumed = analyze(await sample(page, 2500));
    await context.close();
    return {
      pausesOnHover: hovered.travelPx <= LIMITS.hoverTravelPx,
      speedBeforePxPerS: running.speedPxPerS,
      travelWhileHoveredPx: hovered.travelPx,
      speedAfterPxPerS: resumed.speedPxPerS,
      maxJumpPx: Math.max(running.maxJumpPx, hovered.maxJumpPx, resumed.maxJumpPx),
      jumpsOver2px: running.jumpsOver2px + hovered.jumpsOver2px + resumed.jumpsOver2px,
      maxOverlapPx: Math.max(running.maxOverlapPx, hovered.maxOverlapPx, resumed.maxOverlapPx),
      maxPageOverflowPx: Math.max(running.maxPageOverflowPx, resumed.maxPageOverflowPx),
    };
  },
  reducedMotion: async (browser, width) => {
    const { context, page } = await openPage(browser, width, { reducedMotion: "reduce" });
    await gotoHome(page);
    await page.waitForLoadState("load");
    await scrollToMarquee(page);
    await page.waitForTimeout(1500);
    const frames = await sample(page, 3000);
    await sectionScreenshot(page, `${LABEL}-${width}-reduced-motion.png`);
    const scrollable = await page.evaluate((selector) => {
      const anchor = document.querySelector(selector);
      let node = anchor.parentElement;
      while (node && node.tagName !== "SECTION") {
        if (node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).overflowX !== "hidden") {
          return { scrollWidth: node.scrollWidth, clientWidth: node.clientWidth, overflowX: getComputedStyle(node).overflowX };
        }
        node = node.parentElement;
      }
      return null;
    }, ANCHOR_SELECTOR);
    await context.close();
    const result = analyze(frames, { expectStill: true });
    return { ...result, still: result.travelPx <= LIMITS.reducedMotionTravelPx, innerScroller: scrollable };
  },
  seam: async (browser, width) => {
    const { context, page } = await openPage(browser, width);
    await gotoHome(page);
    await page.waitForLoadState("load");
    await scrollToMarquee(page);
    await page.waitForTimeout(500);
    const sweep = await seamSweep(page, { steps: 120, shots: LABEL === "after" && width === 1280 ? 8 : 0, shotPrefix: `seam-${width}-` });
    const sweepResult = sweep.frames.length ? analyze(sweep.frames) : null;
    const animations = await jumpNearSeam(page, 3000);
    const live = animations ? analyze(await sample(page, 6000)) : null;
    await context.close();
    return {
      iterationMs: sweep.duration,
      sweepMaxJumpPx: sweepResult?.maxJumpPx ?? null,
      sweepMaxOverlapPx: sweepResult?.maxOverlapPx ?? null,
      sweepMaxEdgeGapPx: sweepResult?.maxEdgeGapPx ?? null,
      liveMaxJumpPx: live?.maxJumpPx ?? null,
      liveJumpsOver2px: live?.jumpsOver2px ?? null,
      maxJumpPx: Math.max(sweepResult?.maxJumpPx ?? 0, live?.maxJumpPx ?? 0),
      maxOverlapPx: Math.max(sweepResult?.maxOverlapPx ?? 0, live?.maxOverlapPx ?? 0),
      maxEdgeGapPx: Math.max(sweepResult?.maxEdgeGapPx ?? 0, live?.maxEdgeGapPx ?? 0),
      maxPageOverflowPx: Math.max(sweepResult?.maxPageOverflowPx ?? 0, live?.maxPageOverflowPx ?? 0),
    };
  },
  fullCycle: async (browser, width) => {
    const { context, page } = await openPage(browser, width);
    await gotoHome(page);
    await page.waitForLoadState("load");
    await scrollToMarquee(page);
    const iterationMs = await page.evaluate((selector) => {
      const [animation] = document.querySelector(selector).closest("section").getAnimations({ subtree: true });
      return animation ? animation.effect.getComputedTiming().duration : 0;
    }, ANCHOR_SELECTOR);
    const frames = await sample(page, Math.min(iterationMs + 3000, 180_000));
    await context.close();
    return { iterationMs, ...analyze(frames) };
  },
};

const ANIMATED = new Set(["baseline", "lateArrival", "cpu4", "cpu6", "slowImages", "noCacheReload", "background", "resize", "touchTap", "fullCycle"]);

function failures(name, result) {
  const problems = [];
  if (ANIMATED.has(name) && Math.abs(result.speedPxPerS) < 5) problems.push(`no se movió (${result.speedPxPerS} px/s)`);
  if (ANIMATED.has(name) && name !== "slowImages" && result.maxEdgeGapPx > result.medianGapPx * 1.5 + 2) {
    problems.push(`hueco de ${result.maxEdgeGapPx}px en el borde (aire normal ${result.medianGapPx}px)`);
  }
  if (name === "seam" && (result.sweepMaxJumpPx === null || result.liveMaxJumpPx === null)) problems.push("no hay animación para medir la costura");
  if (name === "hover" && (Math.abs(result.speedBeforePxPerS) < 5 || Math.abs(result.speedAfterPxPerS) < 5)) problems.push("no se movía antes del hover o no retomó después");
  if (result.maxJumpPx > LIMITS.jumpPx) problems.push(`salto ${result.maxJumpPx}px`);
  if (result.maxOverlapPx > LIMITS.overlapPx) problems.push(`solape ${result.maxOverlapPx}px`);
  if (result.maxPageOverflowPx > LIMITS.pageOverflowPx) problems.push(`scroll horizontal ${result.maxPageOverflowPx}px`);
  if (result.popIns && name !== "slowImages") problems.push(`${result.popIns} logos aparecieron tarde a la vista`);
  if (result.widthChanges) problems.push(`${result.widthChanges} logos cambiaron de ancho`);
  if (name === "reducedMotion" && !result.still) problems.push(`se movió ${result.travelPx}px con reduced motion`);
  if (name === "touchTap" && !result.keepsMovingAfterTap) problems.push(`quedó quieto tras un tap (${result.travelPx}px en 3 s)`);
  if (name === "hover" && !result.pausesOnHover) problems.push(`se movió ${result.travelWhileHoveredPx}px con hover`);
  return problems;
}

const browser = await chromium.launch();
const report = { label: LABEL, baseUrl: BASE_URL, measuredAt: new Date().toISOString(), ssrLogoCount: await ssrLogoCount(), results: {} };
const names = Object.keys(SCENARIOS).filter((name) => (ONLY ? ONLY.has(name) : name !== "fullCycle" || args["full-cycle"]));
let failed = 0;

for (const width of VIEWPORTS) {
  for (const name of names) {
    let result;
    try {
      result = await SCENARIOS[name](browser, width);
    } catch (error) {
      result = { error: String(error).split("\n")[0] };
    }
    const problems = result.error ? [result.error] : failures(name, result);
    failed += problems.length ? 1 : 0;
    report.results[`${width}/${name}`] = { ...result, problems };
    console.log(`${problems.length ? "FAIL" : "ok  "} ${String(width).padStart(4)} ${name.padEnd(14)} salto ${result.maxJumpPx ?? "-"}px · solape ${result.maxOverlapPx ?? "-"}px · borde ${result.maxEdgeGapPx ?? "-"}px · overflow ${result.maxPageOverflowPx ?? "-"}px${problems.length ? ` · ${problems.join("; ")}` : ""}`);
  }
}

await browser.close();
const jsonPath = path.join(OUT_DIR, `${LABEL}-report.json`);
writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(`\nSSR: ${report.ssrLogoCount} <img alt="Copa Airlines"> en el HTML del servidor`);
console.log(`Reporte: ${jsonPath}`);
if (failed && !args["no-assert"]) process.exitCode = 1;
