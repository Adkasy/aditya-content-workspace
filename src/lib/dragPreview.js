// A transparent canvas keeps rounded corners in the native drag image.
export function contentDragPreview(element, content) {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 164;
  const ctx = canvas.getContext("2d");
  ctx.beginPath();
  ctx.roundRect(1, 1, 218, 162, 14);
  ctx.fillStyle = "#fffaf3";
  ctx.fill();
  ctx.strokeStyle = "#d7bfec";
  ctx.stroke();
  ctx.save();
  ctx.clip();
  const img = element.querySelector("img");
  if (img?.complete && img.naturalWidth) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(12, 12, 52, 52, 8);
    ctx.clip();
    const scale = Math.max(52 / img.naturalWidth, 52 / img.naturalHeight);
    ctx.drawImage(
      img,
      12 + (52 - img.naturalWidth * scale) / 2,
      12 + (52 - img.naturalHeight * scale) / 2,
      img.naturalWidth * scale,
      img.naturalHeight * scale,
    );
    ctx.restore();
  } else {
    ctx.fillStyle = "#f9cf51";
    ctx.fillRect(12, 12, 52, 52);
  }
  ctx.fillStyle = "#efe2fa";
  ctx.beginPath();
  ctx.roundRect(75, 15, 124, 22, 6);
  ctx.fill();
  ctx.fillStyle = "#705092";
  ctx.font = "600 11px Segoe UI";
  ctx.fillText(content.code, 84, 30);
  ctx.fillStyle = "#817666";
  ctx.font = "11px Segoe UI";
  ctx.fillText(`${content.releaseTime} WIB`, 76, 54);
  ctx.fillStyle = "#29251f";
  ctx.font = "600 13px Segoe UI";
  const words = content.title.split(/\s+/);
  let line = "",
    y = 87;
  for (const word of words) {
    if (ctx.measureText(line + word).width > 190 && line) {
      ctx.fillText(line, 12, y);
      y += 18;
      line = "";
      if (y > 106) {
        line = "…";
        break;
      }
    }
    line += word + " ";
  }
  ctx.fillText(line, 12, y);
  ctx.fillStyle = "#8b652b";
  ctx.font = "11px Segoe UI";
  ctx.fillText(content.status, 12, 145);
  ctx.restore();
  return canvas;
}
