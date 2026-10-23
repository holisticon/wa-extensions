type Description = string | Element[] | null;
type Binding = { description: HTMLSpanElement; update(): void; dispose(): void };

let nextId = 0;

export class ErrorAssociations {
  private host: HTMLElement;
  private bindings = new Map<Element, Binding>();
  private descriptions = new Map<Node, HTMLSpanElement>();

  constructor(host: HTMLElement) {
    this.host = host;
  }

  update(control: Element | undefined, message: string): void {
    const targets = control && message ? getTargets(control) : new Set<Element>();
    const scopes = new Set<Node>();
    for (const [target, binding] of this.bindings) {
      if (!targets.has(target)) {
        binding.dispose();
        this.bindings.delete(target);
      }
    }
    for (const target of targets) {
      const scope = target.getRootNode();
      scopes.add(scope);
      let description = this.descriptions.get(scope);
      if (!description) {
        description = document.createElement("span");
        description.id = `wx-field-error-${++nextId}`;
        description.hidden = true;
        description.slot = "description";
        const parent = scope === this.host.getRootNode() ? this.host : scope;
        parent.appendChild(description);
        this.descriptions.set(scope, description);
      }
      if (description.textContent !== message) description.textContent = message;
      let binding = this.bindings.get(target);
      if (binding?.description !== description) {
        binding?.dispose();
        binding = bindError(target, description);
        this.bindings.set(target, binding);
      }
      binding.update();
    }
    for (const [scope, description] of this.descriptions) {
      if (!scopes.has(scope)) {
        description.remove();
        this.descriptions.delete(scope);
      }
    }
  }

  dispose(): void {
    this.update(undefined, "");
  }
}

function getTargets(root: Element): Set<Element> {
  const targets = new Set([root]);
  const visit = (node: Element): void => {
    if (
      node.matches(
        "input, textarea, select, [role='combobox'], [role='radio'], [role='group'], [role='radiogroup'], [role='checkbox'], [role='switch'], [role='slider']",
      )
    )
      targets.add(node);
    for (const child of node.children) visit(child);
    if (node.shadowRoot) for (const child of node.shadowRoot.children) visit(child);
  };
  visit(root);
  return targets;
}

function bindError(target: Element, description: HTMLSpanElement): Binding {
  let invalid = target.getAttribute("aria-invalid");
  let original = readDescription(target);
  let applied: Description = null;

  return {
    description,
    update() {
      const current = readDescription(target);
      if (!sameDescription(current, applied)) original = withoutDescription(current, description);
      applied = Array.isArray(original)
        ? [...original, description]
        : [original, description.id].filter(Boolean).join(" ");
      if (!sameDescription(current, applied)) writeDescription(target, applied);
      if (target.getAttribute("aria-invalid") !== "true") {
        invalid = target.getAttribute("aria-invalid");
        target.setAttribute("aria-invalid", "true");
      }
    },
    dispose() {
      const current = readDescription(target);
      const restored = sameDescription(current, applied)
        ? original
        : withoutDescription(current, description);
      if (!sameDescription(current, restored)) writeDescription(target, restored);
      if (target.getAttribute("aria-invalid") === "true") {
        if (invalid === null) target.removeAttribute("aria-invalid");
        else if (invalid !== "true") target.setAttribute("aria-invalid", invalid);
      }
    },
  };
}

function readDescription(target: Element): Description {
  const ids = target.getAttribute("aria-describedby");
  if (ids) return ids;
  const elements = target.ariaDescribedByElements;
  return elements?.length ? [...elements] : ids;
}

function writeDescription(target: Element, description: Description): void {
  if (Array.isArray(description)) target.ariaDescribedByElements = description;
  else if (description === null) target.removeAttribute("aria-describedby");
  else target.setAttribute("aria-describedby", description);
}

function withoutDescription(current: Description, description: Element): Description {
  if (Array.isArray(current)) return current.filter((element) => element !== description);
  if (!current?.split(/\s+/).includes(description.id)) return current;
  return (
    current
      .split(/\s+/)
      .filter((id) => id !== description.id)
      .join(" ") || null
  );
}

function sameDescription(left: Description, right: Description): boolean {
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((element, index) => element === right[index]);
  }
  return left === right;
}
