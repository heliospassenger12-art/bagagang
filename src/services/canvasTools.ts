/** Outils des images dessinées dans un navigateur (`recapImage.web.ts`, `tripBookPdf.web.ts`). */

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('image/illisible'));
    image.src = url;
  });
}

/** Coupe le texte en lignes ; la dernière finit par « … » s'il en reste. */
export function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const fit = (line: string) => {
    if (ctx.measureText(line).width <= width) return line;
    let cut = line;
    while (cut.length > 1 && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
    return `${cut.trimEnd()}…`;
  };
  const lines: string[] = [];
  let line = '';
  const words = text.split(' ');
  for (let index = 0; index < words.length; index += 1) {
    const next = line ? `${line} ${words[index]}` : (words[index] as string);
    if (line && ctx.measureText(next).width > width) {
      if (lines.length === maxLines - 1) return [...lines, fit([line, ...words.slice(index)].join(' '))];
      lines.push(fit(line));
      line = words[index] as string;
    } else line = next;
  }
  return [...lines, fit(line)];
}
