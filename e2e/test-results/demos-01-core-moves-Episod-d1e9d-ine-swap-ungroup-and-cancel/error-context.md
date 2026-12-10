# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: demos/01-core-moves.spec.ts >> Episode 1: Core moves — combine, swap, ungroup, and cancel
- Location: ../../../packages/e2e-demo-kit/src/harness.ts:242:5

# Error details

```
Test timeout of 75000ms exceeded.
```

```
Error: locator.scrollIntoViewIfNeeded: Test timeout of 75000ms exceeded.
Call log:
  - attempting scroll into view action
    2 × waiting for element to be stable
      - element is not stable
    - retrying scroll into view action
    - waiting 20ms
    2 × waiting for element to be stable
      - element is not stable
    - retrying scroll into view action
      - waiting 100ms
    70 × waiting for element to be stable
       - element is not stable
     - retrying scroll into view action
       - waiting 500ms
    - waiting for element to be stable

```

# Test source

```ts
  42  |             width: 28px;
  43  |             height: 28px;
  44  |             transform: translate3d(-100px, -100px, 0);
  45  |             transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
  46  |             filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.45));
  47  |             will-change: transform;
  48  |           }
  49  |           .demo-click-ripple {
  50  |             position: fixed;
  51  |             width: 18px;
  52  |             height: 18px;
  53  |             margin-left: -9px;
  54  |             margin-top: -9px;
  55  |             border-radius: 999px;
  56  |             border: 3px solid #6ea8fe;
  57  |             background: rgba(110, 168, 254, 0.25);
  58  |             animation: demoRipple 520ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
  59  |             pointer-events: none;
  60  |           }
  61  |           @keyframes demoRipple {
  62  |             0% { transform: scale(0.6); opacity: 0.95; }
  63  |             100% { transform: scale(3.2); opacity: 0; }
  64  |           }
  65  |         `;
  66  |         document.head.appendChild(style);
  67  |       }
  68  | 
  69  |       if (!document.getElementById(LAYER_ID)) {
  70  |         const layer = document.createElement("div");
  71  |         layer.id = LAYER_ID;
  72  |         layer.innerHTML = `
  73  |           <svg id="demo-cursor-pointer" viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">
  74  |             <path d="M4 2 L4 22 L9.5 16.8 L13.6 25 L16.8 23.4 L12.7 15.2 L20 15.2 Z"
  75  |                   fill="#ffffff" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>
  76  |           </svg>
  77  |         `;
  78  |         document.body.appendChild(layer);
  79  |       }
  80  |     }
  81  | 
  82  |     const win = window as unknown as DemoCursorWindow;
  83  | 
  84  |     win.__demoCursorMove = (x: number, y: number) => {
  85  |       mount();
  86  |       const ptr = document.getElementById("demo-cursor-pointer");
  87  |       if (ptr) {
  88  |         ptr.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  89  |       }
  90  |     };
  91  | 
  92  |     win.__demoCursorClick = (x: number, y: number) => {
  93  |       mount();
  94  |       const layer = document.getElementById(LAYER_ID);
  95  |       if (!layer) return;
  96  |       const ring = document.createElement("div");
  97  |       ring.className = "demo-click-ripple";
  98  |       ring.style.left = `${Math.round(x)}px`;
  99  |       ring.style.top = `${Math.round(y)}px`;
  100 |       layer.appendChild(ring);
  101 |       window.setTimeout(() => ring.remove(), 560);
  102 |     };
  103 | 
  104 |     if (document.readyState === "loading") {
  105 |       document.addEventListener("DOMContentLoaded", mount, { once: true });
  106 |     } else {
  107 |       mount();
  108 |     }
  109 |   });
  110 | }
  111 | 
  112 | async function moveCursorOverlay(
  113 |   page: Page,
  114 |   x: number,
  115 |   y: number,
  116 | ): Promise<void> {
  117 |   await page.evaluate(
  118 |     ([cx, cy]: [number, number]) => {
  119 |       (window as unknown as DemoCursorWindow).__demoCursorMove?.(cx, cy);
  120 |     },
  121 |     [x, y] as [number, number],
  122 |   );
  123 | }
  124 | 
  125 | async function rippleCursorOverlay(
  126 |   page: Page,
  127 |   x: number,
  128 |   y: number,
  129 | ): Promise<void> {
  130 |   await page.evaluate(
  131 |     ([cx, cy]: [number, number]) => {
  132 |       (window as unknown as DemoCursorWindow).__demoCursorClick?.(cx, cy);
  133 |     },
  134 |     [x, y] as [number, number],
  135 |   );
  136 | }
  137 | 
  138 | async function glideToLocator(
  139 |   page: Page,
  140 |   locator: Locator,
  141 | ): Promise<{ x: number; y: number } | null> {
> 142 |   await locator.scrollIntoViewIfNeeded();
      |                 ^ Error: locator.scrollIntoViewIfNeeded: Test timeout of 75000ms exceeded.
  143 |   const box = await locator.boundingBox();
  144 |   if (!box) return null;
  145 |   const x = box.x + box.width / 2;
  146 |   const y = box.y + box.height / 2;
  147 |   await moveCursorOverlay(page, x, y);
  148 |   await page.mouse.move(x, y, { steps: 10 });
  149 |   await page.waitForTimeout(260);
  150 |   return { x, y };
  151 | }
  152 | 
  153 | /**
  154 |  * Smoothly moves the visible demo cursor to `locator`, triggers a click ripple,
  155 |  * clicks the element, and holds briefly so viewers can follow the action.
  156 |  */
  157 | export async function demoClick(
  158 |   page: Page,
  159 |   locator: Locator,
  160 |   enabled: boolean,
  161 |   postPauseMs = 340,
  162 | ): Promise<void> {
  163 |   const timeline = getTimelineForPage(page);
  164 |   const startMs = timeline?.nowMs() ?? 0;
  165 |   const rawBox = timeline
  166 |     ? await locator.boundingBox().catch(() => null)
  167 |     : null;
  168 |   const target = timeline ? await describeLocator(locator) : undefined;
  169 | 
  170 |   if (!enabled) {
  171 |     await locator.click();
  172 |     if (timeline) {
  173 |       const endMs = timeline.nowMs();
  174 |       timeline.recordEvent({
  175 |         kind: "click",
  176 |         label: target?.id ?? target?.ariaLabel ?? target?.text ?? "click",
  177 |         startMs,
  178 |         endMs,
  179 |         point: rawBox
  180 |           ? timeline.toPoint(rawBox.x + rawBox.width / 2, rawBox.y + rawBox.height / 2)
  181 |           : undefined,
  182 |         box: rawBox ? timeline.toRect(rawBox) : undefined,
  183 |         target,
  184 |         data: { button: "left" },
  185 |       });
  186 |     }
  187 |     return;
  188 |   }
  189 |   const pt = await glideToLocator(page, locator);
  190 |   await page.waitForTimeout(140);
  191 |   const clickMs = timeline?.nowMs() ?? startMs;
  192 |   if (pt) {
  193 |     await rippleCursorOverlay(page, pt.x, pt.y);
  194 |   }
  195 |   await locator.click();
  196 |   if (postPauseMs > 0) {
  197 |     await page.waitForTimeout(postPauseMs);
  198 |   }
  199 |   if (timeline) {
  200 |     const endMs = timeline.nowMs();
  201 |     const box = rawBox ?? (await locator.boundingBox().catch(() => null));
  202 |     timeline.recordEvent({
  203 |       kind: "click",
  204 |       label: target?.id ?? target?.ariaLabel ?? target?.text ?? "click",
  205 |       startMs: clickMs,
  206 |       endMs,
  207 |       point: pt
  208 |         ? timeline.toPoint(pt.x, pt.y)
  209 |         : box
  210 |           ? timeline.toPoint(box.x + box.width / 2, box.y + box.height / 2)
  211 |           : undefined,
  212 |       box: box ? timeline.toRect(box) : undefined,
  213 |       target,
  214 |       data: { button: "left", glideStartMs: startMs },
  215 |     });
  216 |   }
  217 | }
  218 | 
  219 | /**
  220 |  * Glides to an input, focuses it, and types character-by-character so viewers
  221 |  * can read commands and form values as they are entered.
  222 |  */
  223 | export async function demoType(
  224 |   page: Page,
  225 |   locator: Locator,
  226 |   text: string,
  227 |   enabled: boolean,
  228 |   postPauseMs = 300,
  229 | ): Promise<void> {
  230 |   const timeline = getTimelineForPage(page);
  231 |   const startMs = timeline?.nowMs() ?? 0;
  232 |   const rawBox = timeline
  233 |     ? await locator.boundingBox().catch(() => null)
  234 |     : null;
  235 |   const target = timeline ? await describeLocator(locator) : undefined;
  236 | 
  237 |   if (!enabled) {
  238 |     await locator.fill(text);
  239 |     if (timeline) {
  240 |       timeline.recordEvent({
  241 |         kind: "type",
  242 |         label: target?.id ?? target?.ariaLabel ?? "type",
```