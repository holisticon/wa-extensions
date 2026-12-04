import type { Locator } from "@playwright/test";

export type LightDismissOptions = Omit<NonNullable<Parameters<Locator["click"]>[0]>, "position">;

/** Click outside the panel and explicitly excluded elements in the owning frame. */
export async function lightDismiss(
  panel: Locator,
  options?: LightDismissOptions,
  exclusions: readonly Locator[] = [],
): Promise<void> {
  // Geometry must be measured after the opening animation has settled.
  await panel.scrollIntoViewIfNeeded(options);
  const excludedRectangles = await Promise.all(
    exclusions.map((locator) =>
      locator.evaluate(
        (element) => {
          const { left, right, top, bottom } = element.getBoundingClientRect();
          return { left, right, top, bottom };
        },
        undefined,
        options,
      ),
    ),
  );
  const position = await panel.evaluate(
    (element, excludedRectangles) => {
      const document = element.ownerDocument;
      const rectangles = [element.getBoundingClientRect(), ...excludedRectangles];
      const width = document.documentElement.clientWidth;
      const height = document.documentElement.clientHeight;
      const xs = [0, width, ...rectangles.flatMap((rect) => [rect.left, rect.right])]
        .filter((x) => x >= 0 && x <= width)
        .sort((a, b) => a - b);
      const ys = [0, height, ...rectangles.flatMap((rect) => [rect.top, rect.bottom])]
        .filter((y) => y >= 0 && y <= height)
        .sort((a, b) => a - b);
      const html = document.documentElement.getBoundingClientRect();
      for (let row = 1; row < ys.length; row++) {
        for (let column = 1; column < xs.length; column++) {
          if (xs[column]! - xs[column - 1]! < 2 || ys[row]! - ys[row - 1]! < 2) {
            continue;
          }
          const x = (xs[column]! + xs[column - 1]!) / 2;
          const y = (ys[row]! + ys[row - 1]!) / 2;
          if (
            rectangles.every(
              (rect) => x < rect.left || x > rect.right || y < rect.top || y > rect.bottom,
            )
          ) {
            return { x: x - html.left, y: y - html.top };
          }
        }
      }
      throw new Error("No viewport space is available for light dismissal.");
    },
    excludedRectangles,
    options,
  );
  const handle = await panel.elementHandle(options);
  try {
    const frame = await handle!.ownerFrame();
    await frame!.locator("html").click({ ...options, position });
  } finally {
    await handle?.dispose();
  }
}
