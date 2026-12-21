'use strict';

const app = startAnimation(PORTRAIT);
const {
  light,
  layer,
  clamp,
  mix,
  change
} = app;
const {
  floor,
  sin,
  PI,
  round,
  max,
  min
} = Math;
const canvas = document.querySelector('canvas');
const el = id => document.getElementById(id);
const reference = light.slice();
let photoData = null;
function refresh() {
  const gain = +el('gain').value / 100,
    cut = +el('black').value / 100,
    flip = +el('swap').checked,
    split = +el('split').value / 100;
  for (let k = 0; k < 178 * 180; k++) {
    let x = k % 178,
      y = floor(k / 178);
    for (let p = 0; p < 2; p++) {
      let L = reference[k * 2 + p] / 255;
      if (photoData) {
        let side = x / 177 < split + .035 * sin(y * .048) * sin(PI * split) ? 1 : 0;
        L = side === p ? photoData[k] : 0;
      }
      light[2 * k + (p ^ flip)] = round(255 * clamp((L - cut) * gain / (1 - cut)));
    }
  }
  app.redraw();
}
// Уменьшаем фото и считаем яркость каждой точки.
function readPhoto(img) {
  const g = layer(178, 180),
    s = min(176 / img.width, 171 / img.height);
  g.imageSmoothingQuality = 'high';
  g.fillStyle = 'black';
  g.fillRect(0, 0, 178, 180);
  g.drawImage(img, (178 - img.width * s) / 2, (175 - img.height * s) / 2, img.width * s, img.height * s);
  const rgba = g.getImageData(0, 0, 178, 180).data;
  photoData = new Float32Array(178 * 180);
  for (let i = 0; i < photoData.length; i++) {
    let k = 4 * i;
    photoData[i] = mix(.2126 * rgba[k] + .7152 * rgba[k + 1] + .0722 * rgba[k + 2], max(rgba[k], rgba[k + 1], rgba[k + 2]), .4) / 255;
  }
  app.custom = true;
  el('gain').value = 135;
  el('black').value = 12;
  el('split').value = 50;
  el('splitRow').hidden = false;
  el('splitRow').style.display = 'block';
  canvas.setAttribute('aria-label', 'Фото из цветных символов');
  el('result').textContent = 'Если фон слишком яркий, увеличь глубину теней.';
  refresh();
}
el('photo').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    readPhoto(img);
  } catch {
    el('result').textContent = 'Не удалось прочитать фото. Попробуй JPEG или PNG.';
  } finally {
    URL.revokeObjectURL(url);
    e.target.value = '';
  }
};
for (let id of ['gain', 'black', 'split', 'swap']) el(id).oninput = refresh;
el('code').onchange = () => {
  if (app.solo === el('code').checked) change();
};
function standalone() {
  let pack = '';
  for (let i = 0; i < light.length; i += 4096) pack += String.fromCharCode(...light.subarray(i, i + 4096));
  // В скачанном файле остаются только проигрыватель и карта яркости.
  const shell = "<!doctype html>\n<html lang=\"ru\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>ASCII Love</title>\n<style>\n*{box-sizing:border-box}\nbody{margin:0;background:#010104;display:grid;place-items:center;min-height:100vh;min-height:100dvh;color:#c9c9dc;user-select:none;-webkit-user-select:none}\nmain{width:min(100vw,56.25vh);width:min(100vw,56.25dvh);position:relative;aspect-ratio:9/16}\ncanvas{display:block;width:100%;height:100%}\nbutton{background:none;border:0;position:absolute;left:0;right:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}\nbutton:focus-visible{outline:2px solid #67bbff;outline-offset:-2px}\n#hold{top:0;height:62.5%}\n#view{bottom:0;height:37.5%}\nmain.solo{width:min(100vw,90vh);width:min(100vw,90dvh);aspect-ratio:9/10}\n.solo #hold{height:88%}.solo #view{height:12%}\n</style></head>\n<body>\n<main id=\"stage\">\n<canvas id=\"screen\" width=\"1080\" height=\"1920\" role=\"img\" aria-label=\"Анимация из розовых и синих символов\"></canvas>\n<button id=\"hold\" title=\"Пауза / Продолжить (пробел)\" aria-label=\"Пауза\"></button>\n<button id=\"view\" title=\"Скрыть / Показать код (С)\" aria-label=\"Скрыть код\"></button>\n</main>\n<script>\n";
  return shell + startAnimation.toString() + '\nstartAnimation("' + btoa(pack) + '",' + app.custom + ',' + app.solo + ');\n</script></body></html>';
}
el('save').onclick = () => {
  const link = document.createElement('a'),
    url = URL.createObjectURL(new Blob([standalone()], {
      type: 'text/html;charset=utf-8'
    }));
  link.href = url;
  link.download = 'MyASCII.html';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  el('result').textContent = 'Открой скачанный HTML в браузере. Анимация работает без интернета.';
};

