// A imagem de cada vídeo, guardada pequena em `dados/miniaturas/`.
const { nativeImage, net } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const WIDTH = 320;
const QUALITY = 60;

/** O JPEG do vídeo, ou null. Busca no YouTube só na primeira vez. */
async function picture(dir, id) {
  if (!/^[\w-]{11}$/.test(id)) return null;
  const kept = path.join(dir, `${id}.jpg`);
  try { return await fs.promises.readFile(kept); } catch {}
  try {
    const got = await net.fetch(`https://i.ytimg.com/vi/${id}/mqdefault.jpg`, { signal: AbortSignal.timeout(6000), credentials: "omit" });
    if (!got.ok) return null;
    const small = nativeImage.createFromBuffer(Buffer.from(await got.arrayBuffer())).resize({ width: WIDTH, quality: "good" }).toJPEG(QUALITY);
    if (!small.length) return null;
    await fs.promises.mkdir(dir, { recursive: true });
    await fs.promises.writeFile(kept, small);
    return small;
  } catch { return null; }
}

module.exports = { picture };
