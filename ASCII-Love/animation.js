// Два канала яркости на точку, 178 × 180 точек. Розовый идёт первым.
function startAnimation(data, custom = false, hideCode = true) {
  const light = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  const canvas = document.querySelector('canvas'),
    ctx = canvas.getContext('2d', {
      alpha: false
    });
  const stage = document.getElementById('stage'),
    hold = document.getElementById('hold'),
    view = document.getElementById('view');
  const {
      sin,
      cos,
      exp,
      PI,
      floor,
      round,
      min,
      max
    } = Math,
    TAU = 2 * PI;
  const clamp = t => min(1, max(0, t)),
    mix = (a, b, t) => a + (b - a) * t;
  const font = 'Menlo, "DejaVu Sans Mono", Consolas, monospace';

  function layer(w, h) {
    let c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d');
  }
  // Одинаковое начальное значение сохраняет узор при перезагрузке.
  let seed = 1731;

  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  const LOOP_SECONDS = 12;
  const W = 1080,
    H = 1200,
    N = 112,
    M = 71,
    dx = W / N,
    dy = 16;
  const lit = layer(W, H),
    halo = layer(270, 300),
    bloom = layer(135, 150),
    editor = layer(W, 720);
  // Символы расположены от самых лёгких к наиболее плотным.
  const chars = " .:;-~+=!ixtfvLzcuoaehpkqdbwMO08%B@#";
  // Один раз рисуем таблицу символов для обоих цветов и 64 уровней яркости.
  let atlas = layer(16 * chars.length, 21 * 64 * 2);

  function colour(p, i) {
    let x = i / 63,
      s = clamp((x - .83) / .17);
    return p ? 'rgb(' + round(255 * min(1, 1.14 * x)) + ',' + round(110 * x + 39 * s) + ',' + round(181 * x + 18 * s) + ')' : 'rgb(' + round(51 * x + 37 * s) + ',' + round(165 * x + 31 * s) + ',' + round(255 * min(1, x * 1.17)) + ')';
  }
  atlas.textBaseline = 'middle';
  atlas.textAlign = 'center';
  for (let p = 0; p < 2; p++) for (let i = 0; i < 64; i++) {
    atlas.font = (i > 41 ? 'bold ' : '') + '15.2px ' + font;
    atlas.fillStyle = colour(p, i);
    for (let c = 1; c < chars.length; c++) atlas.fillText(chars[c], c * 16 + 8, (p * 64 + i) * 21 + 11);
  }
  // Для плавного движения смешиваем яркость четырёх соседних точек.

  function sample(x, y, p) {
    x = max(0, min(176.99, x * .25));
    y = max(0, min(178.99, (y - 108) * .25));
    let i = floor(x),
      j = floor(y),
      k = (j * 178 + i) * 2 + p,
      fx = x - i,
      fy = y - j;
    return mix(mix(light[k], light[k + 2], fx), mix(light[k + 356], light[k + 358], fx), fy) / 255;
  }
  let cells = [];
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    let X = (i + .5) * dx,
      Y = H - (M - j - .5) * dy;
    let x = X * 709 / W,
      y = 807 - (H - Y) * 709 / W;
    let head = clamp((537 - y) / 223),
      shoulder = clamp(1 - Math.abs(y - 539) / 330),
      palm = exp(-(((x - 234) / 101) ** 2 + ((y - 597) / 170) ** 2));
    cells.push({
      X,
      Y,
      x,
      y,
      j,
      i,
      head,
      shoulder,
      palm,
      n: random(),
      a: TAU * random(),
      b: TAU * random(),
      phase: random() * TAU
    });
  }
  let paused = false,
    solo = false;
  // Основной цикл. Два вдоха за полный оборот фазы.

  function ascii(t) {
    const z = TAU * t / LOOP_SECONDS,
      breath = sin(2 * z - .55),
      warm = sin(2 * z + .6),
      sway = sin(z + .4);
    lit.fillStyle = '#000002';
    lit.fillRect(0, 0, W, H);
    let count = 0;
    for (let c of cells) {
      let {
        x,
        y,
        X,
        Y,
        i,
        j,
        head,
        shoulder,
        palm,
        n,
        a,
        b,
        phase
      } = c;
      let lift = breath * (6.4 * shoulder + 3 * head),
        tx = 4.2 * sway + 2.6 * breath;
      let u = x - tx - 1.6 * shoulder * breath,
        v = y + lift;
      // При вдохе немного поворачиваем голову и сдвигаем кисть.
      let turn = .038 * (warm + .29 * sway) * head;
      let p = sample(u + head * (3 + warm * 6) + (v - 348) * turn + palm * 3.2 * warm, v + (509 - u) * turn + head * warm * 2 + palm * 4 * breath, 0);
      let q = sample(u + head * 2.7 * warm - shoulder * 2 * breath, v + 3.4 * head * breath, 1);
      if (custom) {
        // Каждый вдох слегка меняет масштаб и положение сетки.
        let scale = 1 + .016 * breath;
        let cx = (x - 354) / scale + 354 - 3 * sway,
          cy = (y - 481) / scale + 481 + 4 * breath;
        p = sample(cx, cy, 0);
        q = sample(cx, cy, 1);
      }
      if (p + q < .024) continue;
      let pink = p > q;
      let field = pink ? p : q;
      let wave = sin(.052 * i + .093 * j - 4 * z + sin(.12 * i + 2 * z));
      let sparkle = sin(a + 5 * z) * .6 + sin(b + 9 * z) * .4;
      let power = field * (.91 + (pink ? .085 * warm : -.087 * warm) + .065 * wave + .075 * sparkle + .12 * (n - .5));
      let strength = clamp(power ** .84 * 1.025);
      if (strength < .045) continue;
      // Выбираем знак по яркости и слегка меняем его со временем.
      let glyph = round(1 + (chars.length - 3) * strength + (n - .55) * 6 + 2.3 * sin(phase + 5 * z) + 1.1 * cos(9 * z + b));
      glyph = min(chars.length - 1, max(1, glyph));
      let lum = round(strength * 56);
      let sx = round(X - 8 + .75 * sin(z * 2 + j * .24) + .38 * cos(phase + z * 2));
      let sy = round(Y - 10 + .86 * sin(z * 2 + i * .08) + .44 * sin(b + z * 4));
      lit.drawImage(atlas.canvas, glyph * 16, (lum + (pink ? 64 : 0)) * 21, 16, 21, sx, sy, 16, 21);
      count++;
    }
    // Два уменьшенных слоя создают мягкое свечение поверх символов.
    halo.drawImage(lit.canvas, 0, 0, 270, 300);
    bloom.drawImage(halo.canvas, 0, 0, 135, 150);
    ctx.drawImage(lit.canvas, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .47;
    ctx.drawImage(halo.canvas, 0, 0, W, H);
    ctx.globalAlpha = .45;
    ctx.drawImage(bloom.canvas, 0, 0, W, H);
    ctx.restore();
    return count;
  }

  function label(g, s, x, y, color, size = 23, bold = false) {
    g.fillStyle = color;
    g.font = (bold ? 'bold ' : '') + size + 'px ' + font;
    g.fillText(s, x, y);
  }
  // Рисуем декоративную панель с текстом на Python.

  function drawEditor() {
    let g = editor;
    g.fillStyle = '#0d0e15';
    g.fillRect(0, 0, W, 720);
    g.fillStyle = '#191b26';
    g.fillRect(0, 0, W, 62);
    g.fillStyle = '#292b3a';
    g.fillRect(0, 0, W, 2);
    label(g, '</>', 32, 41, '#89bfff', 24, true);
    label(g, 'embrace.py', 100, 41, '#e1e3ee', 25);
    let lines = [
      'def hold():',
      '    while together:',
      '        breathe(slow, deep)     # in, and out',
      '        pink.swell()',
      '        blue.fade()',
      '        grain.shimmer()',
      '',
      'def breathe(t, period):',
      '    phase = tau * t / period',
      '    return 0.5 + 0.5 * sin(phase)',
      '',
      'def render(frame):',
      '    for x, y in frame:',
      '        light = sample(x, y)',
      '        glyph = letters[round(light * last)]',
      '        draw(x, y, glyph, color=rose if warm else sky)',
      '',
      'hold()'
    ];
    let special = /^(def|while|for|in|return|if|else)$/;
    g.fillStyle = '#1b1e2a';
    g.fillRect(80, 85, 1, 607);
    for (let l = 0; l < lines.length; l++) {
      let y = 113 + l * 33.6,
        x = 108;
      label(g, String(l + 1).padStart(2), 26, y, '#55586b', 21);
      let words = lines[l].match(/#.*|[a-zA-Z_]+|\d+\.?\d*|./g) || [];
      for (let k = 0; k < words.length; k++) {
        let word = words[k],
          color = word[0] === '#' ? '#777f97' : special.test(word) ? '#cd9beb' : /^\d/.test(word) ? '#f2bc8f' : /^(rose|pink|warm)$/.test(word) ? '#fe89bc' : /^(blue|sky)$/.test(word) ? '#67b9fb' : words[k + 1] === '(' ? '#aabffa' : '#d0d2df';
        label(g, word, x, y, color, 24);
        x += g.measureText(word).width;
      }
    }
  }
  drawEditor();

  function render(t) {
    let count = ascii(t),
      z = TAU * t / LOOP_SECONDS;
    if (solo) {
      if (paused) label(ctx, 'Ⅱ', 36, 65, '#d4d7e4', 34);
      return;
    }
    let rate = cos(2 * z - .55);
    let msg = rate > 0 ? 'in' : 'out';
    label(ctx, 'breath', 30, 1135, '#777889', 20);
    label(ctx, msg, 137, 1135, '#dedce7', 20);
    label(ctx, 'glyphs', 30, 1166, '#777889', 20);
    label(ctx, String(count).replace(/(\d)(\d{3})$/, '$1,$2'), 137, 1166, '#dedce7', 20);
    label(ctx, t.toFixed(2).padStart(5, '0') + 's', 972, 58, '#b29575', 20);
    ctx.drawImage(editor.canvas, 0, H);
    ctx.fillStyle = paused ? '#ffbf90' : '#80dca5';
    ctx.beginPath();
    ctx.arc(786, 1231, 5.2, 0, TAU);
    ctx.fill();
    label(ctx, paused ? 'paused' : 'running', 804, 1239, ctx.fillStyle, 22);
    label(ctx, '30 fps', 964, 1239, '#989eb4', 22);
    let active = rate > 0 ? 3 : 4;
    ctx.fillStyle = 'rgba(167,189,255,0.055)';
    ctx.fillRect(82, H + 87 + active * 33.6, 998, 34);
    ctx.fillStyle = rate > 0 ? '#ff89bf' : '#69bbff';
    ctx.fillRect(79, H + 87 + active * 33.6, 3, 34);
    if (cos(12 * z) > 0) {
      ctx.fillStyle = '#d5daec';
      ctx.fillRect(202, H + 87 + 17 * 33.6, 3, 27);
    }
  }
  let time = 0,
    last = 0;

  function play(now) {
    if (!paused && now - last >= 31.5) {
      time = (time + min(100, now - last) / 1000) % LOOP_SECONDS;
      last = now;
      render(time);
    }
    requestAnimationFrame(play);
  }

  function toggle() {
    paused = !paused;
    hold.setAttribute('aria-label', paused ? 'Продолжить' : 'Пауза');
    last = performance.now();
    render(time);
  }

  function change() {
    solo = !solo;
    const box = document.getElementById('code');
    if (box) box.checked = !solo;
    stage.classList.toggle('solo', solo);
    canvas.height = solo ? 1200 : 1920;
    view.setAttribute('aria-label', solo ? 'Показать код' : 'Скрыть код');
    render(time);
  }
  hold.onclick = toggle;
  view.onclick = change;
  addEventListener('keydown', e => {
    if (e.target.closest('aside')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      toggle();
    }
    if (e.code === 'KeyC' || e.key === 'Escape' && solo) change();
  });
  if (hideCode) change();else render(0);
  if (location.hash !== '#record') requestAnimationFrame(play);
  return {
    light,
    layer,
    clamp,
    mix,
    change,
    get solo() {
      return solo;
    },
    get custom() {
      return custom;
    },
    set custom(value) {
      custom = value;
    },
    redraw() {
      render(time);
    }
  };
}

