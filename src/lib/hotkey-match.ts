/** Match KeyboardEvent against a label like "=", "-", "Ctrl+1", "shift+equal". */
export function keyEventMatchesHotkey(event: KeyboardEvent, raw: string): boolean {
  const descriptor = String(raw || "").trim();
  if (!descriptor) return false;

  const parts = descriptor
    .split("+")
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);

  let needCtrl = false;
  let needAlt = false;
  let needShift = false;
  const keys: string[] = [];

  for (const p of parts) {
    if (p === "ctrl" || p === "control") needCtrl = true;
    else if (p === "alt") needAlt = true;
    else if (p === "shift") needShift = true;
    else keys.push(p);
  }

  const want = keys[keys.length - 1];
  if (!want) return false;

  if (event.ctrlKey !== needCtrl || event.altKey !== needAlt || event.shiftKey !== needShift) {
    return false;
  }

  const keyLower = event.key.length === 1 ? event.key.toLowerCase() : event.key.toLowerCase();
  const code = event.code;

  if (want.length === 1) {
    return keyLower === want;
  }

  const aliases: Record<string, string[]> = {
    minus: ["-", "minus"],
    subtract: ["-", "minus"],
    equal: ["=", "equal"],
    equals: ["=", "equal"],
    plus: ["+", "equal"],
    add: ["+", "equal"],
    space: [" "],
    enter: ["enter"],
    tab: ["tab"],
    escape: ["escape"],
    esc: ["escape"],
    up: ["arrowup"],
    down: ["arrowdown"],
    left: ["arrowleft"],
    right: ["arrowright"],
  };

  const list = aliases[want] || [want];
  if (list.some((k) => keyLower === k.toLowerCase())) return true;

  if (want === "minus" && (code === "Minus" || keyLower === "-")) return true;
  if (want === "equal" && (code === "Equal" || keyLower === "=")) return true;

  return keyLower === want.toLowerCase();
}
