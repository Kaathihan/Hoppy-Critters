(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  var PALETTE = {
    skyTop: '#87CEFA',
    skyBottom: '#E6F9FF',
    grassLight: '#8CE99A',
    grassDark: '#69DB7C',
    grassStripe: '#A9F5B5',
    road: '#5C677D',
    roadStripe: '#FFF3BF',
    crosswalk: '#FFFFFF',
    waterLight: '#74C0FC',
    waterDeep: '#4DABF7',
    lilyPad: '#51CF66',
    logWood: '#A97142',
    woodWarm: '#C87D55',
    woodDark: '#8D5524',
    sunGold: '#FFD43B',
    starGold: '#FCC419',
    coralPink: '#FF8787',
    berryPink: '#F06595',
    cheekPink: '#FF9EB5',
    lavender: '#B197FC',
    mint: '#63E6BE',
    peach: '#FFC078',
    cream: '#FFFDF7',
    cardBg: '#FFF9EC',
    ink: '#2B2D42',
    outline: '#3D314A',
    critters: {
      bunny: { body: '#FFF5F7', accent: '#FFB3C6', belly: '#FFFFFF', nose: '#FF758F' },
      ducky: { body: '#FFE066', accent: '#FCC419', belly: '#FFF3BF', beak: '#FF922B' },
      foxy: { body: '#FF8C5A', accent: '#FFFDF7', belly: '#FFE8D6', nose: '#2B2D42' },
      dino: { body: '#63E6BE', accent: '#FFD43B', belly: '#C3FAE8', nose: '#2B2D42' },
      unicorn: {
        body: '#F8F0FC',
        accent: '#DA77F2',
        belly: '#FFFFFF',
        horn: '#FFD43B',
        mane: ['#FF8787', '#FFD43B', '#63E6BE', '#74C0FC', '#B197FC']
      }
    }
  };

  function setupHiDPICanvas(canvas, logicalW, logicalH) {
    var w = typeof logicalW === 'number' && logicalW > 0 ? logicalW : 1280;
    var h = typeof logicalH === 'number' && logicalH > 0 ? logicalH : 720;
    if (!canvas || typeof canvas.getContext !== 'function') {
      return null;
    }
    var rawDpr =
      typeof root.devicePixelRatio === 'number' && root.devicePixelRatio > 0
        ? root.devicePixelRatio
        : 1;
    var dpr = Math.min(2.5, Math.max(1, rawDpr));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    if (typeof ctx.setTransform === 'function') {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return {
      ctx: ctx,
      width: w,
      height: h,
      dpr: dpr
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    if (!ctx) return;
    var rad = Math.max(0, Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function ellipsePath(ctx, cx, cy, rx, ry, rot) {
    if (!ctx) return;
    var rotation = rot || 0;
    ctx.beginPath();
    if (typeof ctx.ellipse === 'function') {
      ctx.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), rotation, 0, Math.PI * 2);
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    if (rotation) ctx.rotate(rotation);
    ctx.scale(Math.max(0.1, rx), Math.max(0.1, ry));
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.restore();
  }

  function drawStar(ctx, cx, cy, outerR, innerR, points, fill, stroke, lineWidth) {
    if (!ctx) return;
    var pts = Math.max(4, Math.floor(points || 5));
    var rOut = outerR || 12;
    var rIn = innerR || rOut * 0.45;
    ctx.beginPath();
    for (var i = 0; i < pts * 2; i++) {
      var r = i % 2 === 0 ? rOut : rIn;
      var angle = (i * Math.PI) / pts - Math.PI / 2;
      var px = cx + Math.cos(angle) * r;
      var py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 2;
      ctx.stroke();
    }
  }

  function drawFace(ctx, state, eyeY, eyeSpread, mouthY) {
    var happyTimer = typeof state.happyTimer === 'number' && isFinite(state.happyTimer) ? state.happyTimer : 0;
    var oopsTimer = typeof state.oopsTimer === 'number' && isFinite(state.oopsTimer) ? state.oopsTimer : 0;
    var blinkTimer = typeof state.blinkTimer === 'number' && isFinite(state.blinkTimer) ? state.blinkTimer : 0;

    // Rosy cheeks
    ctx.fillStyle = PALETTE.cheekPink;
    ellipsePath(ctx, -eyeSpread - 4, eyeY + 5, 4.2, 2.6, 0);
    ctx.fill();
    ellipsePath(ctx, eyeSpread + 4, eyeY + 5, 4.2, 2.6, 0);
    ctx.fill();

    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (oopsTimer > 0) {
      // > < squint eyes
      ctx.beginPath();
      ctx.moveTo(-eyeSpread - 3.5, eyeY - 3);
      ctx.lineTo(-eyeSpread + 1.5, eyeY);
      ctx.lineTo(-eyeSpread - 3.5, eyeY + 3);
      ctx.moveTo(eyeSpread + 3.5, eyeY - 3);
      ctx.lineTo(eyeSpread - 1.5, eyeY);
      ctx.lineTo(eyeSpread + 3.5, eyeY + 3);
      ctx.stroke();

      // Tiny 'o' mouth
      ctx.beginPath();
      ctx.arc(0, mouthY + 2, 2.6, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    if (happyTimer > 0) {
      // ^ ^ joyful eyes
      ctx.beginPath();
      ctx.arc(-eyeSpread, eyeY + 1, 3.6, Math.PI, 0, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeSpread, eyeY + 1, 3.6, Math.PI, 0, false);
      ctx.stroke();

      // Big happy smile
      ctx.fillStyle = '#FF758F';
      ctx.beginPath();
      ctx.arc(0, mouthY, 4.5, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      return;
    }

    if (blinkTimer > 0 && blinkTimer < 0.14) {
      // Peaceful blink arcs
      ctx.beginPath();
      ctx.arc(-eyeSpread, eyeY, 3.2, 0.15, Math.PI - 0.15, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeSpread, eyeY, 3.2, 0.15, Math.PI - 0.15, false);
      ctx.stroke();
    } else {
      // Glossy dark eyes + sparkle
      ctx.fillStyle = PALETTE.ink;
      ctx.beginPath();
      ctx.arc(-eyeSpread, eyeY, 3.2, 0, Math.PI * 2);
      ctx.arc(eyeSpread, eyeY, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-eyeSpread - 1, eyeY - 1.1, 1.2, 0, Math.PI * 2);
      ctx.arc(eyeSpread - 1, eyeY - 1.1, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cheerful smile
    ctx.beginPath();
    ctx.arc(0, mouthY - 0.5, 3.8, 0.2, Math.PI - 0.2, false);
    ctx.stroke();
  }

  function drawCritter(ctx, id, x, y, scale, state) {
    if (!ctx) return;
    var critterId = Object.prototype.hasOwnProperty.call(PALETTE.critters, id) ? id : 'bunny';
    var colors = PALETTE.critters[critterId];
    var s = typeof scale === 'number' && isFinite(scale) && scale > 0 ? scale : 1;
    var baseX = typeof x === 'number' && isFinite(x) ? x : 0;
    var baseY = typeof y === 'number' && isFinite(y) ? y : 0;
    var st = state && typeof state === 'object' ? state : {};

    var rawHop = typeof st.hopPhase === 'number' && isFinite(st.hopPhase) ? st.hopPhase : 0;
    var hopPhase = Math.max(0, Math.min(1, rawHop));
    var squashX = typeof st.squashX === 'number' && isFinite(st.squashX) && st.squashX > 0 ? st.squashX : 1;
    var squashY = typeof st.squashY === 'number' && isFinite(st.squashY) && st.squashY > 0 ? st.squashY : 1;
    var facing = st.facing === -1 ? -1 : 1;
    var happyTimer = typeof st.happyTimer === 'number' && isFinite(st.happyTimer) && st.happyTimer > 0 ? st.happyTimer : 0;
    var oopsTimer = typeof st.oopsTimer === 'number' && isFinite(st.oopsTimer) && st.oopsTimer > 0 ? st.oopsTimer : 0;
    var blinkTimer = typeof st.blinkTimer === 'number' && isFinite(st.blinkTimer) && st.blinkTimer > 0 ? st.blinkTimer : 0;

    var hopArc = Math.sin(hopPhase * Math.PI) * 20;
    var wobbleX = oopsTimer > 0 ? Math.sin(oopsTimer * 36) * 4 : 0;
    var drawX = baseX + wobbleX;
    var drawY = baseY - hopArc * s;

    // Ground shadow
    ctx.save();
    var shadowScale = Math.max(0.55, 1 - hopArc / 48);
    ctx.fillStyle = 'rgba(43, 45, 66, 0.22)';
    ellipsePath(ctx, baseX, baseY + 18 * s, 18 * s * shadowScale, 6.5 * s * shadowScale, 0);
    ctx.fill();

    // Happy celebration glow
    if (happyTimer > 0) {
      ctx.fillStyle = 'rgba(255, 212, 59, 0.30)';
      ctx.beginPath();
      ctx.arc(drawX, drawY - 4 * s, 29 * s, 0, Math.PI * 2);
      ctx.fill();
      drawStar(ctx, drawX + 22 * s, drawY - 24 * s, 6 * s, 2.8 * s, 5, PALETTE.sunGold, PALETTE.outline, 1.3);
    }

    ctx.translate(drawX, drawY);
    ctx.scale(facing * squashX * s, squashY * s);
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (critterId === 'bunny') {
      // Tail puff
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-13, 6, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Long bunny ears
      for (var be = -1; be <= 1; be += 2) {
        ctx.fillStyle = colors.body;
        ellipsePath(ctx, be * 7, -23, 5.2, 13, be * 0.12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = colors.accent;
        ellipsePath(ctx, be * 7, -23, 2.6, 8.5, be * 0.12);
        ctx.fill();
      }

      // Body
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, 0, 5, 14, 13, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colors.belly;
      ellipsePath(ctx, 0, 7, 8, 8, 0);
      ctx.fill();

      // Head
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, 0, -8, 15, 13, 0);
      ctx.fill();
      ctx.stroke();

      // Nose
      ctx.fillStyle = colors.nose;
      ellipsePath(ctx, 0, -6.5, 2.5, 1.8, 0);
      ctx.fill();
      drawFace(ctx, st, -9.5, 6.2, -3.5);
    } else if (critterId === 'ducky') {
      // Tuft
      ctx.fillStyle = colors.accent;
      ellipsePath(ctx, -1, -22, 4, 6, -0.25);
      ctx.fill();
      ctx.stroke();

      // Body + wing
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, 0, 5, 15, 12.5, 0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colors.accent;
      ellipsePath(ctx, -10, 5, 6.5, 8.5, 0.2);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, 0, -8, 14, 12.5, 0);
      ctx.fill();
      ctx.stroke();

      drawFace(ctx, st, -10, 6, -3.2);

      // Cute orange beak
      ctx.fillStyle = colors.beak;
      ellipsePath(ctx, 2, -5, 5.5, 3.2, 0);
      ctx.fill();
      ctx.stroke();
    } else if (critterId === 'foxy') {
      // Bushy tail
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, -15, 5, 10, 6.5, -0.35);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colors.accent;
      ellipsePath(ctx, -20, 3, 4.5, 4, -0.35);
      ctx.fill();

      // Pointy fox ears
      for (var fe = -1; fe <= 1; fe += 2) {
        ctx.fillStyle = colors.body;
        ctx.beginPath();
        ctx.moveTo(fe * 4, -17);
        ctx.lineTo(fe * 13, -27);
        ctx.lineTo(fe * 13, -11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Body
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, 0, 5, 14, 12.5, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colors.belly;
      ellipsePath(ctx, 0, 7, 8, 8, 0);
      ctx.fill();

      // Head + white cheek fur
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, 0, -8, 15, 12.5, 0);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = colors.accent;
      ellipsePath(ctx, -7, -4.5, 6, 4.2, 0.2);
      ctx.fill();
      ellipsePath(ctx, 7, -4.5, 6, 4.2, -0.2);
      ctx.fill();

      ctx.fillStyle = colors.nose;
      ctx.beginPath();
      ctx.arc(0, -6, 2.3, 0, Math.PI * 2);
      ctx.fill();
      drawFace(ctx, st, -10, 6.5, -3.2);
    } else if (critterId === 'dino') {
      // Tail + golden back spikes
      ctx.fillStyle = colors.accent;
      for (var sp = 0; sp < 3; sp++) {
        ctx.beginPath();
        ctx.moveTo(-12 - sp * 1.5, -6 + sp * 6);
        ctx.lineTo(-19 - sp * 1.5, -3 + sp * 6);
        ctx.lineTo(-11 - sp * 1.5, 0 + sp * 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = colors.body;
      ellipsePath(ctx, -12, 9, 8, 5, -0.2);
      ctx.fill();
      ctx.stroke();

      // Body + belly
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, 0, 5, 14.5, 13, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colors.belly;
      ellipsePath(ctx, 2, 7, 8.5, 8, 0);
      ctx.fill();

      // Head
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, 1, -9, 14.5, 12.5, 0);
      ctx.fill();
      ctx.stroke();

      drawFace(ctx, st, -10.5, 6.2, -3.5);
    } else {
      // Unicorn
      // Rainbow tail
      var maneColors = colors.mane;
      for (var tc = 0; tc < 3; tc++) {
        ctx.fillStyle = maneColors[tc];
        ellipsePath(ctx, -15 - tc * 1.5, 5 + tc * 2, 5.5, 3, -0.3);
        ctx.fill();
      }

      // Ears
      for (var ue = -1; ue <= 1; ue += 2) {
        ctx.fillStyle = colors.body;
        ctx.beginPath();
        ctx.moveTo(ue * 5, -17);
        ctx.lineTo(ue * 11, -25);
        ctx.lineTo(ue * 12, -13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Rainbow mane tuft
      for (var mc = 0; mc < 3; mc++) {
        ctx.fillStyle = maneColors[mc];
        ellipsePath(ctx, -8 - mc * 1.2, -15 + mc * 3.5, 4.5, 2.8, -0.3);
        ctx.fill();
      }

      // Body
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, 0, 5, 14, 12.5, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = colors.accent;
      ellipsePath(ctx, 0, 7, 7, 7, 0);
      ctx.fill();

      // Head
      ctx.fillStyle = colors.body;
      ellipsePath(ctx, 0, -8, 14.5, 12.5, 0);
      ctx.fill();
      ctx.stroke();

      // Golden horn
      ctx.fillStyle = colors.horn;
      ctx.beginPath();
      ctx.moveTo(-3.5, -19);
      ctx.lineTo(0, -31);
      ctx.lineTo(3.5, -19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      drawFace(ctx, st, -9.5, 6.2, -3.5);
    }

    ctx.restore();
  }

  var CONFETTI_COLORS = [
    PALETTE.coralPink,
    PALETTE.sunGold,
    PALETTE.mint,
    PALETTE.waterLight,
    PALETTE.lavender
  ];

  var SPARKLE_COLORS = [
    PALETTE.sunGold,
    PALETTE.mint,
    PALETTE.coralPink,
    '#FFFFFF'
  ];

  function ParticlePool(capacity) {
    var cap = typeof capacity === 'number' && capacity > 0 ? Math.floor(capacity) : 180;
    this.capacity = cap;
    this.pool = new Array(cap);
    for (var i = 0; i < cap; i++) {
      this.pool[i] = {
        active: false,
        type: 'sparkle',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#FFD43B',
        life: 0,
        maxLife: 0.5,
        gravity: 0,
        drag: 0.96,
        rot: 0,
        vrot: 0
      };
    }
  }

  ParticlePool.prototype.spawn = function (opts) {
    var o = opts || {};
    var slot = null;
    var oldestRatio = -1;
    var oldestSlot = this.pool[0];

    for (var i = 0; i < this.capacity; i++) {
      var p = this.pool[i];
      if (!p.active) {
        slot = p;
        break;
      }
      var ratio = p.maxLife > 0 ? p.life / p.maxLife : 1;
      if (ratio > oldestRatio) {
        oldestRatio = ratio;
        oldestSlot = p;
      }
    }

    if (!slot) {
      slot = oldestSlot;
    }
    if (!slot) return null;

    slot.active = true;
    slot.type = o.type || 'sparkle';
    slot.x = o.x || 0;
    slot.y = o.y || 0;
    slot.vx = o.vx || 0;
    slot.vy = o.vy || 0;
    slot.size = o.size || 5;
    slot.color = o.color || PALETTE.sunGold;
    slot.life = 0;
    slot.maxLife = o.maxLife && o.maxLife > 0 ? o.maxLife : 0.5;
    slot.gravity = typeof o.gravity === 'number' ? o.gravity : 0;
    slot.drag = typeof o.drag === 'number' ? o.drag : 0.96;
    slot.rot = o.rot || 0;
    slot.vrot = o.vrot || 0;
    return slot;
  };

  ParticlePool.prototype.emitBurst = function (x, y, type, count, opts) {
    var pType = type || 'sparkle';
    var n = typeof count === 'number' && count > 0 ? Math.floor(count) : 12;
    var extra = opts || {};

    for (var i = 0; i < n; i++) {
      var angle = Math.random() * Math.PI * 2;
      if (pType === 'dust') {
        var dSpeed = 20 + Math.random() * 55;
        this.spawn({
          type: 'dust',
          x: x + (Math.random() - 0.5) * 14,
          y: y + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * dSpeed,
          vy: -10 - Math.random() * 35,
          size: 4 + Math.random() * 5,
          color: extra.color || '#F5E9D3',
          maxLife: 0.35 + Math.random() * 0.2,
          gravity: -12,
          drag: 0.92
        });
      } else if (pType === 'confetti') {
        var cAngle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
        var cSpeed = 140 + Math.random() * 140;
        this.spawn({
          type: 'confetti',
          x: x,
          y: y,
          vx: Math.cos(cAngle) * cSpeed,
          vy: -140 - Math.random() * 140,
          size: 5 + Math.random() * 4,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          maxLife: 0.8 + Math.random() * 0.5,
          gravity: 360,
          drag: 0.985,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 10
        });
      } else if (pType === 'bubble') {
        this.spawn({
          type: 'bubble',
          x: x + (Math.random() - 0.5) * 18,
          y: y + (Math.random() - 0.5) * 12,
          vx: (Math.random() - 0.5) * 45,
          vy: -40 - Math.random() * 50,
          size: 5 + Math.random() * 6,
          color: extra.color || '#A5D8FF',
          maxLife: 0.7 + Math.random() * 0.5,
          gravity: -15,
          drag: 0.98
        });
      } else if (pType === 'star') {
        var sAngle = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
        var sSpeed = 90 + Math.random() * 110;
        this.spawn({
          type: 'star',
          x: x,
          y: y,
          vx: Math.cos(sAngle) * sSpeed,
          vy: -90 - Math.random() * 110,
          size: 6 + Math.random() * 4,
          color: extra.color || PALETTE.sunGold,
          maxLife: 0.55 + Math.random() * 0.35,
          gravity: 200,
          drag: 0.97,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 6
        });
      } else {
        // sparkle default
        var spSpeed = 55 + Math.random() * 115;
        this.spawn({
          type: 'sparkle',
          x: x,
          y: y,
          vx: Math.cos(angle) * spSpeed,
          vy: Math.sin(angle) * spSpeed,
          size: 4 + Math.random() * 4.5,
          color: extra.color || SPARKLE_COLORS[i % SPARKLE_COLORS.length],
          maxLife: 0.4 + Math.random() * 0.3,
          gravity: 40,
          drag: 0.92,
          rot: angle,
          vrot: (Math.random() - 0.5) * 5
        });
      }
    }
  };

  ParticlePool.prototype.update = function (dt) {
    var clampedDt = Math.min(Math.max(dt || 0, 0), 0.05);
    if (clampedDt <= 0) return;
    var dragPow = clampedDt * 60;
    for (var i = 0; i < this.capacity; i++) {
      var p = this.pool[i];
      if (!p.active) continue;
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      var factor = Math.pow(p.drag, dragPow);
      p.vx *= factor;
      p.vy = p.vy * factor + p.gravity * clampedDt;
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.rot += p.vrot * clampedDt;
    }
  };

  ParticlePool.prototype.draw = function (ctx) {
    if (!ctx) return;
    ctx.save();
    for (var i = 0; i < this.capacity; i++) {
      var p = this.pool[i];
      if (!p.active) continue;
      var alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;

      if (p.type === 'dust') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.7 + 0.4 * (p.life / p.maxLife)), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        ctx.restore();
      } else if (p.type === 'bubble') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.32, p.y - p.size * 0.32, Math.max(1.2, p.size * 0.22), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'star') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        drawStar(ctx, 0, 0, p.size, p.size * 0.45, 5, p.color, PALETTE.outline, 1);
        ctx.restore();
      } else {
        // sparkle 4-point diamond
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        drawStar(ctx, 0, 0, p.size, p.size * 0.35, 4, p.color, null, 0);
        ctx.restore();
      }
    }
    ctx.restore();
  };

  ParticlePool.prototype.activeCount = function () {
    var count = 0;
    for (var i = 0; i < this.capacity; i++) {
      if (this.pool[i].active) count += 1;
    }
    return count;
  };

  ParticlePool.prototype.clear = function () {
    for (var i = 0; i < this.capacity; i++) {
      this.pool[i].active = false;
    }
  };

  function drawAppleDot(ctx, cx, cy, r, fill, dimmed, crossed) {
    ctx.save();
    if (dimmed) ctx.globalAlpha = 0.42;
    ctx.fillStyle = fill;
    ctx.strokeStyle = PALETTE.outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Little leaf
    ctx.fillStyle = PALETTE.grassDark;
    ellipsePath(ctx, cx + r * 0.2, cy - r * 0.95, r * 0.34, r * 0.18, -0.4);
    ctx.fill();

    if (crossed) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#E03131';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.7, cy - r * 0.7);
      ctx.lineTo(cx + r * 0.7, cy + r * 0.7);
      ctx.moveTo(cx + r * 0.7, cy - r * 0.7);
      ctx.lineTo(cx - r * 0.7, cy + r * 0.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTenFrameGrid(ctx, gx, gy, cellSize, gap, filledA, filledB, crossedFromEnd, dashedEmptyCount) {
    for (var idx = 0; idx < 10; idx++) {
      var col = idx % 5;
      var row = Math.floor(idx / 5);
      var cx = gx + col * (cellSize + gap);
      var cy = gy + row * (cellSize + gap);

      roundRectPath(ctx, cx, cy, cellSize, cellSize, 6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#D0BFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      var centerX = cx + cellSize / 2;
      var centerY = cy + cellSize / 2;
      var dotR = cellSize * 0.34;

      if (idx < filledA) {
        var isCrossed = crossedFromEnd > 0 && idx >= filledA - crossedFromEnd;
        ctx.save();
        if (isCrossed) ctx.globalAlpha = 0.4;
        ctx.fillStyle = PALETTE.coralPink;
        ctx.strokeStyle = PALETTE.outline;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(centerX, centerY, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (isCrossed) {
          ctx.strokeStyle = '#E03131';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(centerX - dotR * 0.7, centerY - dotR * 0.7);
          ctx.lineTo(centerX + dotR * 0.7, centerY + dotR * 0.7);
          ctx.moveTo(centerX + dotR * 0.7, centerY - dotR * 0.7);
          ctx.lineTo(centerX - dotR * 0.7, centerY + dotR * 0.7);
          ctx.stroke();
        }
      } else if (idx < filledA + filledB) {
        ctx.fillStyle = PALETTE.sunGold;
        ctx.strokeStyle = PALETTE.outline;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(centerX, centerY, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (idx < filledA + dashedEmptyCount) {
        ctx.save();
        if (typeof ctx.setLineDash === 'function') ctx.setLineDash([3, 3]);
        ctx.strokeStyle = PALETTE.lavender;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(centerX, centerY, dotR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawVisualHelper(ctx, visual, x, y, w, h) {
    if (!ctx || !visual || visual.type === 'none') return;

    var cardW = Math.max(80, w || 260);
    var cardH = Math.max(50, h || 96);

    ctx.save();
    roundRectPath(ctx, x, y, cardW, cardH, 14);
    ctx.fillStyle = PALETTE.cardBg;
    ctx.fill();
    ctx.strokeStyle = PALETTE.sunGold;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    var left = Math.max(0, Math.floor(visual.leftCount || 0));
    var right = Math.max(0, Math.floor(visual.rightCount || 0));
    var op = visual.op || '+';

    if (visual.type === 'dots') {
      if (op === '-') {
        var totalSub = Math.min(20, left);
        var colsSub = Math.min(5, Math.max(1, totalSub));
        var rowsSub = Math.ceil(totalSub / 5);
        var rSub = Math.min(11, (cardH - 18) / (rowsSub * 2.5), (cardW - 28) / (colsSub * 2.6));
        var spacingSub = rSub * 2.45;
        var startXSub = x + cardW / 2 - ((colsSub - 1) * spacingSub) / 2;
        var startYSub = y + cardH / 2 - ((rowsSub - 1) * spacingSub) / 2;
        for (var sIdx = 0; sIdx < totalSub; sIdx++) {
          var sCol = sIdx % 5;
          var sRow = Math.floor(sIdx / 5);
          var crossed = sIdx >= totalSub - right;
          drawAppleDot(
            ctx,
            startXSub + sCol * spacingSub,
            startYSub + sRow * spacingSub,
            rSub,
            PALETTE.coralPink,
            crossed,
            crossed
          );
        }
      } else {
        // '+' dots: left coral apples, '+' badge, right sunny oranges
        var halfW = (cardW - 44) / 2;
        var maxSide = Math.max(1, left, right);
        var colsSide = Math.min(5, maxSide);
        var rowsL = Math.max(1, Math.ceil(left / 5));
        var rowsR = Math.max(1, Math.ceil(right / 5));
        var rAdd = Math.min(
          10.5,
          (cardH - 18) / (Math.max(rowsL, rowsR) * 2.5),
          halfW / (Math.max(1, colsSide) * 2.5)
        );
        var stepAdd = rAdd * 2.4;

        var lxCenter = x + 12 + halfW / 2;
        var lyCenter = y + cardH / 2;
        var lCols = Math.min(5, Math.max(1, left));
        for (var li = 0; li < left; li++) {
          var lc = li % 5;
          var lr = Math.floor(li / 5);
          var lx = lxCenter + (lc - (lCols - 1) / 2) * stepAdd;
          var ly = lyCenter + (lr - (rowsL - 1) / 2) * stepAdd;
          drawAppleDot(ctx, lx, ly, rAdd, PALETTE.coralPink, false, false);
        }

        // '+' badge
        ctx.fillStyle = PALETTE.ink;
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('+', x + cardW / 2, y + cardH / 2);

        var rxCenter = x + cardW - 12 - halfW / 2;
        var rCols = Math.min(5, Math.max(1, right));
        for (var ri = 0; ri < right; ri++) {
          var rc = ri % 5;
          var rr = Math.floor(ri / 5);
          var rx = rxCenter + (rc - (rCols - 1) / 2) * stepAdd;
          var ry = lyCenter + (rr - (rowsR - 1) / 2) * stepAdd;
          drawAppleDot(ctx, rx, ry, rAdd, PALETTE.sunGold, false, false);
        }
      }
    } else if (visual.type === 'tenframe') {
      var totalCount =
        op === 'missing_add'
          ? Math.max(left, visual.total || left + right)
          : op === '-'
            ? left
            : left + right;
      var numFrames = totalCount > 10 ? 2 : 1;
      var gap = 4;
      var frameGap = 14;
      var availW = cardW - 24 - (numFrames === 2 ? frameGap : 0);
      var cellSize = Math.min(
        (cardH - 20 - gap) / 2,
        (availW / numFrames - gap * 4) / 5
      );
      var frameW = cellSize * 5 + gap * 4;
      var frameH = cellSize * 2 + gap;
      var totalFramesW = frameW * numFrames + (numFrames === 2 ? frameGap : 0);
      var fx0 = x + (cardW - totalFramesW) / 2;
      var fy0 = y + (cardH - frameH) / 2;

      if (op === 'missing_add') {
        var needed = Math.max(0, totalCount - left);
        var f1A = Math.min(10, left);
        var f1Dash = Math.min(10 - f1A, needed);
        drawTenFrameGrid(ctx, fx0, fy0, cellSize, gap, f1A, 0, 0, f1Dash);
        if (numFrames === 2) {
          var f2A = Math.max(0, left - 10);
          var f2Dash = Math.max(0, needed - f1Dash);
          drawTenFrameGrid(ctx, fx0 + frameW + frameGap, fy0, cellSize, gap, f2A, 0, 0, f2Dash);
        }
      } else if (op === '-') {
        var sub1A = Math.min(10, left);
        var sub2A = Math.max(0, left - 10);
        var cross2 = Math.min(sub2A, right);
        var cross1 = Math.max(0, right - cross2);
        drawTenFrameGrid(ctx, fx0, fy0, cellSize, gap, sub1A, 0, cross1, 0);
        if (numFrames === 2) {
          drawTenFrameGrid(ctx, fx0 + frameW + frameGap, fy0, cellSize, gap, sub2A, 0, cross2, 0);
        }
      } else {
        var add1A = Math.min(10, left);
        var add1B = Math.min(10 - add1A, right);
        drawTenFrameGrid(ctx, fx0, fy0, cellSize, gap, add1A, add1B, 0, 0);
        if (numFrames === 2) {
          var add2A = Math.max(0, left - 10);
          var add2B = Math.max(0, right - add1B);
          drawTenFrameGrid(ctx, fx0 + frameW + frameGap, fy0, cellSize, gap, add2A, add2B, 0, 0);
        }
      }
    } else if (visual.type === 'groups') {
      if (op === 'place_value') {
        // Draw left = tens rods, right = ones cubes
        var tensCount = Math.min(9, left);
        var onesCount = Math.min(9, right);
        var rodW = Math.min(14, (cardW * 0.55) / Math.max(1, tensCount + 1));
        var rodH = Math.min(cardH - 22, 64);
        var rodStartX = x + 16;
        var rodY = y + (cardH - rodH) / 2;
        for (var ti = 0; ti < tensCount; ti++) {
          var rx = rodStartX + ti * (rodW + 4);
          roundRectPath(ctx, rx, rodY, rodW, rodH, 3);
          ctx.fillStyle = PALETTE.sunGold;
          ctx.fill();
          ctx.strokeStyle = PALETTE.outline;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        var oneStartX = x + cardW * 0.62;
        var oneSize = Math.min(11, (cardH - 24) / 3.2);
        for (var oi = 0; oi < onesCount; oi++) {
          var oc = oi % 3;
          var or = Math.floor(oi / 3);
          roundRectPath(ctx, oneStartX + oc * (oneSize + 4), rodY + or * (oneSize + 4), oneSize, oneSize, 3);
          ctx.fillStyle = PALETTE.coralPink;
          ctx.fill();
          ctx.strokeStyle = PALETTE.outline;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      } else {
        // Equal groups: left trays, each with right berries
        var trays = Math.min(6, Math.max(1, left));
        var perTray = Math.min(8, Math.max(1, right));
        var trayGap = 8;
        var trayW = (cardW - 24 - (trays - 1) * trayGap) / trays;
        var trayH = cardH - 20;
        var tCols = Math.min(3, perTray);
        var tRows = Math.ceil(perTray / tCols);
        var dotRadius = Math.min(6.5, (trayW - 10) / (tCols * 2.4), (trayH - 10) / (tRows * 2.4));

        for (var gi = 0; gi < trays; gi++) {
          var tx = x + 12 + gi * (trayW + trayGap);
          var ty = y + 10;
          roundRectPath(ctx, tx, ty, trayW, trayH, 10);
          ctx.fillStyle = '#FFF0F6';
          ctx.fill();
          ctx.strokeStyle = PALETTE.berryPink;
          ctx.lineWidth = 1.6;
          ctx.stroke();

          for (var di = 0; di < perTray; di++) {
            var dc = di % tCols;
            var dr = Math.floor(di / tCols);
            var dcx = tx + trayW / 2 + (dc - (tCols - 1) / 2) * (dotRadius * 2.3);
            var dcy = ty + trayH / 2 + (dr - (tRows - 1) / 2) * (dotRadius * 2.3);
            ctx.fillStyle = PALETTE.berryPink;
            ctx.beginPath();
            ctx.arc(dcx, dcy, dotRadius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    ctx.restore();
  }

  EduGames.Renderer = {
    PALETTE: PALETTE,
    setupHiDPICanvas: setupHiDPICanvas,
    roundRectPath: roundRectPath,
    ellipsePath: ellipsePath,
    drawStar: drawStar,
    drawCritter: drawCritter,
    ParticlePool: ParticlePool,
    drawVisualHelper: drawVisualHelper
  };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
