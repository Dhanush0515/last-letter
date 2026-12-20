export function gameLetter(event) {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
      event.target?.closest?.('input, textarea, select, [contenteditable], [role="textbox"]') ||
      !/^[a-z]$/i.test(event.key)) return null;
  return event.key.toUpperCase();
}
