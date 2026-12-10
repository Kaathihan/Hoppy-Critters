(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  // Crossy Road 3/4 isometric basis vectors (world units: 1 unit = 1 lane/tile)
  // +x goes right & slightly down (keeps Left/Right intuitive for kids)
  // +y goes up & slightly right (keeps Up = forward intuitive for kids)
  // +z goes straight up
  var ISO = {
    xDx: 92,
    xDy: 16,
    yDx: 28,
    yDy: -54,
    zDy: -56
  };

  var WORLD_THEMES = {
    meadow: {
      id: 'meadow',
      name: 'Sunny Meadow',
      skyTop: '#7BD5F5',
      skyBottom: '#E6F9FF',
      grassA: '#9BF08E',
      grassB: '#7CE073',
      grassSide: '#57B852',
      grassRight: '#469943',
      roadTop: '#5E687E',
      roadStripe: '#FFF3BF',
      roadSide: '#424A5C',
      roadRight: '#333947',
      railTop: '#7B6D65',
      railTie: '#A47148',
      railSteel: '#DEE2E6',
      waterTop: '#58C4F6',
      waterDeep: '#339AF0',
      waterSide: '#228BE6',
      waterRight: '#1C7ED6',
      treeLeaves: '#40C057',
      treeLeaves2: '#69DB7C',
      treeTrunk: '#A46A3E',
      lilyPad: '#51CF66'
    },
    candy: {
      id: 'candy',
      name: 'Candy Creek',
      skyTop: '#FFD6EA',
      skyBottom: '#FFF5FA',
      grassA: '#FFADCF',
      grassB: '#FF8FB9',
      grassSide: '#E06C98',
      grassRight: '#C4547E',
      roadTop: '#8C5E4A',
      roadStripe: '#FFF0F6',
      roadSide: '#6B4434',
      roadRight: '#543326',
      railTop: '#B07D62',
      railTie: '#FFC9DE',
      railSteel: '#FFE3EC',
      waterTop: '#74C0FC',
      waterDeep: '#4DABF7',
      waterSide: '#339AF0',
      waterRight: '#228BE6',
      treeLeaves: '#FF6B9D',
      treeLeaves2: '#FFD43B',
      treeTrunk: '#FFE8CC',
      lilyPad: '#63E6BE'
    },
    snow: {
      id: 'snow',
      name: 'Snow Village',
      skyTop: '#A5D8FF',
      skyBottom: '#F1F8FF',
      grassA: '#F8FBFF',
      grassB: '#E7F3FF',
      grassSide: '#C5DDF5',
      grassRight: '#A5C6E8',
      roadTop: '#6C7A89',
      roadStripe: '#FFFFFF',
      roadSide: '#515E6B',
      roadRight: '#3F4954',
      railTop: '#8D99AE',
      railTie: '#A47148',
      railSteel: '#EDF2F4',
      waterTop: '#66D9E8',
      waterDeep: '#22B8CF',
      waterSide: '#15AABF',
      waterRight: '#1098AD',
      treeLeaves: '#2F9E44',
      treeLeaves2: '#F8FBFF',
      treeTrunk: '#8D5524',
      lilyPad: '#96F2D7'
    },
    space: {
      id: 'space',
      name: 'Rainbow Space',
      skyTop: '#1E1B4B',
      skyBottom: '#4338CA',
      grassA: '#7950F2',
      grassB: '#6741D9',
      grassSide: '#5230B8',
      grassRight: '#3F2296',
      roadTop: '#2B2D42',
      roadStripe: '#63E6BE',
      roadSide: '#1C1E2E',
      roadRight: '#141622',
      railTop: '#3B3F5C',
      railTie: '#FFD43B',
      railSteel: '#74C0FC',
      waterTop: '#3BC9DB',
      waterDeep: '#1098AD',
      waterSide: '#0C8599',
      waterRight: '#0B7285',
      treeLeaves: '#63E6BE',
      treeLeaves2: '#FFD43B',
      treeTrunk: '#B197FC',
      lilyPad: '#FFD43B'
    },
    ocean: {
      id: 'ocean',
      name: 'Coral Reef',
      skyTop: '#22B8CF',
      skyBottom: '#E3FAFC',
      grassA: '#FFE8A3',
      grassB: '#FFD875',
      grassSide: '#F5B942',
      grassRight: '#D99B26',
      roadTop: '#4DABF7',
      roadStripe: '#FFE066',
      roadSide: '#339AF0',
      roadRight: '#228BE6',
      railTop: '#FF8787',
      railTie: '#FFE8CC',
      railSteel: '#FFF5F5',
      waterTop: '#15AABF',
      waterDeep: '#0C8599',
      waterSide: '#0B7285',
      waterRight: '#095C6B',
      treeLeaves: '#FF6B9D',
      treeLeaves2: '#63E6BE',
      treeTrunk: '#FFD43B',
      lilyPad: '#FF8FAB'
    },
    sunset: {
      id: 'sunset',
      name: 'Dino Canyon',
      skyTop: '#FF922B',
      skyBottom: '#FFF3BF',
      grassA: '#F7A072',
      grassB: '#ED895B',
      grassSide: '#D96B43',
      grassRight: '#B85230',
      roadTop: '#6B4F4B',
      roadStripe: '#FFD43B',
      roadSide: '#4E3835',
      roadRight: '#3B2927',
      railTop: '#8D5524',
      railTie: '#FFE8CC',
      railSteel: '#DEE2E6',
      waterTop: '#4DABF7',
      waterDeep: '#228BE6',
      waterSide: '#1C7ED6',
      waterRight: '#1971C2',
      treeLeaves: '#74B816',
      treeLeaves2: '#FFD43B',
      treeTrunk: '#8D5524',
      lilyPad: '#94D82D'
    }
  };

  var CRITTER_STYLES = {
    bunny: { main: '#FFF5F7', belly: '#FFFFFF', accent: '#FF8FAB', detail: '#FF758F', trail: '#FFB3C6' },
    ducky: { main: '#FFE066', belly: '#FFF3BF', accent: '#FF922B', detail: '#FCC419', trail: '#FFE066' },
    kitty: { main: '#FFE8CC', belly: '#FFF9DB', accent: '#FF8787', detail: '#FFA8A8', trail: '#FFC078' },
    foxy: { main: '#FF7B47', belly: '#FFFDF7', accent: '#FFFFFF', detail: '#2B2D42', trail: '#FFA94D' },
    dino: { main: '#51CF66', belly: '#C3FAE8', accent: '#FFD43B', detail: '#2F9E44', trail: '#8CE99A' },
    panda: { main: '#FFFFFF', belly: '#F8F9FA', accent: '#2B2D42', detail: '#343A40', trail: '#DEE2E6' },
    penguin: { main: '#3B5BDB', belly: '#FFFFFF', accent: '#FF922B', detail: '#1E3A8A', trail: '#74C0FC' },
    froggy: { main: '#69DB7C', belly: '#D8F5A2', accent: '#FF8787', detail: '#2B8A3E', trail: '#8CE99A' },
    puppy: { main: '#D08C60', belly: '#F5EBE0', accent: '#7F4F24', detail: '#FF758F', trail: '#E6CCB2' },
    owl: { main: '#9C6644', belly: '#EDE0D4', accent: '#FFD43B', detail: '#7F5539', trail: '#DDB892' },
    unicorn: { main: '#F8F0FC', belly: '#FFFFFF', accent: '#DA77F2', detail: '#FFD43B', trail: '#E599F7' },
    dragon: { main: '#FF6B6B', belly: '#FFE066', accent: '#FFD43B', detail: '#C92A2A', trail: '#FF8787' },
    axolotl: { main: '#FFACC7', belly: '#FFF0F6', accent: '#FF5C8A', detail: '#FF85A1', trail: '#FFACC7' },
    capybara: { main: '#B07D56', belly: '#E6CCB2', accent: '#FF922B', detail: '#51CF66', trail: '#DDB892' },
    koala: { main: '#ADB5BD', belly: '#F8F9FA', accent: '#495057', detail: '#868E96', trail: '#CED4DA' },
    otter: { main: '#A46A3E', belly: '#F5EBE0', accent: '#6C4A33', detail: '#FF8FAB', trail: '#D4A373' },
    hedgehog: { main: '#DDB892', belly: '#FFF8F0', accent: '#7F5539', detail: '#582F0E', trail: '#E6CCB2' },
    flamingo: { main: '#FF6B9D', belly: '#FFC9DE', accent: '#2B2D42', detail: '#FF8FAB', trail: '#FFA8C5' },
    bee: { main: '#FFD43B', belly: '#FFF9DB', accent: '#2B2D42', detail: '#E7F5FF', trail: '#FFE066' },
    butterfly: { main: '#B197FC', belly: '#F3F0FF', accent: '#FF8FAB', detail: '#74C0FC', trail: '#D0BFFF' },
    narwhal: { main: '#66D9E8', belly: '#E3FAFC', accent: '#FFD43B', detail: '#3BC9DB', trail: '#99E9F2' },
    redpanda: { main: '#E8590C', belly: '#FFF4E6', accent: '#2B2D42', detail: '#FFFFFF', trail: '#FFA94D' },
    tiger: { main: '#FF922B', belly: '#FFF4E6', accent: '#2B2D42', detail: '#FFFFFF', trail: '#FFC078' },
    phoenix: { main: '#FF5400', belly: '#FFE066', accent: '#FFD43B', detail: '#FF0054', trail: '#FF9E00' }
  };

  function getWorldTheme(worldId) {
    return WORLD_THEMES[worldId] || WORLD_THEMES.meadow;
  }

  function hexToRgb(hex) {
    if (typeof hex !== 'string') return { r: 200, g: 200, b: 200 };
    var clean = hex.replace('#', '').trim();
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var num = parseInt(clean, 16);
    if (!isFinite(num)) return { r: 200, g: 200, b: 200 };
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function shadeHex(hex, factor) {
    var rgb = hexToRgb(hex);
    var r = Math.max(0, Math.min(255, Math.round(rgb.r * factor)));
    var g = Math.max(0, Math.min(255, Math.round(rgb.g * factor)));
    var b = Math.max(0, Math.min(255, Math.round(rgb.b * factor)));
    return (
      '#' +
      ((1 << 24) + (r << 16) + (g << 8) + b)
        .toString(16)
        .slice(1)
    );
  }

  function makeShadePalette(hex) {
    return {
      top: hex,
      left: shadeHex(hex, 0.84),
      right: shadeHex(hex, 0.68)
    };
  }

  function createCamera(camCol, camRow, originX, originY, scale) {
    return {
      camCol: typeof camCol === 'number' ? camCol : 3,
      camRow: typeof camRow === 'number' ? camRow : 0,
      originX: typeof originX === 'number' ? originX : 620,
      originY: typeof originY === 'number' ? originY : 520,
      scale: typeof scale === 'number' && scale > 0 ? scale : 1
    };
  }

  function project(wx, wy, wz, cam) {
    var c = cam || createCamera(3, 0, 620, 520, 1);
    var dx = wx - c.camCol;
    var dy = wy - c.camRow;
    var dz = wz || 0;
    var s = c.scale || 1;
    return {
      x: c.originX + (dx * ISO.xDx + dy * ISO.yDx) * s,
      y: c.originY + (dx * ISO.xDy + dy * ISO.yDy + dz * ISO.zDy) * s
    };
  }

  function drawPoly(ctx, pts, fill, stroke, lineWidth) {
    if (!ctx || !pts || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  function drawVoxelBox(ctx, cam, x, y, z, sx, sy, sz, colorOrShades, opts) {
    if (!ctx) return;
    var options = opts || {};
    var shades =
      typeof colorOrShades === 'string'
        ? makeShadePalette(colorOrShades)
        : colorOrShades || makeShadePalette('#CCCCCC');

    var p000 = project(x, y, z, cam);
    var p100 = project(x + sx, y, z, cam);
    var p110 = project(x + sx, y + sy, z, cam);

    var p001 = project(x, y, z + sz, cam);
    var p101 = project(x + sx, y, z + sz, cam);
    var p111 = project(x + sx, y + sy, z + sz, cam);
    var p011 = project(x, y + sy, z + sz, cam);

    var stroke = options.stroke || null;
    var lw = options.lineWidth || 1;

    // Front-left face (y = y)
    drawPoly(ctx, [p000, p100, p101, p001], shades.left, stroke, lw);
    // Front-right face (x = x + sx)
    drawPoly(ctx, [p100, p110, p111, p101], shades.right, stroke, lw);
    // Top face (z = z + sz)
    drawPoly(ctx, [p001, p101, p111, p011], shades.top, stroke, lw);

    if (options.highlightTop !== false) {
      ctx.beginPath();
      ctx.moveTo(p001.x, p001.y);
      ctx.lineTo(p011.x, p011.y);
      ctx.lineTo(p111.x, p111.y);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  function drawShadowQuad(ctx, cam, cx, cy, halfW, halfD, alpha) {
    if (!ctx) return;
    var p0 = project(cx - halfW, cy - halfD, 0.01, cam);
    var p1 = project(cx + halfW, cy - halfD, 0.01, cam);
    var p2 = project(cx + halfW, cy + halfD, 0.01, cam);
    var p3 = project(cx - halfW, cy + halfD, 0.01, cam);
    drawPoly(ctx, [p0, p1, p2, p3], 'rgba(30, 32, 54, ' + (alpha !== undefined ? alpha : 0.22) + ')');
  }

  function drawVoxelTree(ctx, cam, wx, wy, theme, scaleFactor) {
    var t = theme || WORLD_THEMES.meadow;
    var s = scaleFactor || 1;
    drawShadowQuad(ctx, cam, wx, wy, 0.34 * s, 0.34 * s, 0.2);
    // Trunk
    drawVoxelBox(ctx, cam, wx - 0.14 * s, wy - 0.14 * s, 0, 0.28 * s, 0.28 * s, 0.36 * s, t.treeTrunk);
    // Lower canopy
    drawVoxelBox(ctx, cam, wx - 0.36 * s, wy - 0.36 * s, 0.36 * s, 0.72 * s, 0.72 * s, 0.42 * s, t.treeLeaves);
    // Upper canopy
    drawVoxelBox(ctx, cam, wx - 0.24 * s, wy - 0.24 * s, 0.78 * s, 0.48 * s, 0.48 * s, 0.28 * s, t.treeLeaves2);
  }

  function drawVoxelFlower(ctx, cam, wx, wy, color) {
    drawVoxelBox(ctx, cam, wx - 0.04, wy - 0.04, 0, 0.08, 0.08, 0.12, '#40C057', { highlightTop: false });
    drawVoxelBox(ctx, cam, wx - 0.10, wy - 0.10, 0.12, 0.20, 0.20, 0.09, color || '#FFD43B');
  }

  function drawVoxelLilyPad(ctx, cam, wx, wy, theme) {
    var t = theme || WORLD_THEMES.meadow;
    drawVoxelBox(ctx, cam, wx - 0.34, wy - 0.34, -0.04, 0.68, 0.68, 0.09, t.lilyPad);
    drawVoxelBox(ctx, cam, wx + 0.08, wy + 0.06, 0.05, 0.14, 0.14, 0.08, '#FF8FAB');
  }

  function drawVoxelLog(ctx, cam, wx, wy, width, bobZ) {
    var w = width || 1.8;
    var z = (bobZ || 0) - 0.08;
    // Water wake ring
    var w0 = project(wx - w * 0.52, wy - 0.38, -0.10, cam);
    var w1 = project(wx + w * 0.52, wy - 0.38, -0.10, cam);
    var w2 = project(wx + w * 0.52, wy + 0.38, -0.10, cam);
    var w3 = project(wx - w * 0.52, wy + 0.38, -0.10, cam);
    drawPoly(ctx, [w0, w1, w2, w3], 'rgba(255,255,255,0.22)');

    drawVoxelBox(ctx, cam, wx - w * 0.48, wy - 0.30, z, w * 0.96, 0.60, 0.24, '#A97142');
    // Bark ridge highlights
    drawVoxelBox(ctx, cam, wx - w * 0.36, wy - 0.18, z + 0.24, w * 0.26, 0.14, 0.04, '#C88D5B');
    drawVoxelBox(ctx, cam, wx + w * 0.08, wy + 0.02, z + 0.24, w * 0.22, 0.14, 0.04, '#C88D5B');
  }

  function drawVoxelVehicle(ctx, cam, wx, wy, kind, color, dir, braking) {
    var k = kind || 'car';
    var bodyColor = color || '#FF8787';
    var d = dir >= 0 ? 1 : -1;

    if (k === 'truck' || k === 'bus') {
      var len = k === 'bus' ? 1.82 : 1.72;
      drawShadowQuad(ctx, cam, wx, wy, len * 0.48, 0.36, 0.26);
      if (k === 'bus') {
        drawVoxelBox(ctx, cam, wx - len * 0.46, wy - 0.31, 0.12, len * 0.92, 0.62, 0.52, '#FFD43B');
        drawVoxelBox(ctx, cam, wx - len * 0.40, wy - 0.32, 0.38, len * 0.78, 0.64, 0.16, '#A5D8FF');
      } else if (d > 0) {
        drawVoxelBox(ctx, cam, wx - len * 0.46, wy - 0.31, 0.12, len * 0.50, 0.62, 0.44, '#FFFDF7');
        drawVoxelBox(ctx, cam, wx + len * 0.06, wy - 0.30, 0.12, len * 0.40, 0.60, 0.48, bodyColor);
        drawVoxelBox(ctx, cam, wx + len * 0.12, wy - 0.31, 0.34, len * 0.28, 0.62, 0.16, '#D0EBFF');
      } else {
        drawVoxelBox(ctx, cam, wx - len * 0.46, wy - 0.30, 0.12, len * 0.40, 0.60, 0.48, bodyColor);
        drawVoxelBox(ctx, cam, wx - len * 0.40, wy - 0.31, 0.34, len * 0.28, 0.62, 0.16, '#D0EBFF');
        drawVoxelBox(ctx, cam, wx - len * 0.04, wy - 0.31, 0.12, len * 0.50, 0.62, 0.44, '#FFFDF7');
      }
      // Front/outer wheels drawn after chassis so they aren't clipped
      drawVoxelBox(ctx, cam, wx - len * 0.34, wy - 0.33, 0, 0.22, 0.10, 0.16, '#2B2D42', { highlightTop: false });
      drawVoxelBox(ctx, cam, wx + len * 0.14, wy - 0.33, 0, 0.22, 0.10, 0.16, '#2B2D42', { highlightTop: false });
    } else if (k === 'bike') {
      drawShadowQuad(ctx, cam, wx, wy, 0.36, 0.22, 0.20);
      drawVoxelBox(ctx, cam, wx - 0.24, wy - 0.14, 0.14, 0.48, 0.28, 0.20, bodyColor);
      drawVoxelBox(ctx, cam, wx - 0.08, wy - 0.12, 0.34, 0.20, 0.24, 0.22, '#FFD43B');
      drawVoxelBox(ctx, cam, wx - 0.32, wy - 0.12, 0, 0.20, 0.24, 0.18, '#2B2D42');
      drawVoxelBox(ctx, cam, wx + 0.12, wy - 0.12, 0, 0.20, 0.24, 0.18, '#2B2D42');
    } else {
      // Cute 3D car / taxi
      var cLen = 1.32;
      drawShadowQuad(ctx, cam, wx, wy, cLen * 0.46, 0.34, 0.25);
      drawVoxelBox(ctx, cam, wx - cLen * 0.46, wy - 0.29, 0.10, cLen * 0.92, 0.58, 0.24, bodyColor);
      drawVoxelBox(ctx, cam, wx - cLen * 0.24, wy - 0.25, 0.34, cLen * 0.48, 0.50, 0.22, '#FFFDF7');
      drawVoxelBox(ctx, cam, wx - cLen * 0.21, wy - 0.26, 0.36, cLen * 0.42, 0.52, 0.13, '#A5D8FF');
      drawVoxelBox(ctx, cam, wx - cLen * 0.32, wy - 0.31, 0, 0.22, 0.10, 0.14, '#2B2D42', { highlightTop: false });
      drawVoxelBox(ctx, cam, wx + cLen * 0.12, wy - 0.31, 0, 0.22, 0.10, 0.14, '#2B2D42', { highlightTop: false });
    }

    if (braking && d < 0) {
      var halfSpan = k === 'bus' ? 0.84 : (k === 'truck' ? 0.79 : (k === 'bike' ? 0.24 : 0.60));
      var tailX = wx + halfSpan;
      drawVoxelBox(ctx, cam, tailX, wy - 0.24, 0.18, 0.06, 0.14, 0.12, '#FF3B30');
      drawVoxelBox(ctx, cam, tailX, wy + 0.10, 0.18, 0.06, 0.14, 0.12, '#FF3B30');
    }
  }

  function drawVoxelTrain(ctx, cam, wx, wy, length) {
    var totalLen = length || 5.2;
    drawShadowQuad(ctx, cam, wx, wy, totalLen * 0.5, 0.38, 0.3);
    // Engine + 2 colorful cars
    var carLen = (totalLen - 0.3) / 3;
    var startX = wx - totalLen * 0.5;
    var carColors = ['#FF6B6B', '#FFD43B', '#4DABF7'];
    for (var i = 0; i < 3; i++) {
      var cx = startX + i * (carLen + 0.15);
      drawVoxelBox(ctx, cam, cx, wy - 0.34, 0.08, carLen, 0.68, 0.66, carColors[i]);
      drawVoxelBox(ctx, cam, cx + 0.12, wy - 0.35, 0.40, carLen - 0.24, 0.70, 0.18, '#E6F9FF');
      drawVoxelBox(ctx, cam, cx + 0.06, wy - 0.30, 0.74, carLen - 0.12, 0.60, 0.08, '#FFFDF7');
    }
  }

  function drawVoxelCoin(ctx, cam, wx, wy, time) {
    var t = time || 0;
    var bob = Math.sin(t * 4.5 + wx + wy) * 0.07;
    var spin = 0.14 + Math.abs(Math.cos(t * 3.8 + wx)) * 0.16;
    drawShadowQuad(ctx, cam, wx, wy, 0.18, 0.14, 0.18);
    drawVoxelBox(ctx, cam, wx - spin, wy - 0.10, 0.18 + bob, spin * 2, 0.20, 0.34, '#FFD43B');
    drawVoxelBox(ctx, cam, wx - spin * 0.5, wy - 0.05, 0.24 + bob, spin, 0.10, 0.22, '#FFF3BF');
  }

  function drawVoxelDoorGate(ctx, cam, wx, wy, label, state) {
    var st = state || {};
    var openAnim = typeof st.openAnim === 'number' ? st.openAnim : 0;
    var shakeX = typeof st.shakeOffset === 'number' ? st.shakeOffset : 0;
    var dimmed = Boolean(st.dimmed);
    var highlighted = Boolean(st.highlighted);
    var pillarColor = dimmed ? '#ADB5BD' : highlighted ? '#FFD43B' : '#FF8FAB';
    var archColor = dimmed ? '#CED4DA' : '#FFD43B';

    var gx = wx + shakeX;
    drawShadowQuad(ctx, cam, gx, wy, 0.52, 0.28, 0.22);

    // Left pillar -> Door slab -> Right pillar (strict +x painter's order)
    drawVoxelBox(ctx, cam, gx - 0.44, wy - 0.16, 0, 0.18, 0.32, 0.96, pillarColor);

    var doorZ = openAnim * 0.75;
    var doorH = Math.max(0.06, 0.84 * (1 - openAnim));
    if (openAnim < 0.92) {
      var doorColor = dimmed ? '#DEE2E6' : st.accentColor || '#63E6BE';
      drawVoxelBox(ctx, cam, gx - 0.26, wy - 0.11, doorZ, 0.52, 0.22, doorH, doorColor);
    }

    drawVoxelBox(ctx, cam, gx + 0.26, wy - 0.16, 0, 0.18, 0.32, 0.96, pillarColor);

    // Rainbow / Gold top sign block
    drawVoxelBox(ctx, cam, gx - 0.48, wy - 0.18, 0.96, 0.96, 0.36, 0.32, archColor);

    // Crisp big number badge floating directly on the top arch
    var badgePt = project(gx, wy, 1.15, cam);
    var scale = cam ? cam.scale || 1 : 1;
    ctx.save();
    ctx.beginPath();
    ctx.arc(badgePt.x, badgePt.y, 21 * scale, 0, Math.PI * 2);
    ctx.fillStyle = dimmed ? '#F1F3F5' : '#FFFDF7';
    ctx.fill();
    ctx.lineWidth = 3 * scale;
    ctx.strokeStyle = highlighted ? '#2F9E44' : '#3D314A';
    ctx.stroke();

    ctx.fillStyle = dimmed ? '#868E96' : '#2B2D42';
    ctx.font = '900 ' + Math.round(22 * scale) + 'px "Nunito", "Quicksand", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(label !== undefined ? label : '?'), badgePt.x, badgePt.y + 1);
    ctx.restore();
  }

  function drawVoxelCritter(ctx, cam, critterId, wx, wy, wz, anim) {
    var st = CRITTER_STYLES[critterId] || CRITTER_STYLES.bunny;
    var a = anim || {};
    var z = typeof wz === 'number' ? wz : 0;
    var sx = typeof a.squashX === 'number' ? a.squashX : 1;
    var sy = typeof a.squashY === 'number' ? a.squashY : 1;
    var happy = Boolean(a.happy);
    var oops = Boolean(a.oops);
    var shield = Boolean(a.shield);
    var blink = Boolean(a.blink);
    var time = typeof a.time === 'number' ? a.time : 0;

    // Ground shadow shrinks nicely as critter jumps high
    var shadowScale = Math.max(0.45, 1 - z * 0.45);
    drawShadowQuad(ctx, cam, wx, wy, 0.28 * shadowScale, 0.24 * shadowScale, 0.24 * shadowScale);

    // Rainbow star shield aura!
    if (shield) {
      var sp = project(wx, wy, z + 0.35, cam);
      var pulseR = (34 + Math.sin(time * 9) * 4) * (cam ? cam.scale || 1 : 1);
      ctx.save();
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, pulseR, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFD43B';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.stroke();
      ctx.restore();
    }

    var bw = 0.42 * sx;
    var bd = 0.38 * sx;
    var bh = 0.32 * sy;

    // Feet
    drawVoxelBox(ctx, cam, wx - 0.16 * sx, wy - 0.12, z, 0.11, 0.14, 0.09, st.accent);
    drawVoxelBox(ctx, cam, wx + 0.05 * sx, wy - 0.12, z, 0.11, 0.14, 0.09, st.accent);

    // Back-side wings/spines/mane drawn BEFORE body & head for proper painter's order
    if (critterId === 'ducky') {
      drawVoxelBox(ctx, cam, wx - bw * 0.62, wy - 0.12, z + 0.18, 0.12, 0.22, 0.16, st.detail);
    } else if (critterId === 'penguin') {
      drawVoxelBox(ctx, cam, wx - bw * 0.60, wy - 0.10, z + 0.14, 0.10, 0.20, 0.22, st.detail);
    } else if (critterId === 'dino' || critterId === 'dragon') {
      drawVoxelBox(ctx, cam, wx - 0.06, wy + 0.18, z + 0.08 + bh * 0.88 + 0.24, 0.12, 0.12, 0.12, st.accent);
    } else if (critterId === 'unicorn') {
      drawVoxelBox(ctx, cam, wx - 0.08, wy + 0.10, z + 0.08 + bh * 0.88 + 0.12, 0.16, 0.16, 0.24, st.accent);
    }

    // Body block
    drawVoxelBox(ctx, cam, wx - bw * 0.5, wy - bd * 0.5, z + 0.08, bw, bd, bh, st.main);
    // Cute tummy patch on front
    drawVoxelBox(ctx, cam, wx - bw * 0.30, wy - bd * 0.52, z + 0.11, bw * 0.60, 0.05, bh * 0.65, st.belly, { highlightTop: false });

    // Head block
    var hw = 0.46 * sx;
    var hd = 0.40 * sx;
    var hh = 0.36 * sy;
    var headZ = z + 0.08 + bh * 0.88;
    drawVoxelBox(ctx, cam, wx - hw * 0.5, wy - hd * 0.5, headZ, hw, hd, hh, st.main);

    // Species-specific blocky ears / wings / horns / crests!
    if (critterId === 'bunny') {
      drawVoxelBox(ctx, cam, wx - 0.16, wy - 0.05, headZ + hh, 0.10, 0.10, 0.28 * sy, st.main);
      drawVoxelBox(ctx, cam, wx + 0.06, wy - 0.05, headZ + hh, 0.10, 0.10, 0.28 * sy, st.main);
      drawVoxelBox(ctx, cam, wx - 0.07, wy - hd * 0.54, headZ + 0.10, 0.14, 0.06, 0.09, st.detail);
    } else if (critterId === 'ducky') {
      drawVoxelBox(ctx, cam, wx - 0.12, wy - hd * 0.64, headZ + 0.08, 0.24, 0.16, 0.10, st.accent);
      drawVoxelBox(ctx, cam, wx + bw * 0.50, wy - 0.12, z + 0.18, 0.12, 0.22, 0.16, st.detail);
    } else if (critterId === 'kitty' || critterId === 'foxy' || critterId === 'puppy') {
      var earColor = critterId === 'puppy' ? st.accent : st.main;
      drawVoxelBox(ctx, cam, wx - 0.20, wy - 0.05, headZ + hh, 0.12, 0.10, 0.16, earColor);
      drawVoxelBox(ctx, cam, wx + 0.08, wy - 0.05, headZ + hh, 0.12, 0.10, 0.16, earColor);
      drawVoxelBox(ctx, cam, wx - 0.12, wy - hd * 0.60, headZ + 0.06, 0.24, 0.12, 0.12, st.belly);
      drawVoxelBox(ctx, cam, wx - 0.06, wy - hd * 0.64, headZ + 0.12, 0.12, 0.06, 0.07, st.detail);
    } else if (critterId === 'dino' || critterId === 'dragon') {
      drawVoxelBox(ctx, cam, wx - 0.06, wy + 0.04, headZ + hh, 0.12, 0.12, 0.14, st.accent);
      drawVoxelBox(ctx, cam, wx - 0.15, wy - hd * 0.62, headZ + 0.05, 0.30, 0.14, 0.14, st.main);
    } else if (critterId === 'panda') {
      drawVoxelBox(ctx, cam, wx - 0.22, wy - 0.04, headZ + hh, 0.13, 0.10, 0.13, st.accent);
      drawVoxelBox(ctx, cam, wx + 0.09, wy - 0.04, headZ + hh, 0.13, 0.10, 0.13, st.accent);
      drawVoxelBox(ctx, cam, wx - 0.22, wy - hd * 0.54, headZ + 0.14, 0.14, 0.05, 0.12, st.accent);
      drawVoxelBox(ctx, cam, wx + 0.08, wy - hd * 0.54, headZ + 0.14, 0.14, 0.05, 0.12, st.accent);
    } else if (critterId === 'penguin') {
      drawVoxelBox(ctx, cam, wx - 0.11, wy - hd * 0.62, headZ + 0.08, 0.22, 0.14, 0.09, st.accent);
      drawVoxelBox(ctx, cam, wx + bw * 0.50, wy - 0.10, z + 0.14, 0.10, 0.20, 0.22, st.detail);
    } else if (critterId === 'froggy') {
      drawVoxelBox(ctx, cam, wx - 0.19, wy - 0.08, headZ + hh, 0.13, 0.12, 0.11, st.main);
      drawVoxelBox(ctx, cam, wx + 0.06, wy - 0.08, headZ + hh, 0.13, 0.12, 0.11, st.main);
      drawVoxelBox(ctx, cam, wx - 0.21, wy - hd * 0.52, headZ + 0.10, 0.10, 0.05, 0.08, st.accent);
      drawVoxelBox(ctx, cam, wx + 0.11, wy - hd * 0.52, headZ + 0.10, 0.10, 0.05, 0.08, st.accent);
    } else if (critterId === 'owl') {
      drawVoxelBox(ctx, cam, wx - 0.20, wy - 0.04, headZ + hh, 0.10, 0.10, 0.12, st.detail);
      drawVoxelBox(ctx, cam, wx + 0.10, wy - 0.04, headZ + hh, 0.10, 0.10, 0.12, st.detail);
      drawVoxelBox(ctx, cam, wx - 0.06, wy - hd * 0.60, headZ + 0.10, 0.12, 0.10, 0.10, st.accent);
    } else if (critterId === 'unicorn' || critterId === 'narwhal') {
      drawVoxelBox(ctx, cam, wx - 0.05, wy - 0.05, headZ + hh, 0.10, 0.10, 0.26, st.detail);
      if (critterId === 'unicorn') {
        drawVoxelBox(ctx, cam, wx - 0.18, wy - 0.02, headZ + hh, 0.09, 0.09, 0.13, st.main);
        drawVoxelBox(ctx, cam, wx + 0.09, wy - 0.02, headZ + hh, 0.09, 0.09, 0.13, st.main);
      } else {
        drawVoxelBox(ctx, cam, wx + bw * 0.48, wy - 0.10, z + 0.16, 0.12, 0.20, 0.14, st.detail);
      }
    } else if (critterId === 'axolotl') {
      drawVoxelBox(ctx, cam, wx - hw * 0.72, wy - 0.06, headZ + 0.10, 0.14, 0.12, 0.22, st.accent);
      drawVoxelBox(ctx, cam, wx + hw * 0.58, wy - 0.06, headZ + 0.10, 0.14, 0.12, 0.22, st.accent);
    } else if (critterId === 'capybara') {
      drawVoxelBox(ctx, cam, wx - 0.16, wy - hd * 0.62, headZ + 0.06, 0.32, 0.16, 0.16, st.main);
      drawVoxelBox(ctx, cam, wx - 0.08, wy - 0.08, headZ + hh, 0.16, 0.16, 0.13, st.accent);
      drawVoxelBox(ctx, cam, wx - 0.03, wy - 0.03, headZ + hh + 0.12, 0.06, 0.06, 0.06, st.detail);
    } else if (critterId === 'koala' || critterId === 'otter') {
      drawVoxelBox(ctx, cam, wx - 0.24, wy - 0.04, headZ + hh - 0.06, 0.14, 0.12, 0.16, st.main);
      drawVoxelBox(ctx, cam, wx + 0.10, wy - 0.04, headZ + hh - 0.06, 0.14, 0.12, 0.16, st.main);
      drawVoxelBox(ctx, cam, wx - 0.07, wy - hd * 0.58, headZ + 0.10, 0.14, 0.08, 0.12, st.accent);
    } else if (critterId === 'hedgehog') {
      drawVoxelBox(ctx, cam, wx - 0.24, wy + 0.04, z + 0.18, 0.48, 0.24, 0.34, st.accent);
      drawVoxelBox(ctx, cam, wx - 0.06, wy - hd * 0.62, headZ + 0.10, 0.12, 0.10, 0.08, st.detail);
    } else if (critterId === 'flamingo' || critterId === 'phoenix') {
      drawVoxelBox(ctx, cam, wx - 0.09, wy - hd * 0.64, headZ + 0.08, 0.18, 0.16, 0.10, st.accent);
      drawVoxelBox(ctx, cam, wx - 0.08, wy - 0.04, headZ + hh, 0.16, 0.18, 0.16, st.detail);
      drawVoxelBox(ctx, cam, wx + bw * 0.48, wy - 0.12, z + 0.16, 0.14, 0.24, 0.18, st.detail);
    } else if (critterId === 'bee' || critterId === 'butterfly') {
      drawVoxelBox(ctx, cam, wx - bw * 0.65, wy + 0.02, z + 0.24, 0.22, 0.22, 0.16, st.detail);
      drawVoxelBox(ctx, cam, wx + bw * 0.43, wy + 0.02, z + 0.24, 0.22, 0.22, 0.16, st.detail);
      drawVoxelBox(ctx, cam, wx - bw * 0.52, wy - bd * 0.52, z + 0.16, bw * 1.04, bd * 1.04, 0.08, st.accent);
    } else if (critterId === 'redpanda' || critterId === 'tiger') {
      drawVoxelBox(ctx, cam, wx - 0.20, wy - 0.04, headZ + hh, 0.12, 0.10, 0.14, st.main);
      drawVoxelBox(ctx, cam, wx + 0.08, wy - 0.04, headZ + hh, 0.12, 0.10, 0.14, st.main);
      drawVoxelBox(ctx, cam, wx - 0.14, wy - hd * 0.58, headZ + 0.06, 0.28, 0.10, 0.12, st.belly);
      drawVoxelBox(ctx, cam, wx - 0.22, wy - hd * 0.54, headZ + 0.22, 0.44, 0.05, 0.06, st.accent);
    }

    // Crisp cute voxel eyes on front face of head
    var eyeH = blink ? 0.03 : 0.08;
    drawVoxelBox(ctx, cam, wx - 0.15, wy - hd * 0.53, headZ + 0.18, 0.07, 0.04, eyeH, '#2B2D42', { highlightTop: false });
    drawVoxelBox(ctx, cam, wx + 0.08, wy - hd * 0.53, headZ + 0.18, 0.07, 0.04, eyeH, '#2B2D42', { highlightTop: false });

    // Optional cosmetic customizer accessories!
    var acc = a.accessory || 'none';
    if (acc === 'crown') {
      drawVoxelBox(ctx, cam, wx - 0.15, wy - 0.13, headZ + hh + 0.02, 0.30, 0.26, 0.10, '#FFD43B');
      drawVoxelBox(ctx, cam, wx - 0.15, wy - 0.13, headZ + hh + 0.12, 0.08, 0.08, 0.08, '#FFD43B');
      drawVoxelBox(ctx, cam, wx - 0.04, wy - 0.13, headZ + hh + 0.12, 0.08, 0.08, 0.11, '#FF6B6B');
      drawVoxelBox(ctx, cam, wx + 0.07, wy - 0.13, headZ + hh + 0.12, 0.08, 0.08, 0.08, '#FFD43B');
    } else if (acc === 'wizard') {
      drawVoxelBox(ctx, cam, wx - 0.24, wy - 0.20, headZ + hh + 0.01, 0.48, 0.40, 0.06, '#7950F2');
      drawVoxelBox(ctx, cam, wx - 0.14, wy - 0.12, headZ + hh + 0.07, 0.28, 0.24, 0.18, '#5F3DC4');
      drawVoxelBox(ctx, cam, wx - 0.07, wy - 0.06, headZ + hh + 0.25, 0.14, 0.12, 0.14, '#FFD43B');
    } else if (acc === 'sunglasses') {
      drawVoxelBox(ctx, cam, wx - 0.20, wy - hd * 0.57, headZ + 0.16, 0.16, 0.05, 0.11, '#1E1E2E', { highlightTop: false });
      drawVoxelBox(ctx, cam, wx + 0.04, wy - hd * 0.57, headZ + 0.16, 0.16, 0.05, 0.11, '#1E1E2E', { highlightTop: false });
      drawVoxelBox(ctx, cam, wx - 0.04, wy - hd * 0.57, headZ + 0.21, 0.08, 0.04, 0.04, '#FFD43B', { highlightTop: false });
    } else if (acc === 'party') {
      drawVoxelBox(ctx, cam, wx - 0.13, wy - 0.11, headZ + hh + 0.01, 0.26, 0.22, 0.14, '#FF6B9D');
      drawVoxelBox(ctx, cam, wx - 0.08, wy - 0.07, headZ + hh + 0.15, 0.16, 0.14, 0.14, '#4DABF7');
      drawVoxelBox(ctx, cam, wx - 0.05, wy - 0.04, headZ + hh + 0.29, 0.10, 0.08, 0.08, '#FFD43B');
    } else if (acc === 'bowtie') {
      drawVoxelBox(ctx, cam, wx - 0.14, wy - bd * 0.55, z + 0.28, 0.11, 0.06, 0.09, '#FF6B9D');
      drawVoxelBox(ctx, cam, wx + 0.03, wy - bd * 0.55, z + 0.28, 0.11, 0.06, 0.09, '#FF6B9D');
      drawVoxelBox(ctx, cam, wx - 0.03, wy - bd * 0.56, z + 0.30, 0.06, 0.06, 0.05, '#FFD43B');
    } else if (acc === 'flower') {
      drawVoxelBox(ctx, cam, wx - 0.18, wy - 0.14, headZ + hh + 0.01, 0.36, 0.28, 0.07, '#51CF66');
      drawVoxelBox(ctx, cam, wx - 0.14, wy - 0.15, headZ + hh + 0.06, 0.10, 0.10, 0.08, '#FF8FAB');
      drawVoxelBox(ctx, cam, wx + 0.04, wy - 0.15, headZ + hh + 0.06, 0.10, 0.10, 0.08, '#FFD43B');
    } else if (acc === 'halo') {
      drawVoxelBox(ctx, cam, wx - 0.16, wy - 0.14, headZ + hh + 0.14, 0.32, 0.28, 0.06, '#FFE066');
    } else if (acc === 'pirate') {
      drawVoxelBox(ctx, cam, wx - 0.22, wy - 0.18, headZ + hh + 0.01, 0.44, 0.36, 0.14, '#2B2D42');
      drawVoxelBox(ctx, cam, wx - 0.06, wy - 0.19, headZ + hh + 0.05, 0.12, 0.05, 0.08, '#FFFFFF');
    } else if (acc === 'headphones') {
      drawVoxelBox(ctx, cam, wx - 0.20, wy - 0.06, headZ + hh + 0.01, 0.40, 0.12, 0.06, '#4DABF7');
      drawVoxelBox(ctx, cam, wx - hw * 0.62, wy - 0.08, headZ + 0.10, 0.10, 0.16, 0.18, '#FF6B9D');
      drawVoxelBox(ctx, cam, wx + hw * 0.52, wy - 0.08, headZ + 0.10, 0.10, 0.16, 0.18, '#FF6B9D');
    } else if (acc === 'astro') {
      drawVoxelBox(ctx, cam, wx - 0.23, wy - 0.20, headZ + hh + 0.01, 0.46, 0.40, 0.10, '#E9ECEF');
      drawVoxelBox(ctx, cam, wx - 0.16, wy - 0.14, headZ + hh + 0.11, 0.32, 0.28, 0.14, '#74C0FC');
    } else if (acc === 'rainbow') {
      drawVoxelBox(ctx, cam, wx - 0.08, wy - 0.14, headZ + hh + 0.01, 0.16, 0.28, 0.07, '#FF6B6B');
      drawVoxelBox(ctx, cam, wx - 0.06, wy - 0.12, headZ + hh + 0.08, 0.12, 0.24, 0.07, '#FFD43B');
      drawVoxelBox(ctx, cam, wx - 0.04, wy - 0.10, headZ + hh + 0.15, 0.08, 0.20, 0.07, '#4DABF7');
    }

    if (happy) {
      var starPt = project(wx, wy, headZ + hh + 0.42, cam);
      ctx.save();
      ctx.fillStyle = '#FFD43B';
      ctx.font = '900 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✨', starPt.x, starPt.y);
      ctx.restore();
    } else if (oops) {
      var dizzyPt = project(wx, wy, headZ + hh + 0.36, cam);
      ctx.save();
      ctx.fillStyle = '#FF922B';
      ctx.font = '900 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('💫', dizzyPt.x, dizzyPt.y);
      ctx.restore();
    }
  }

  function drawCritterPortrait(canvas, critterId, timeSec, worldId, accessoryId) {
    if (!canvas || typeof canvas.getContext !== 'function') return;
    var w = canvas.width || 180;
    var h = canvas.height || 150;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var t = typeof timeSec === 'number' ? timeSec : 0;
    var theme = getWorldTheme(worldId || 'meadow');
    ctx.clearRect(0, 0, w, h);

    // Subtle sky backdrop gradient
    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, theme.skyTop);
    grad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    var scale = Math.min(w / 180, h / 150) * 0.92;
    var cam = createCamera(0, 0, w * 0.43, h * 0.72, scale);

    // Isometric grassy pedestal
    drawVoxelBox(ctx, cam, -0.58, -0.58, -0.22, 1.16, 1.16, 0.22, {
      top: theme.grassA,
      left: theme.grassSide,
      right: theme.grassRight
    });

    var hopZ = Math.abs(Math.sin(t * 3.1)) * 0.18;
    drawVoxelCritter(ctx, cam, critterId || 'bunny', 0, 0, hopZ, {
      squashX: 1 + (hopZ < 0.03 ? 0.08 : -0.04),
      squashY: 1 + (hopZ < 0.03 ? -0.08 : 0.06),
      time: t,
      blink: Math.sin(t * 1.4) > 0.96,
      accessory: accessoryId || 'none'
    });
  }

  EduGames.Voxel3D = {
    ISO: ISO,
    WORLD_THEMES: WORLD_THEMES,
    CRITTER_STYLES: CRITTER_STYLES,
    getWorldTheme: getWorldTheme,
    makeShadePalette: makeShadePalette,
    createCamera: createCamera,
    project: project,
    drawVoxelBox: drawVoxelBox,
    drawShadowQuad: drawShadowQuad,
    drawVoxelTree: drawVoxelTree,
    drawVoxelFlower: drawVoxelFlower,
    drawVoxelLilyPad: drawVoxelLilyPad,
    drawVoxelLog: drawVoxelLog,
    drawVoxelVehicle: drawVoxelVehicle,
    drawVoxelTrain: drawVoxelTrain,
    drawVoxelCoin: drawVoxelCoin,
    drawVoxelDoorGate: drawVoxelDoorGate,
    drawVoxelCritter: drawVoxelCritter,
    drawCritterPortrait: drawCritterPortrait
  };
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
