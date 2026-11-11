// Keep the preview visually identical to the card being moved. The browser's
// native drag image is hidden while this DOM copy follows the pointer.
export function startCardDrag(event) {
  const source = event.currentTarget;
  const bounds = source.getBoundingClientRect();
  const style = getComputedStyle(source);
  const preview = source.cloneNode(true);
  preview.classList.add("calendar-drag-preview");
  preview.setAttribute("aria-hidden", "true");
  preview.tabIndex = -1;
  Object.assign(preview.style, {
    width: `${bounds.width}px`,
    height: `${bounds.height}px`,
    display: style.display,
    flexDirection: style.flexDirection,
    gridTemplateColumns: style.gridTemplateColumns,
    alignItems: style.alignItems,
    gap: style.gap,
    padding: style.padding,
    border: style.border,
    borderRadius: style.borderRadius,
    background: style.backgroundColor,
  });
  document.body.appendChild(preview);

  const offsetX = Math.max(0, event.clientX - bounds.left);
  const offsetY = Math.max(0, event.clientY - bounds.top);
  const place = (x, y) => {
    preview.style.transform = `translate3d(${x - offsetX}px, ${y - offsetY}px, 0)`;
  };
  place(event.clientX, event.clientY);

  let frame = 0;
  const follow = (move) => {
    if (!move.clientX && !move.clientY) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => place(move.clientX, move.clientY));
  };
  document.addEventListener("dragover", follow, true);

  const blank = document.createElement("canvas");
  blank.width = 1;
  blank.height = 1;
  event.dataTransfer.setDragImage(blank, 0, 0);

  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("dragover", follow, true);
    preview.remove();
  };
}
