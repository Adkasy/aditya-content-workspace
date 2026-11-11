// Pointer dragging avoids the browser's native ghost, which can include day
// labels and other nearby elements. Only a copy of the content card moves.
export function startCardPointerDrag(source, pointer, { onDrop, onEnd }) {
  if (pointer.button !== 0) return () => {};
  const startX = pointer.clientX;
  const startY = pointer.clientY;
  const pointerId = pointer.pointerId;
  let preview = null;
  let target = null;
  let disposed = false;

  const clearTarget = () => {
    target?.classList.remove("calendar-drop-target");
    target = null;
  };
  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    document.removeEventListener("pointermove", move);
    document.removeEventListener("pointerup", finish);
    document.removeEventListener("pointercancel", finish);
    window.removeEventListener("blur", cleanup);
    clearTarget();
    source.classList.remove("calendar-drag-source");
    preview?.remove();
    onEnd?.();
  };
  const createPreview = () => {
    const bounds = source.getBoundingClientRect();
    const style = getComputedStyle(source);
    preview = source.cloneNode(true);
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
    source.classList.add("calendar-drag-source");
  };
  const move = (event) => {
    if (event.pointerId !== pointerId) return;
    if (
      !preview &&
      Math.hypot(event.clientX - startX, event.clientY - startY) < 7
    )
      return;
    if (!preview) createPreview();
    event.preventDefault();
    const bounds = source.getBoundingClientRect();
    const offsetX = startX - bounds.left;
    const offsetY = startY - bounds.top;
    preview.style.transform = `translate3d(${event.clientX - offsetX}px, ${event.clientY - offsetY}px, 0)`;
    const next = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest(".day[data-date]");
    if (next !== target) {
      clearTarget();
      target = next;
      target?.classList.add("calendar-drop-target");
    }
  };
  const finish = (event) => {
    if (event.pointerId !== pointerId) return;
    const wasDragging = !!preview;
    const date =
      event.type === "pointerup"
        ? document
            .elementFromPoint(event.clientX, event.clientY)
            ?.closest(".day[data-date]")?.dataset.date
        : null;
    cleanup();
    if (wasDragging) onDrop?.(date);
  };
  document.addEventListener("pointermove", move, { passive: false });
  document.addEventListener("pointerup", finish);
  document.addEventListener("pointercancel", finish);
  window.addEventListener("blur", cleanup);
  return cleanup;
}
