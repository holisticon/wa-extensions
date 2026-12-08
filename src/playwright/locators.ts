import type { FrameLocator, Locator, Page } from "@playwright/test";

export type Scope = Page | Locator | FrameLocator;
export type TextMatch = string | RegExp;
export type TextOptions = Parameters<Locator["getByText"]>[1];
export type NameOptions = Omit<NonNullable<Parameters<Locator["getByRole"]>[1]>, "name">;

export interface TimeoutOptions {
  /** Passed to each internal Playwright operation. Omit to use Playwright's configured defaults. */
  timeout?: number;
}

const cssStringEscapePattern = /[\x00-\x1f\x7f"\\]/g;

/** Escape a literal CSS attribute value, including quotes, backslashes and control characters. */
export function cssString(value: string): string {
  return `"${value.replace(cssStringEscapePattern, (char) => `\\${char.codePointAt(0)!.toString(16)} `)}"`;
}

export function part(root: Locator, name: string): Locator {
  return root.locator(`[part~="${name}"]`);
}

/**
 * Finds Web Awesome components within a scope without interacting with them.
 * Matches stay lazy and retain Playwright's strictness, including after element replacement.
 */
export class ComponentFinder<T> {
  protected readonly roots: Locator;
  private readonly create: (root: Locator) => T;

  /** Creates a finder for candidate Web Awesome elements and their component wrapper. */
  constructor(roots: Locator, create: (root: Locator) => T) {
    this.roots = roots;
    this.create = create;
  }

  /** Finds a Web Awesome component whose element matches the locator within this scope. */
  from(root: Locator): T {
    return this.create(this.roots.and(root));
  }

  /** Finds a Web Awesome component by its test ID using Playwright's configured test ID attribute. */
  byTestId(testId: TextMatch): T {
    return this.create(this.roots.and(this.roots.page().getByTestId(testId)));
  }

  /** Finds a Web Awesome component by its title. */
  byTitle(text: TextMatch, options?: TextOptions): T {
    return this.create(this.roots.and(this.roots.page().getByTitle(text, options)));
  }

  /** Finds a Web Awesome component by its own or descendant text. */
  byText(text: TextMatch, options?: TextOptions): T {
    const match = this.roots.page().getByText(text, options);
    return this.create(this.roots.and(match).or(this.roots.filter({ has: match })));
  }
}
