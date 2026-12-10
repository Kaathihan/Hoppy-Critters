(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  var TIERS = [
    {
      tier: 0,
      name: 'Count & Match',
      gradeLabel: 'Level 0 (K / Pre-Add)',
      description: 'Count 1–7 cute fruits and gems with tap-to-count voice',
      visualDefault: 'tap_count'
    },
    {
      tier: 1,
      name: 'Little Sums',
      gradeLabel: 'Level 1 (Early G1)',
      description: 'Visual adding within 5 with tap-to-count baskets',
      visualDefault: 'tap_add'
    },
    {
      tier: 2,
      name: 'Cookie Take-Away',
      gradeLabel: 'Level 2 (Early G1)',
      description: 'Visual cookie take-away within 5 & sums within 7',
      visualDefault: 'tap_sub'
    },
    {
      tier: 3,
      name: 'Hopper',
      gradeLabel: 'Level 3 (Mid G1)',
      description: 'Add and subtract within 10 with visual counters',
      visualDefault: 'tap_add'
    },
    {
      tier: 4,
      name: 'Runner',
      gradeLabel: 'Level 4 (Core G1)',
      description: 'Mixed add & subtract within 10 plus doubles',
      visualDefault: 'tenframe'
    },
    {
      tier: 5,
      name: 'Explorer',
      gradeLabel: 'Level 5 (Solid G1)',
      description: 'Add within 20 and near-doubles with ten-frames',
      visualDefault: 'tenframe'
    },
    {
      tier: 6,
      name: 'Champion',
      gradeLabel: 'Level 6 (Late G1)',
      description: 'Subtract within 20 and solve missing addends',
      visualDefault: 'tenframe'
    },
    {
      tier: 7,
      name: 'Rocket',
      gradeLabel: 'Level 7 (G1 → G2)',
      description: 'Place value, skip-counting, and 2-digit ± 1-digit',
      visualDefault: 'groups'
    },
    {
      tier: 8,
      name: 'Trailblazer',
      gradeLabel: 'Level 8 (G2 Bridge)',
      description: '2-digit ± with regrouping and equal groups',
      visualDefault: 'groups'
    }
  ];

  var ITEM_KINDS = ['berry', 'apple', 'star', 'gem'];
  var questionCounter = 0;

  function nextId(prefix) {
    questionCounter += 1;
    return prefix + '_' + questionCounter;
  }

  function clampTier(tier) {
    var n = Number(tier);
    if (!isFinite(n)) return 0;
    var t = Math.floor(n);
    if (t < 0) return 0;
    if (t > 8) return 8;
    return t;
  }

  function getTierInfo(tier) {
    return TIERS[clampTier(tier)];
  }

  function randInt(min, max, rng) {
    var lo = Math.ceil(min);
    var hi = Math.floor(max);
    if (hi <= lo) return lo;
    return lo + Math.floor(rng() * (hi - lo + 1));
  }

  function shuffleArray(arr, rng) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildChoices(answer, minAllowed, maxAllowed, preferredOffsets, rng) {
    var ans = Math.floor(answer);
    var minVal = Math.max(0, Math.min(ans, Math.floor(minAllowed)));
    var maxVal = Math.max(ans, Math.floor(maxAllowed));
    if (maxVal - minVal < 2) {
      maxVal = minVal + 2;
    }
    var picked = [ans];
    var seen = Object.create(null);
    seen[ans] = true;

    var offsets =
      Array.isArray(preferredOffsets) && preferredOffsets.length > 0
        ? shuffleArray(preferredOffsets, rng)
        : shuffleArray([1, -1, 2, -2, 10, -10, 3, -3], rng);

    for (var i = 0; i < offsets.length && picked.length < 3; i++) {
      var candidate = ans + offsets[i];
      if (candidate >= minVal && candidate <= maxVal && !seen[candidate]) {
        seen[candidate] = true;
        picked.push(candidate);
      }
    }

    var delta = 1;
    while (picked.length < 3) {
      var up = ans + delta;
      if (up >= minVal && up <= maxVal && !seen[up]) {
        seen[up] = true;
        picked.push(up);
      }
      if (picked.length >= 3) break;
      var down = ans - delta;
      if (down >= minVal && down <= maxVal && !seen[down]) {
        seen[down] = true;
        picked.push(down);
      }
      delta += 1;
      if (delta > 200) break;
    }

    return shuffleArray(picked, rng);
  }

  function cloneVisual(v) {
    if (!v || typeof v !== 'object') {
      return { type: 'none', itemKind: 'apple', leftCount: 0, rightCount: 0, op: '+', total: 0 };
    }
    return {
      type: typeof v.type === 'string' ? v.type : 'none',
      itemKind: typeof v.itemKind === 'string' ? v.itemKind : 'apple',
      leftCount: typeof v.leftCount === 'number' ? v.leftCount : 0,
      rightCount: typeof v.rightCount === 'number' ? v.rightCount : 0,
      op: typeof v.op === 'string' ? v.op : '+',
      total: typeof v.total === 'number' ? v.total : 0
    };
  }

  var lastStoryByOp = Object.create(null);

  function pickNonRepeating(list, opKey, rng) {
    var r = typeof rng === 'function' ? rng : Math.random;
    if (!list || list.length === 0) return null;
    if (list.length === 1) return list[0];
    var prev = lastStoryByOp[opKey];
    var candidates = [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== prev) candidates.push(list[i]);
    }
    var pool = candidates.length > 0 ? candidates : list;
    var chosen = pool[Math.floor(r() * pool.length) % pool.length];
    lastStoryByOp[opKey] = chosen.id;
    return chosen;
  }

  function pickStoryTheme(tier, op, rng) {
    var r = typeof rng === 'function' ? rng : Math.random;
    if (op === 'count') {
      var countThemes = [
        { id: 'gem', itemKind: 'gem', icon: '💎', clip: 'story_count_gem', text: 'Ooh, shiny treasure! How many gems are in the chest?' },
        { id: 'potion', itemKind: 'potion', icon: '🧪', clip: 'story_count_potion', text: 'Ooh, magic potions! How many glowing potions do we have?' },
        { id: 'feed', itemKind: 'cookie', icon: '🍪', clip: 'story_count_feed', text: 'A cute little critter found yummy snacks! How many are there?' },
        { id: 'star', itemKind: 'star', icon: '⭐', clip: 'story_count_star', text: 'Look at the glowing stars! How many stars do you see?' }
      ];
      return pickNonRepeating(countThemes, 'count', r);
    }
    if (op === '+') {
      var addThemes = [
        { id: 'potion', itemKind: 'potion', icon: '🧪', clip1: 'story_potion_add_1', connector: 'and_more', textPrefix: "Let's brew a magic potion! Put in " },
        { id: 'treasure', itemKind: 'coin', icon: '🪙', clip1: 'story_treasure_add_1', connector: 'plus', textPrefix: 'Ooh, a treasure chest! You found ' },
        { id: 'feed', itemKind: 'berry', icon: '🍓', clip1: 'story_feed_add_1', connector: 'and_more', textPrefix: 'Snack time for our furry friend! We have ' },
        { id: 'garden', itemKind: 'berry', icon: '🌸', clip1: 'story_garden_add_1', connector: 'and_more', textPrefix: "Let's plant pretty flowers in the garden! Put in " }
      ];
      var chosenAdd = pickNonRepeating(addThemes, '+', r);
      if (chosenAdd) {
        var useAlt = r() < 0.5;
        chosenAdd.endClip = useAlt ? 'story_total_now' : 'story_altogether';
        chosenAdd.endText = useAlt ? '! How many do we have now?' : '! How many altogether?';
      }
      return chosenAdd;
    }
    if (op === '-') {
      var subThemes = [
        { id: 'lock', itemKind: 'coin', icon: '🔐', clip1: 'story_lock_sub_1', clip2: 'story_lock_sub_2', text1: 'Uh oh, the magic door is locked! You have ', text2: ' and the lock needs ' },
        { id: 'feed', itemKind: 'cookie', icon: '🐻', clip1: 'story_feed_sub_1', clip2: 'story_feed_sub_2', text1: 'A sleepy bear wants a snack! You have ', text2: ' and share ' },
        { id: 'potion', itemKind: 'potion', icon: '🧙', clip1: 'story_potion_sub_1', clip2: 'story_potion_sub_2', text1: 'Time for a magic spell! You have ', text2: ' and pour ' },
        { id: 'dragon', itemKind: 'cookie', icon: '🐉', clip1: 'story_dragon_sub_1', clip2: 'story_feed_sub_2', text1: 'A friendly baby dragon wants snacks! You have ', text2: ' and share ' }
      ];
      var chosenSub = pickNonRepeating(subThemes, '-', r);
      if (chosenSub) {
        var useStill = r() < 0.5;
        chosenSub.endClip = useStill ? 'story_still_left' : 'how_many_left';
        chosenSub.endText = useStill ? '! How many do you still have?' : '! How many are left?';
      }
      return chosenSub;
    }
    return null;
  }

  function numberClips(n) {
    var num = Math.floor(Number(n));
    if (!isFinite(num) || num < 0 || num > 99) return null;
    if (num <= 20) return ['num_' + num];
    var tens = Math.floor(num / 10) * 10;
    var ones = num % 10;
    return ones === 0 ? ['num_' + tens] : ['num_' + tens, 'num_' + ones];
  }

  function buildVoiceInfo(tier, op, a, b, answer, prompt, storyTheme) {
    var aClips = numberClips(a);
    var bClips = numberClips(b);
    if (op === 'count') {
      if (storyTheme && storyTheme.clip) {
        return {
          voiceClips: [storyTheme.clip],
          spokenPrompt: storyTheme.text
        };
      }
      return {
        voiceClips: ['count_items'],
        spokenPrompt: 'Tap each one to count! How many are there?'
      };
    }
    if (op === '+' && aClips && bClips) {
      if (storyTheme && storyTheme.clip1) {
        var joinWord = storyTheme.connector === 'plus' ? ' plus ' : ' and ';
        return {
          voiceClips: [storyTheme.clip1].concat(aClips, [storyTheme.connector], bClips, [storyTheme.endClip || 'story_altogether']),
          spokenPrompt: storyTheme.textPrefix + a + joinWord + b + (storyTheme.endText || '! How many altogether?')
        };
      }
      return {
        voiceClips: aClips.concat(['plus'], bClips, ['how_many_total']),
        spokenPrompt: a + ' plus ' + b + '! How many altogether?'
      };
    }
    if (op === '-' && aClips && bClips) {
      if (storyTheme && storyTheme.clip1) {
        return {
          voiceClips: [storyTheme.clip1].concat(aClips, [storyTheme.clip2], bClips, [storyTheme.endClip || 'how_many_left']),
          spokenPrompt: storyTheme.text1 + a + storyTheme.text2 + b + (storyTheme.endText || '! How many are left?')
        };
      }
      if (tier <= 3 && a <= 10) {
        return {
          voiceClips: aClips.concat(['cookies_start'], bClips, ['got_eaten_left']),
          spokenPrompt: a + ' cookies! ' + b + ' got eaten! How many are left?'
        };
      }
      return {
        voiceClips: aClips.concat(['minus'], bClips, ['how_many_left']),
        spokenPrompt: a + ' take away ' + b + '! How many are left?'
      };
    }
    if (op === 'missing_add' && aClips && bClips) {
      return {
        voiceClips: aClips.concat(['missing_add_1'], bClips),
        spokenPrompt: a + ' plus what makes ' + b + '?'
      };
    }
    if (op === 'place_value') {
      var tensDigit = Math.floor(a / 10);
      var tClips = numberClips(tensDigit);
      if (tClips && bClips) {
        return {
          voiceClips: tClips.concat(['place_value_1'], bClips, ['place_value_2']),
          spokenPrompt: tensDigit + ' tens and ' + b + ' ones! What number is that?'
        };
      }
    }
    if (op === 'groups' && aClips && bClips) {
      return {
        voiceClips: aClips.concat(['groups_1'], bClips, ['groups_2']),
        spokenPrompt: a + ' baskets with ' + b + ' berries in each! How many altogether?'
      };
    }
    if (op === 'skip') {
      return {
        voiceClips: ['skip_next'],
        spokenPrompt: 'Count the pattern! What number comes next?'
      };
    }
    return {
      voiceClips: [],
      spokenPrompt: String(prompt || '').replace(/[?=]/g, '').trim()
    };
  }

  function inferVisualFromReviewItem(item) {
    var tier = clampTier(item.tier);
    var a = typeof item.a === 'number' ? item.a : 0;
    var b = typeof item.b === 'number' ? item.b : 0;
    var op = item.op || '+';
    if (op === 'count') {
      return {
        type: 'tap_count',
        itemKind: 'berry',
        leftCount: a || Number(item.answer || 1),
        rightCount: 0,
        op: 'count',
        total: Number(item.answer || a || 1)
      };
    }
    if (op === 'missing_add') {
      var total = typeof item.b === 'number' && item.b > a ? item.b : a + Number(item.answer || 0);
      return {
        type: 'tenframe',
        itemKind: 'apple',
        leftCount: a,
        rightCount: Number(item.answer || 0),
        op: 'missing_add',
        total: total
      };
    }
    if (op === 'groups' || op === 'place_value') {
      return {
        type: 'groups',
        itemKind: 'berry',
        leftCount: op === 'place_value' ? Math.floor(a / 10) : a,
        rightCount: b,
        op: op,
        total: Number(item.answer || 0)
      };
    }
    if (tier <= 3 && op === '+') {
      return {
        type: 'tap_add',
        itemKind: 'apple',
        leftCount: a,
        rightCount: b,
        op: '+',
        total: a + b
      };
    }
    if (tier <= 3 && op === '-') {
      return {
        type: 'tap_sub',
        itemKind: 'cookie',
        leftCount: a,
        rightCount: b,
        op: '-',
        total: a
      };
    }
    if (tier <= 6 && (op === '+' || op === '-')) {
      return {
        type: 'tenframe',
        itemKind: 'apple',
        leftCount: a,
        rightCount: b,
        op: op,
        total: op === '+' ? a + b : a
      };
    }
    return { type: 'none', itemKind: 'apple', leftCount: a, rightCount: b, op: op, total: Number(item.answer || 0) };
  }

  function generateFreshMathQuestion(tier, rng) {
    var t = clampTier(tier);
    var a, b, answer, op, prompt, visual, hintText, minChoice, maxChoice, offsets;
    var kind = ITEM_KINDS[randInt(0, ITEM_KINDS.length - 1, rng)];

    if (t === 0) {
      a = randInt(1, 6, rng);
      b = 0;
      answer = a;
      op = 'count';
      prompt = 'Count! (' + a + ')';
      visual = { type: 'tap_count', itemKind: kind, leftCount: a, rightCount: 0, op: 'count', total: a };
      hintText = 'Tap each one out loud: 1, 2, 3...';
      minChoice = 1;
      maxChoice = 8;
      offsets = [1, -1, 2, -2, 3];
    } else if (t === 1) {
      if (rng() < 0.22) {
        a = randInt(4, 8, rng);
        b = 0;
        answer = a;
        op = 'count';
        prompt = 'Count! (' + a + ')';
        visual = { type: 'tap_count', itemKind: kind, leftCount: a, rightCount: 0, op: 'count', total: a };
        hintText = 'Tap each one out loud to count!';
        minChoice = 2;
        maxChoice = 10;
        offsets = [1, -1, 2, -2, 3];
      } else {
        a = randInt(1, 4, rng);
        b = randInt(1, 5 - a, rng);
        answer = a + b;
        op = '+';
        prompt = a + ' + ' + b;
        visual = { type: 'tap_add', itemKind: kind, leftCount: a, rightCount: b, op: '+', total: answer };
        hintText = 'Tap each fruit to count them all together!';
        minChoice = 1;
        maxChoice = 6;
        offsets = [1, -1, 2, -2, 3];
      }
    } else if (t === 2) {
      if (rng() < 0.6) {
        a = randInt(2, 5, rng);
        b = randInt(1, a - 1, rng);
        answer = a - b;
        op = '-';
        prompt = a + ' - ' + b;
        visual = { type: 'tap_sub', itemKind: 'cookie', leftCount: a, rightCount: b, op: '-', total: a };
        hintText = 'Watch the critter munch ' + b + ', then tap what is left!';
        minChoice = 0;
        maxChoice = 6;
        offsets = [1, -1, 2, -2, 3];
      } else {
        a = randInt(1, 5, rng);
        b = randInt(1, 7 - a, rng);
        answer = a + b;
        op = '+';
        prompt = a + ' + ' + b;
        visual = { type: 'tap_add', itemKind: kind, leftCount: a, rightCount: b, op: '+', total: answer };
        hintText = 'Tap each one to count all together!';
        minChoice = 1;
        maxChoice = 9;
        offsets = [1, -1, 2, -2, 3];
      }
    } else if (t === 3) {
      if (rng() < 0.52) {
        a = randInt(3, 10, rng);
        b = randInt(1, a - 1, rng);
        answer = a - b;
        op = '-';
        prompt = a + ' - ' + b;
        visual = { type: 'tap_sub', itemKind: 'cookie', leftCount: a, rightCount: b, op: '-', total: a };
        hintText = 'Count the cookies that are left!';
      } else {
        a = randInt(1, 8, rng);
        b = randInt(1, 10 - a, rng);
        answer = a + b;
        op = '+';
        prompt = a + ' + ' + b;
        visual = { type: 'tap_add', itemKind: kind, leftCount: a, rightCount: b, op: '+', total: answer };
        hintText = 'Tap to count from ' + a + ' up to the total!';
      }
      minChoice = 0;
      maxChoice = 12;
      offsets = [1, -1, 2, -2, 3, -3];
    } else if (t === 4) {
      var roll4 = rng();
      if (roll4 < 0.36) {
        a = randInt(1, 6, rng);
        b = a;
        answer = a + b;
        op = '+';
        prompt = a + ' + ' + b + ' = ?';
        visual = { type: 'tenframe', itemKind: 'apple', leftCount: a, rightCount: b, op: '+', total: answer };
        hintText = 'Doubles! ' + a + ' plus ' + a + ' again.';
      } else if (roll4 < 0.70) {
        a = randInt(2, 8, rng);
        b = randInt(1, 10 - a, rng);
        answer = a + b;
        op = '+';
        prompt = a + ' + ' + b + ' = ?';
        visual = { type: 'tenframe', itemKind: 'apple', leftCount: a, rightCount: b, op: '+', total: answer };
        hintText = 'Count the filled spots on the ten-frame!';
      } else {
        a = randInt(3, 10, rng);
        b = randInt(1, a - 1, rng);
        answer = a - b;
        op = '-';
        prompt = a + ' - ' + b + ' = ?';
        visual = { type: 'tenframe', itemKind: 'apple', leftCount: a, rightCount: b, op: '-', total: a };
        hintText = 'Cross out ' + b + ' from ' + a + ' on the ten-frame.';
      }
      minChoice = 0;
      maxChoice = 14;
      offsets = [1, -1, 2, -2, 3, -3];
    } else if (t === 5) {
      var roll5 = rng();
      if (roll5 < 0.25) {
        a = randInt(3, 9, rng);
        b = a + 1;
        answer = a + b;
        op = '+';
        hintText = 'Near double! ' + a + ' + ' + a + ' = ' + 2 * a + ', plus 1 more!';
      } else if (roll5 < 0.85) {
        a = randInt(6, 9, rng);
        var minB = 11 - a;
        b = randInt(minB, Math.min(9, 20 - a), rng);
        answer = a + b;
        op = '+';
        hintText = 'Make 10 first, then add the rest!';
      } else {
        a = randInt(4, 12, rng);
        b = randInt(2, 20 - a, rng);
        answer = a + b;
        op = '+';
        hintText = 'Fill 10, then count the extra counters.';
      }
      prompt = a + ' + ' + b + ' = ?';
      visual = { type: 'tenframe', itemKind: 'apple', leftCount: a, rightCount: b, op: '+', total: answer };
      minChoice = 2;
      maxChoice = 22;
      offsets = [1, -1, 2, -2, 10, -10, 3, -3];
    } else if (t === 6) {
      if (rng() < 0.55) {
        a = randInt(11, 20, rng);
        b = randInt(1, Math.min(9, a - 1), rng);
        answer = a - b;
        op = '-';
        prompt = a + ' - ' + b + ' = ?';
        visual = { type: 'tenframe', itemKind: 'apple', leftCount: a, rightCount: b, op: '-', total: a };
        hintText = 'Cross out ' + b + ' counters starting from ' + a + '.';
      } else {
        var total = randInt(7, 20, rng);
        a = randInt(2, total - 1, rng);
        answer = total - a;
        b = total;
        op = 'missing_add';
        prompt = a + ' + ? = ' + total;
        visual = { type: 'tenframe', itemKind: 'apple', leftCount: a, rightCount: answer, op: 'missing_add', total: total };
        hintText = 'Start at ' + a + ' and count up to ' + total + '!';
      }
      minChoice = 1;
      maxChoice = 20;
      offsets = [1, -1, 2, -2, 10, -10, 3, -3];
    } else if (t === 7) {
      var roll7 = rng();
      if (roll7 < 0.34) {
        var tens = randInt(1, 8, rng);
        var ones = randInt(1, 9, rng);
        a = tens * 10;
        b = ones;
        answer = a + b;
        op = 'place_value';
        prompt = tens + ' tens + ' + ones + ' ones = ?';
        visual = { type: 'groups', itemKind: 'berry', leftCount: tens, rightCount: ones, op: 'place_value', total: answer };
        hintText = tens + ' tens is ' + a + ', plus ' + ones + ' ones!';
      } else if (roll7 < 0.67) {
        var steps = [2, 5, 10];
        var step = steps[randInt(0, steps.length - 1, rng)];
        var start = randInt(1, 5, rng) * step;
        a = start + step * 2;
        b = step;
        answer = start + step * 3;
        op = 'skip';
        prompt = start + ', ' + (start + step) + ', ' + (start + step * 2) + ', ?';
        visual = { type: 'none', itemKind: 'star', leftCount: a, rightCount: b, op: 'skip', total: answer };
        hintText = 'Each jump adds ' + step + '!';
      } else {
        var tDigit = randInt(1, 8, rng);
        if (rng() < 0.55) {
          var u1 = randInt(1, 7, rng);
          a = tDigit * 10 + u1;
          b = randInt(1, 9 - u1, rng);
          answer = a + b;
          op = '+';
          prompt = a + ' + ' + b + ' = ?';
          hintText = 'Add the ones, keep the ' + tDigit + '0!';
        } else {
          var u2 = randInt(2, 9, rng);
          a = tDigit * 10 + u2;
          b = randInt(1, u2, rng);
          answer = a - b;
          op = '-';
          prompt = a + ' - ' + b + ' = ?';
          hintText = 'Subtract the ones, keep the ' + tDigit + '0!';
        }
        visual = { type: 'none', itemKind: 'apple', leftCount: a, rightCount: b, op: op, total: op === '+' ? answer : a };
      }
      minChoice = 2;
      maxChoice = 99;
      offsets = [1, -1, 10, -10, 2, -2, 5, -5];
    } else {
      if (rng() < 0.60) {
        if (rng() < 0.5) {
          var tA = randInt(1, 6, rng);
          var uA = randInt(3, 9, rng);
          a = tA * 10 + uA;
          var tB = randInt(1, Math.max(1, 8 - tA), rng);
          var uB = randInt(10 - uA, 9, rng);
          b = tB * 10 + uB;
          if (a + b > 99) {
            tA = 2;
            a = 20 + uA;
            b = 10 + uB;
          }
          answer = a + b;
          op = '+';
          prompt = a + ' + ' + b + ' = ?';
          hintText = 'Add ones, carry 1 ten to the tens!';
        } else {
          var uTop = randInt(0, 7, rng);
          var uBot = randInt(uTop + 1, 9, rng);
          var tTop = randInt(3, 8, rng);
          var tBot = randInt(1, tTop - 1, rng);
          a = tTop * 10 + uTop;
          b = tBot * 10 + uBot;
          answer = a - b;
          op = '-';
          prompt = a + ' - ' + b + ' = ?';
          hintText = 'Borrow 1 ten, then subtract!';
        }
        visual = { type: 'none', itemKind: 'apple', leftCount: a, rightCount: b, op: op, total: op === '+' ? answer : a };
      } else {
        var g = randInt(2, 5, rng);
        var n = randInt(2, 5, rng);
        a = g;
        b = n;
        answer = g * n;
        op = 'groups';
        prompt = g + ' groups of ' + n + ' = ?';
        visual = { type: 'groups', itemKind: 'berry', leftCount: g, rightCount: n, op: 'groups', total: answer };
        hintText = 'Count ' + g + ' baskets with ' + n + ' berries in each!';
      }
      minChoice = 4;
      maxChoice = 99;
      offsets = [1, -1, 10, -10, 2, -2, 5, -5];
    }

    var key = t + ':' + op + ':' + a + ':' + b;
    var choices = buildChoices(answer, minChoice, maxChoice, offsets, rng);
    var storyTheme = pickStoryTheme(t, op, rng);
    if (storyTheme && storyTheme.itemKind && visual && visual.type !== 'none') {
      visual.itemKind = storyTheme.itemKind;
    }
    var voiceInfo = buildVoiceInfo(t, op, a, b, answer, prompt, storyTheme);

    return {
      id: nextId('q'),
      key: key,
      tier: t,
      op: op,
      prompt: prompt,
      a: a,
      b: b,
      answer: answer,
      choices: choices,
      visual: visual,
      storyIcon: storyTheme ? storyTheme.icon : '',
      hintText: hintText,
      voiceClips: voiceInfo.voiceClips,
      spokenPrompt: voiceInfo.spokenPrompt,
      isReview: false
    };
  }

  function generateQuestion(tier, options) {
    var opts = options && typeof options === 'object' ? options : {};
    var rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    var clampedTier = clampTier(tier);
    var excludeKey = typeof opts.excludeKey === 'string' ? opts.excludeKey : null;

    var reviewQueue = Array.isArray(opts.reviewQueue)
      ? opts.reviewQueue
      : opts.profile && Array.isArray(opts.profile.reviewQueue)
        ? opts.profile.reviewQueue
        : [];

    var eligible = [];
    for (var i = 0; i < reviewQueue.length; i++) {
      var item = reviewQueue[i];
      if (
        item &&
        typeof item.key === 'string' &&
        item.key !== excludeKey &&
        typeof item.answer === 'number' &&
        isFinite(item.answer) &&
        clampTier(item.tier) <= clampedTier + 1
      ) {
        eligible.push(item);
      }
    }

    if (eligible.length > 0 && (opts.forceReview === true || rng() < 0.25)) {
      var rev = eligible[0];
      var ans = Math.floor(rev.answer);
      var revTier = clampTier(rev.tier);
      var revOffsets = revTier <= 4 ? [1, -1, 2, -2, 3, -3] : [1, -1, 2, -2, 10, -10, 3, -3];
      var revMin = rev.op === 'count' ? 1 : 0;
      var revMax =
        revTier <= 4
          ? Math.max(12, ans + 6)
          : ans <= 99
            ? Math.max(12, Math.min(99, ans + 10))
            : Math.max(12, ans + 10);
      var aVal = typeof rev.a === 'number' ? rev.a : 0;
      var bVal = typeof rev.b === 'number' ? rev.b : 0;
      var voiceInfo = buildVoiceInfo(revTier, rev.op || '+', aVal, bVal, ans, rev.prompt);
      return {
        id: nextId('q'),
        key: rev.key,
        tier: revTier,
        op: rev.op || '+',
        prompt: rev.prompt,
        a: aVal,
        b: bVal,
        answer: ans,
        choices: buildChoices(ans, revMin, revMax, revOffsets, rng),
        visual: rev.visual ? cloneVisual(rev.visual) : inferVisualFromReviewItem(rev),
        hintText: rev.hintText || "Let's count together!",
        voiceClips: voiceInfo.voiceClips,
        spokenPrompt: voiceInfo.spokenPrompt,
        isReview: true
      };
    }

    var question = generateFreshMathQuestion(clampedTier, rng);
    for (var attempt = 0; attempt < 6 && excludeKey && question.key === excludeKey; attempt++) {
      question = generateFreshMathQuestion(clampedTier, rng);
    }
    return question;
  }

  var WORD_BANK = {
    band1: [
      { key: 'w:cat', prompt: '🐱 hat · bat · ?', displayItems: ['🐱', 'hat', 'bat', '❓'], answer: 'MAT', distractors: ['DOG', 'SUN'], spokenPrompt: 'Which word rhymes with cat, hat, and bat?', hintText: 'Listen for the AT sound!' },
      { key: 'w:sun', prompt: '☀️ bun · fun · ?', displayItems: ['☀️', 'bun', 'fun', '❓'], answer: 'RUN', distractors: ['CUP', 'BED'], spokenPrompt: 'Which word rhymes with sun, bun, and fun?', hintText: 'Listen for the UN sound!' },
      { key: 'w:pig', prompt: '🐷 P _ _', displayItems: ['🐷', 'P', '❓'], answer: 'PIG', distractors: ['BIG', 'DIG'], spokenPrompt: 'Which word starts with the P sound like pig?', hintText: 'Say puh at the start!' },
      { key: 'w:dog', prompt: '🐶 log · fog · ?', displayItems: ['🐶', 'log', 'fog', '❓'], answer: 'DOG', distractors: ['CAT', 'PEN'], spokenPrompt: 'Which word rhymes with log and fog?', hintText: 'Listen for the OG sound!' },
      { key: 'w:hop', prompt: '🐰 top · mop · ?', displayItems: ['🐰', 'top', 'mop', '❓'], answer: 'HOP', distractors: ['SIT', 'NAP'], spokenPrompt: 'Which word rhymes with top and mop?', hintText: 'Listen for the OP sound!' },
      { key: 'w:red', prompt: '🛏️ bed · fed · ?', displayItems: ['🛏️', 'bed', 'fed', '❓'], answer: 'RED', distractors: ['BLUE', 'BOX'], spokenPrompt: 'Which word rhymes with bed and fed?', hintText: 'Both end with ED!' }
    ],
    band2: [
      { key: 'w:cake', prompt: '🎂 c _ k e', displayItems: ['🎂', 'c _ k e'], answer: 'CAKE', distractors: ['CAT', 'CUP'], spokenPrompt: 'Pick the word cake!', hintText: 'Silent E makes A say its name!' },
      { key: 'w:bike', prompt: '🚲 b _ k e', displayItems: ['🚲', 'b _ k e'], answer: 'BIKE', distractors: ['BIT', 'BAG'], spokenPrompt: 'Pick the word bike!', hintText: 'Long I sounds like eye!' },
      { key: 'w:the', prompt: '⭐ THEY', displayItems: ['⭐', 'TH _ _'], answer: 'THEY', distractors: ['THAY', 'TEHY'], spokenPrompt: 'Pick the word they!', hintText: 'Starts with T-H and ends with E-Y.' },
      { key: 'w:said', prompt: '💬 SAID', displayItems: ['💬', 'S _ _ D'], answer: 'SAID', distractors: ['SED', 'SIAD'], spokenPrompt: 'Pick the word said!', hintText: 'S-A-I-D spells said!' },
      { key: 'w:jump', prompt: '🐸 JUMP', displayItems: ['🐸', 'J _ M P'], answer: 'JUMP', distractors: ['LAMP', 'BUMP'], spokenPrompt: 'Pick the action word jump!', hintText: 'Frogs like to J-U-M-P!' },
      { key: 'w:bone', prompt: '🦴 b _ n e', displayItems: ['🦴', 'b _ n e'], answer: 'BONE', distractors: ['BOX', 'BUN'], spokenPrompt: 'Pick the word bone!', hintText: 'Long O sounds like the letter O!' }
    ],
    band3: [
      { key: 'w:ship', prompt: '🚢 SH _ _', displayItems: ['🚢', 'SH _ _'], answer: 'SHIP', distractors: ['CHIP', 'TRIP'], spokenPrompt: 'Pick the word ship, starting with sh!', hintText: 'S and H together say shhh!' },
      { key: 'w:chin', prompt: '🧀 CH _ _', displayItems: ['🧀', 'CH _ _'], answer: 'CHIP', distractors: ['SHIP', 'SLIP'], spokenPrompt: 'Pick the word chip, starting with ch!', hintText: 'C and H together say ch!' },
      { key: 'w:star', prompt: '🌟 ST _ _', displayItems: ['🌟', 'ST _ _'], answer: 'STAR', distractors: ['CAR', 'JAR'], spokenPrompt: 'Pick the word star!', hintText: 'Blend S and T together: st-ar!' },
      { key: 'w:frog', prompt: '🐸 FR _ _', displayItems: ['🐸', 'FR _ _'], answer: 'FROG', distractors: ['LOG', 'DOG'], spokenPrompt: 'Pick the word frog!', hintText: 'F and R blend together: fr-og!' },
      { key: 'w:whale', prompt: '🐋 WH _ _ _', displayItems: ['🐋', 'WH _ _ _'], answer: 'WHALE', distractors: ['SNAIL', 'TRAIL'], spokenPrompt: 'Pick the word whale!', hintText: 'Look for W-H at the beginning!' },
      { key: 'w:three', prompt: '3️⃣ TH _ _ _', displayItems: ['3️⃣', 'TH _ _ _'], answer: 'THREE', distractors: ['TREE', 'FREE'], spokenPrompt: 'Pick the word three!', hintText: 'T and H together make the th sound.' }
    ],
    band4: [
      { key: 'w:boat', prompt: '⛵ b _ _ t', displayItems: ['⛵', 'b _ _ t'], answer: 'BOAT', distractors: ['BOOT', 'BITE'], spokenPrompt: 'Pick the word boat!', hintText: 'O and A together say long O!' },
      { key: 'w:rain', prompt: '🌧️ r _ _ n', displayItems: ['🌧️', 'r _ _ n'], answer: 'RAIN', distractors: ['RUN', 'RING'], spokenPrompt: 'Pick the word rain!', hintText: 'A and I together say long A!' },
      { key: 'w:sunflower', prompt: '🌻 sun + flower', displayItems: ['🌻', 'sun + flower'], answer: 'SUNFLOWER', distractors: ['SNOWBALL', 'RAINBOW'], spokenPrompt: 'Put sun and flower together! Pick sunflower!', hintText: 'Put both smaller words together!' },
      { key: 'w:night', prompt: '🌙 day ↔ ?', displayItems: ['🌙', 'day ↔ ❓'], answer: 'NIGHT', distractors: ['LIGHT', 'BRIGHT'], spokenPrompt: 'What is the opposite of day?', hintText: 'When the moon comes out!' },
      { key: 'w:leaf', prompt: '🍃 l _ _ f', displayItems: ['🍃', 'l _ _ f'], answer: 'LEAF', distractors: ['LOAF', 'LEFT'], spokenPrompt: 'Pick the word leaf!', hintText: 'E and A together say long E!' },
      { key: 'w:sleep', prompt: '😴 sl _ _ p', displayItems: ['😴', 'sl _ _ p'], answer: 'SLEEP', distractors: ['SLIP', 'SLAP'], spokenPrompt: 'Pick the word sleep!', hintText: 'Double E says ee!' }
    ]
  };

  var TOKEN_POOL = ['🍎', '⭐', '🌸', '🦋', '🍓', '🐸', '🌈', '🎈'];

  function generatePatternQuestion(t, rng) {
    var clampedTier = clampTier(t);
    var useNumeric = clampedTier <= 2 ? rng() < 0.25 : rng() < 0.45;
    var key, prompt, displayItems, answer, choices, hintText, spokenPrompt, voiceClips;

    if (!useNumeric) {
      var tokens = shuffleArray(TOKEN_POOL, rng);
      var a = tokens[0];
      var b = tokens[1];
      var c = tokens[2];
      var d = tokens[3];
      var patternType;
      if (clampedTier <= 2) {
        patternType = rng() < 0.65 ? 'ABAB' : 'AABB';
      } else if (clampedTier <= 5) {
        patternType = rng() < 0.5 ? 'ABC' : 'AAB';
      } else {
        patternType = rng() < 0.5 ? 'ABBC' : 'ABBA';
      }

      if (patternType === 'ABAB') {
        displayItems = [a, b, a, b, a, '❓'];
        answer = b;
        hintText = 'Look at the pattern: first, second, first, second!';
      } else if (patternType === 'AABB') {
        displayItems = [a, a, b, b, a, '❓'];
        answer = a;
        hintText = 'Each picture comes in a pair of two!';
      } else if (patternType === 'ABC') {
        displayItems = [a, b, c, a, b, '❓'];
        answer = c;
        hintText = 'Three pictures repeat in order!';
      } else if (patternType === 'AAB') {
        displayItems = [a, a, b, a, a, '❓'];
        answer = b;
        hintText = 'Two of the first picture, then one of the second!';
      } else if (patternType === 'ABBC') {
        displayItems = [a, b, b, c, a, b, b, '❓'];
        answer = c;
        hintText = 'Look at what comes right after the double middle!';
      } else {
        displayItems = [a, b, b, a, a, b, b, '❓'];
        answer = a;
        hintText = 'Mirror pattern: outer, inner, inner, outer!';
      }

      var wrong1 = answer === a ? b : a;
      var wrong2 = answer === c || wrong1 === c ? d : c;
      choices = shuffleArray([answer, wrong1, wrong2], rng);
      key = 'pat:' + clampedTier + ':' + patternType + ':' + a + ':' + b + ':' + c;
      prompt = 'Pick what comes next!';
      spokenPrompt = 'Pick what comes next to blast off!';
      voiceClips = ['rocket_prompt'];
    } else {
      var step, start, dir;
      if (clampedTier <= 2) {
        step = 1;
        dir = 1;
        start = randInt(1, 5, rng);
      } else if (clampedTier <= 4) {
        var roll = rng();
        if (roll < 0.4) {
          step = 2;
          dir = 1;
          start = randInt(1, 6, rng) * 2;
        } else if (roll < 0.75) {
          step = 5;
          dir = 1;
          start = randInt(1, 4, rng) * 5;
        } else {
          step = 1;
          dir = -1;
          start = randInt(6, 12, rng);
        }
      } else if (clampedTier <= 6) {
        var r2 = rng();
        if (r2 < 0.35) {
          step = 5;
          dir = 1;
          start = randInt(1, 8, rng) * 5;
        } else if (r2 < 0.7) {
          step = 10;
          dir = 1;
          start = randInt(1, 5, rng) * 10;
        } else {
          step = 2;
          dir = -1;
          start = randInt(6, 12, rng) * 2;
        }
      } else {
        var steps78 = [3, 4, 5, 10];
        step = steps78[randInt(0, steps78.length - 1, rng)];
        dir = rng() < 0.3 ? -1 : 1;
        start = dir > 0 ? randInt(2, 15, rng) : randInt(Math.max(25, step * 4 + 2), 65, rng);
      }

      var seq = [start, start + dir * step, start + dir * step * 2, start + dir * step * 3];
      answer = start + dir * step * 4;
      displayItems = [String(seq[0]), String(seq[1]), String(seq[2]), String(seq[3]), '❓'];
      var numChoices = buildChoices(answer, 0, Math.max(20, answer + 15), [step, -step, 1, -1, 2, -2], rng);
      choices = [String(numChoices[0]), String(numChoices[1]), String(numChoices[2])];
      answer = String(answer);
      key = 'pat:num:' + clampedTier + ':' + start + ':' + dir * step;
      prompt = seq.join(' · ') + ' · ❓';
      spokenPrompt = seq.join(', ') + ', what comes next?';
      voiceClips = ['rocket_prompt'];
      hintText = dir > 0 ? 'Add ' + step + ' each step!' : 'Count back by ' + step + ' each step!';
    }

    return {
      id: nextId('pw'),
      key: key,
      tier: clampedTier,
      mode: 'pattern',
      op: 'pattern',
      prompt: prompt,
      displayItems: displayItems,
      answer: answer,
      choices: choices,
      hintText: hintText,
      voiceClips: voiceClips,
      spokenPrompt: spokenPrompt
    };
  }

  function generateWordQuestion(t, rng) {
    var clampedTier = clampTier(t);
    var bandKey =
      clampedTier <= 2 ? 'band1' : clampedTier <= 4 ? 'band2' : clampedTier <= 6 ? 'band3' : 'band4';
    var pool = WORD_BANK[bandKey];
    var picked = pool[randInt(0, pool.length - 1, rng)];
    var choices = shuffleArray([picked.answer, picked.distractors[0], picked.distractors[1]], rng);

    return {
      id: nextId('pw'),
      key: picked.key,
      tier: clampedTier,
      mode: 'word',
      op: 'word',
      prompt: picked.prompt,
      displayItems: picked.displayItems.slice(),
      answer: picked.answer,
      choices: choices,
      hintText: picked.hintText,
      voiceClips: [],
      spokenPrompt: picked.spokenPrompt || picked.prompt
    };
  }

  function generatePatternOrWordQuestion(tier, options) {
    var opts = options && typeof options === 'object' ? options : {};
    var rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    var clampedTier = clampTier(tier);
    var excludeKey = typeof opts.excludeKey === 'string' ? opts.excludeKey : null;

    var mode;
    if (opts.mode === 'pattern' || opts.mode === 'word') {
      mode = opts.mode;
    } else if (clampedTier <= 2) {
      // Non-reader levels default to visual picture & counting patterns
      mode = 'pattern';
    } else {
      mode = rng() < 0.55 ? 'pattern' : 'word';
    }

    var q =
      mode === 'pattern'
        ? generatePatternQuestion(clampedTier, rng)
        : generateWordQuestion(clampedTier, rng);

    for (var attempt = 0; attempt < 6 && excludeKey && q.key === excludeKey; attempt++) {
      q =
        mode === 'pattern'
          ? generatePatternQuestion(clampedTier, rng)
          : generateWordQuestion(clampedTier, rng);
    }
    return q;
  }

  function createPlacementSession() {
    return {
      step: 0,
      maxSteps: 7,
      currentTier: 1,
      history: [],
      done: false,
      recommendedTier: null
    };
  }

  function submitPlacementAnswer(session, isCorrect) {
    if (!session || typeof session !== 'object') {
      return createPlacementSession();
    }
    if (session.done) {
      return session;
    }

    var correct = Boolean(isCorrect);
    session.history.push({
      step: session.step,
      tier: session.currentTier,
      isCorrect: correct
    });
    session.step += 1;

    if (session.step < session.maxSteps) {
      session.currentTier = correct
        ? Math.min(6, session.currentTier + 1)
        : Math.max(0, session.currentTier - 1);
    } else {
      session.done = true;
      var lastEntry = session.history[session.history.length - 1];
      var lastTier = lastEntry ? lastEntry.tier : session.currentTier;
      var trailingTrue = 0;
      for (var i = session.history.length - 1; i >= 0; i--) {
        if (session.history[i].isCorrect) {
          trailingTrue += 1;
        } else {
          break;
        }
      }
      if (correct) {
        session.recommendedTier = trailingTrue >= 2 ? Math.min(6, lastTier + 1) : lastTier;
      } else {
        session.recommendedTier = Math.max(0, lastTier - 1);
      }
      session.currentTier = session.recommendedTier;
    }

    return session;
  }

  function ensureProfileStatsStructure(profile) {
    if (!profile.tierStats || typeof profile.tierStats !== 'object') {
      profile.tierStats = {};
    }
    for (var t = 0; t <= 8; t++) {
      if (!profile.tierStats[t] || typeof profile.tierStats[t] !== 'object') {
        profile.tierStats[t] = {
          attempts: 0,
          correct: 0,
          streak: 0,
          bestStreak: 0,
          recentResults: [],
          consecutiveMisses: 0
        };
      } else {
        if (!Array.isArray(profile.tierStats[t].recentResults)) {
          profile.tierStats[t].recentResults = [];
        }
        if (typeof profile.tierStats[t].consecutiveMisses !== 'number') {
          profile.tierStats[t].consecutiveMisses = 0;
        }
      }
    }
    if (!Array.isArray(profile.reviewQueue)) {
      profile.reviewQueue = [];
    }
    if (typeof profile.totalAttempts !== 'number') profile.totalAttempts = 0;
    if (typeof profile.totalCorrect !== 'number') profile.totalCorrect = 0;
    profile.currentTier = clampTier(profile.currentTier !== undefined ? profile.currentTier : 0);
  }

  function recordAnswer(profile, question, isCorrect) {
    if (!profile || typeof profile !== 'object') {
      throw new Error('recordAnswer requires a profile object');
    }
    ensureProfileStatsStructure(profile);

    var correct = Boolean(isCorrect);
    var activeTier = clampTier(profile.currentTier);
    var qTier =
      question && question.tier !== undefined && question.tier !== null
        ? clampTier(question.tier)
        : activeTier;
    var stats = profile.tierStats[qTier];
    var activeStats = profile.tierStats[activeTier];

    stats.attempts += 1;
    profile.totalAttempts += 1;
    if (correct) {
      stats.correct += 1;
      profile.totalCorrect += 1;
      stats.streak += 1;
      if (stats.streak > stats.bestStreak) {
        stats.bestStreak = stats.streak;
      }
      stats.consecutiveMisses = 0;
    } else {
      stats.streak = 0;
      stats.consecutiveMisses += 1;
    }

    stats.recentResults.push(correct);
    if (stats.recentResults.length > 10) {
      stats.recentResults = stats.recentResults.slice(-10);
    }

    if (
      question &&
      typeof question.key === 'string' &&
      question.key &&
      typeof question.answer === 'number' &&
      isFinite(question.answer)
    ) {
      var foundIndex = -1;
      for (var i = 0; i < profile.reviewQueue.length; i++) {
        if (profile.reviewQueue[i] && profile.reviewQueue[i].key === question.key) {
          foundIndex = i;
          break;
        }
      }
      if (!correct) {
        if (foundIndex >= 0) {
          profile.reviewQueue[foundIndex].misses = (profile.reviewQueue[foundIndex].misses || 0) + 1;
          profile.reviewQueue[foundIndex].reviewStreak = 0;
        } else {
          var queueItem = {
            key: question.key,
            prompt: typeof question.prompt === 'string' ? question.prompt : String(question.key),
            answer: question.answer,
            tier: qTier,
            op: typeof question.op === 'string' ? question.op : '+',
            misses: 1,
            reviewStreak: 0
          };
          if (typeof question.a === 'number') queueItem.a = question.a;
          if (typeof question.b === 'number') queueItem.b = question.b;
          if (question.visual) queueItem.visual = cloneVisual(question.visual);
          if (question.hintText) queueItem.hintText = question.hintText;
          profile.reviewQueue.push(queueItem);
          if (profile.reviewQueue.length > 30) {
            profile.reviewQueue = profile.reviewQueue.slice(-30);
          }
        }
      } else if (foundIndex >= 0) {
        profile.reviewQueue[foundIndex].reviewStreak = (profile.reviewQueue[foundIndex].reviewStreak || 0) + 1;
        if (profile.reviewQueue[foundIndex].reviewStreak >= 2) {
          profile.reviewQueue.splice(foundIndex, 1);
        }
      }
    }

    var promoted = false;
    var demoted = false;
    var showVisualHint = stats.consecutiveMisses >= 2;

    if (qTier === activeTier) {
      var recent = activeStats.recentResults;
      var recentCorrect = 0;
      for (var r = 0; r < recent.length; r++) {
        if (recent[r]) recentCorrect += 1;
      }

      if (
        recent.length >= 8 &&
        recentCorrect / recent.length >= 0.85 &&
        activeStats.streak >= 5 &&
        activeTier < 8
      ) {
        profile.currentTier = activeTier + 1;
        promoted = true;
        var nextStats = profile.tierStats[profile.currentTier];
        nextStats.recentResults = [];
        nextStats.streak = 0;
        nextStats.consecutiveMisses = 0;
      } else if (activeStats.consecutiveMisses >= 3 && activeTier > 0) {
        profile.currentTier = activeTier - 1;
        demoted = true;
        activeStats.consecutiveMisses = 0;
        activeStats.streak = 0;
        var prevStats = profile.tierStats[profile.currentTier];
        prevStats.consecutiveMisses = 0;
        prevStats.streak = 0;
      }
    }

    return {
      promoted: promoted,
      demoted: demoted,
      newTier: profile.currentTier,
      previousTier: activeTier,
      showVisualHint: showVisualHint,
      tierStats: stats
    };
  }

  EduGames.Curriculum = {
    TIERS: TIERS,
    getTierInfo: getTierInfo,
    generateQuestion: generateQuestion,
    generatePatternOrWordQuestion: generatePatternOrWordQuestion,
    createPlacementSession: createPlacementSession,
    submitPlacementAnswer: submitPlacementAnswer,
    recordAnswer: recordAnswer
  };
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
