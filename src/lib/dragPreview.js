// Draw a calendar card with transparent rounded corners as the drag image.
export function contentDragPreview(element, content) {
  const canvas = document.createElement("canvas");
  canvas.width = 190;
  canvas.height = 226;
  const ctx = canvas.getContext("2d");
  ctx.beginPath();
  ctx.roundRect(1, 1, 188, 224, 12);
  ctx.fillStyle = "#fffdf9";
  ctx.fill();
  ctx.strokeStyle = "#bca1d2";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.clip();
  const img = element.querySelector("img");
  ctx.fillStyle = "#f9cf51";
  ctx.fillRect(10, 10, 170, 80);
  if (img?.complete && img.naturalWidth) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(10, 10, 170, 80, 8);
    ctx.clip();
    const scale = Math.max(170 / img.naturalWidth, 80 / img.naturalHeight);
    ctx.drawImage(
      img,
      10 + (170 - img.naturalWidth * scale) / 2,
      10 + (80 - img.naturalHeight * scale) / 2,
      img.naturalWidth * scale,
      img.naturalHeight * scale,
    );
    ctx.restore();
  }
  ctx.fillStyle = "#ffead9";
  ctx.beginPath();
  ctx.roundRect(10, 99, 170, 24, 6);
  ctx.fill();
  ctx.fillStyle = "#9c5b34";
  ctx.font = "600 11px Segoe UI";
  ctx.fillText(content.code, 19, 115);
  ctx.fillStyle = "#29251f";
  ctx.font = "600 13px Segoe UI";
  let words = content.title.split(/\s+/),
    line = "",
    lines = [];
  for (const word of words) {
    if (ctx.measureText(line + word).width > 165 && line) {
      lines.push(line.trim());
      line = "";
      if (lines.length === 1) {
        line = "…";
        break;
      }
    }
    line += word + " ";
  }
  lines.push(line.trim());
  lines.slice(0, 2).forEach((v, n) => ctx.fillText(v, 12, 145 + n * 17));
  ctx.fillStyle = "#897e71";
  ctx.font = "11px Segoe UI";
  ctx.fillText(`${content.releaseTime || "19:00"} WIB`, 12, 181);
  ctx.fillStyle = "#eee6f7";
  ctx.beginPath();
  ctx.roundRect(10, 194, 170, 22, 6);
  ctx.fill();
  ctx.fillStyle = "#6d4c8d";
  ctx.font = "600 10px Segoe UI";
  ctx.fillText(content.status, 18, 209);
  ctx.restore();
  return canvas;
}
