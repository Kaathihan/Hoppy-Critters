(function (root) {
  'use strict';

  var EduGames = (root.EduGames = root.EduGames || {});

  var MAX_TELEMETRY_EVENTS = 300;

  var SKILL_LABELS = {
    counting: 'Counting Objects',
    add_5: 'Adding within 5',
    sub_5: 'Take-Away within 5',
    add_10: 'Adding within 10',
    sub_10: 'Subtracting within 10',
    patterns: 'Patterns & Words',
    advanced: 'Grade 1 → 2+ Math'
  };

  var remoteConfig = {
    endpointUrl: '',
    familyCode: ''
  };

  function nonNegInt(val, fallback) {
    var n = Number(val);
    if (typeof val === 'boolean' || val === null || val === '' || !isFinite(n)) {
      return fallback;
    }
    var floored = Math.floor(n);
    return floored < 0 ? 0 : floored;
  }

  function classifySkill(ev) {
    if (!ev || typeof ev !== 'object') return 'counting';
    var op = typeof ev.op === 'string' ? ev.op : '';
    var level = typeof ev.level === 'number' && isFinite(ev.level) ? Math.floor(ev.level) : 0;
    var expectedNum = Number(ev.expected);

    if (op === 'count') return 'counting';
    if (op === 'pattern' || op === 'word' || op === 'skip') return 'patterns';
    if (op === 'missing_add' || op === 'place_value' || op === 'groups' || level >= 5) return 'advanced';
    if (op === '-') {
      if (level <= 2 || (isFinite(expectedNum) && expectedNum <= 5 && level <= 3)) return 'sub_5';
      return level <= 4 ? 'sub_10' : 'advanced';
    }
    if (op === '+') {
      if (level <= 1 || (isFinite(expectedNum) && expectedNum <= 5 && level <= 2)) return 'add_5';
      return level <= 4 ? 'add_10' : 'advanced';
    }
    return level === 0 ? 'counting' : 'advanced';
  }

  function normalizeEvent(raw, profile) {
    var src = raw && typeof raw === 'object' ? raw : {};
    var profileName =
      typeof src.profileName === 'string' && src.profileName.trim()
        ? src.profileName.trim().slice(0, 24)
        : profile && typeof profile.playerName === 'string' && profile.playerName.trim()
          ? profile.playerName.trim().slice(0, 24)
          : 'Sprout';
    var ts = typeof src.ts === 'number' && isFinite(src.ts) ? Math.floor(src.ts) : Date.now();
    var game = typeof src.game === 'string' && src.game.trim() ? src.game.trim().slice(0, 32) : 'crossy';
    var level = nonNegInt(src.level, profile && typeof profile.currentTier === 'number' ? profile.currentTier : 0);
    if (level > 8) level = 8;
    var op = typeof src.op === 'string' && src.op.trim() ? src.op.trim().slice(0, 24) : '+';
    var prompt = typeof src.prompt === 'string' ? src.prompt.trim().slice(0, 120) : '';
    var expected = src.expected !== undefined && src.expected !== null ? String(src.expected).slice(0, 40) : '';
    var chosen = src.chosen !== undefined && src.chosen !== null ? String(src.chosen).slice(0, 40) : '';

    return {
      ts: ts,
      profileName: profileName,
      game: game,
      level: level,
      op: op,
      skill: classifySkill({ op: op, level: level, expected: src.expected }),
      prompt: prompt,
      expected: expected,
      chosen: chosen,
      correct: Boolean(src.correct),
      responseMs: Math.min(300000, nonNegInt(src.responseMs, 0)),
      usedTapToCount: Boolean(src.usedTapToCount),
      tapsCounted: nonNegInt(src.tapsCounted, 0),
      attemptsOnPrompt: Math.max(1, nonNegInt(src.attemptsOnPrompt, 1)),
      coinsEarned: nonNegInt(src.coinsEarned, 0)
    };
  }

  function recordEvent(profile, event) {
    if (!profile || typeof profile !== 'object') return null;
    if (!Array.isArray(profile.telemetryLog)) {
      profile.telemetryLog = [];
    }
    var entry = normalizeEvent(event, profile);
    profile.telemetryLog.push(entry);
    if (profile.telemetryLog.length > MAX_TELEMETRY_EVENTS) {
      profile.telemetryLog = profile.telemetryLog.slice(-MAX_TELEMETRY_EVENTS);
    }
    return entry;
  }

  function getSkillSummary(profile) {
    var log = profile && Array.isArray(profile.telemetryLog) ? profile.telemetryLog : [];
    var buckets = Object.create(null);
    var order = ['counting', 'add_5', 'sub_5', 'add_10', 'sub_10', 'patterns', 'advanced'];
    for (var i = 0; i < order.length; i++) {
      var id = order[i];
      buckets[id] = {
        skill: id,
        label: SKILL_LABELS[id] || id,
        attempts: 0,
        correct: 0,
        accuracyPct: null,
        totalMs: 0,
        avgResponseMs: 0,
        tapCountUsed: 0,
        tapCountRatePct: 0
      };
    }

    var factMisses = Object.create(null);
    var totalCorrect = 0;

    for (var j = 0; j < log.length; j++) {
      var ev = log[j];
      if (!ev || typeof ev !== 'object') continue;
      var sKey = ev.skill && buckets[ev.skill] ? ev.skill : classifySkill(ev);
      var b = buckets[sKey];
      b.attempts += 1;
      if (ev.correct) {
        b.correct += 1;
        totalCorrect += 1;
      } else if (ev.prompt) {
        if (!factMisses[ev.prompt]) {
          factMisses[ev.prompt] = { prompt: ev.prompt, expected: ev.expected || '', misses: 0, op: ev.op || '+' };
        }
        factMisses[ev.prompt].misses += 1;
      }
      b.totalMs += nonNegInt(ev.responseMs, 0);
      if (ev.usedTapToCount) {
        b.tapCountUsed += 1;
      }
    }

    var skills = [];
    for (var k = 0; k < order.length; k++) {
      var row = buckets[order[k]];
      if (row.attempts > 0) {
        row.accuracyPct = Math.round((row.correct / row.attempts) * 100);
        row.avgResponseMs = Math.round(row.totalMs / row.attempts);
        row.tapCountRatePct = Math.round((row.tapCountUsed / row.attempts) * 100);
      }
      skills.push(row);
    }

    var needsPractice = Object.keys(factMisses)
      .map(function (key) {
        return factMisses[key];
      })
      .sort(function (a, b) {
        return b.misses - a.misses;
      })
      .slice(0, 5);

    return {
      totalEvents: log.length,
      totalCorrect: totalCorrect,
      overallAccuracyPct: log.length > 0 ? Math.round((totalCorrect / log.length) * 100) : null,
      skills: skills,
      needsPractice: needsPractice
    };
  }

  function exportPrivateReport(profile) {
    var p = profile && typeof profile === 'object' ? profile : {};
    var summary = getSkillSummary(p);
    return {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      player: {
        name: p.playerName || 'Sprout',
        currentLevel: typeof p.currentTier === 'number' ? p.currentTier : 0,
        coins: nonNegInt(p.coins !== undefined ? p.coins : p.stars, 0),
        lifetimeCoins: nonNegInt(p.lifetimeCoins !== undefined ? p.lifetimeCoins : p.stars, 0),
        bestDistance: nonNegInt(p.bestDistance, 0),
        unlockedCritters: Array.isArray(p.unlockedCritters) ? p.unlockedCritters.slice() : ['bunny'],
        selectedWorld: p.selectedWorld || 'meadow',
        totalCorrect: nonNegInt(p.totalCorrect, 0),
        totalAttempts: nonNegInt(p.totalAttempts, 0)
      },
      skillSummary: summary,
      sessionLog: Array.isArray(p.sessionLog) ? p.sessionLog.slice(-50) : [],
      telemetryLog: Array.isArray(p.telemetryLog) ? p.telemetryLog.slice(-MAX_TELEMETRY_EVENTS) : []
    };
  }

  function formatPlainTextSummary(profile) {
    var rep = exportPrivateReport(profile);
    var lines = [];
    lines.push('Hoppy Critters — Private Progress Report');
    lines.push('Player: ' + rep.player.name + ' | Level: ' + rep.player.currentLevel + ' | Best Hops: ' + rep.player.bestDistance);
    lines.push(
      'Overall Attempts: ' +
        rep.skillSummary.totalEvents +
        (rep.skillSummary.overallAccuracyPct !== null ? ' (' + rep.skillSummary.overallAccuracyPct + '% correct)' : ' (No recorded prompts yet)')
    );
    lines.push('');
    lines.push('Skill Breakdown:');
    for (var i = 0; i < rep.skillSummary.skills.length; i++) {
      var s = rep.skillSummary.skills[i];
      if (s.attempts > 0) {
        lines.push(
          '- ' +
            s.label +
            ': ' +
            s.correct +
            '/' +
            s.attempts +
            ' (' +
            s.accuracyPct +
            '%), avg ' +
            (s.avgResponseMs / 1000).toFixed(1) +
            's, tap-to-count ' +
            s.tapCountRatePct +
            '%'
        );
      }
    }
    if (rep.skillSummary.needsPractice.length > 0) {
      lines.push('');
      lines.push('Needs Extra Practice:');
      for (var j = 0; j < rep.skillSummary.needsPractice.length; j++) {
        var np = rep.skillSummary.needsPractice[j];
        lines.push('- ' + np.prompt + ' (missed ' + np.misses + 'x)');
      }
    }
    return lines.join('\n');
  }

  function configureRemoteSync(cfg) {
    if (!cfg || typeof cfg !== 'object') {
      remoteConfig.endpointUrl = '';
      remoteConfig.familyCode = '';
      return remoteConfig;
    }
    remoteConfig.endpointUrl = typeof cfg.endpointUrl === 'string' ? cfg.endpointUrl.trim() : '';
    remoteConfig.familyCode = typeof cfg.familyCode === 'string' ? cfg.familyCode.trim() : '';
    return {
      endpointUrl: remoteConfig.endpointUrl,
      familyCode: remoteConfig.familyCode
    };
  }

  function getRemoteSyncConfig() {
    return {
      endpointUrl: remoteConfig.endpointUrl,
      familyCode: remoteConfig.familyCode
    };
  }

  function flushRemote(profile, extraFetchOpts) {
    if (!remoteConfig.endpointUrl || typeof root.fetch !== 'function') {
      return Promise.resolve({ synced: false, reason: 'offline_local_only' });
    }
    var payload = exportPrivateReport(profile);
    var headers = { 'Content-Type': 'application/json' };
    if (remoteConfig.familyCode) {
      headers['X-Family-Code'] = remoteConfig.familyCode;
    }
    var fetchOpts = {
      method: 'POST',
      credentials: 'same-origin',
      headers: headers,
      body: JSON.stringify(payload)
    };
    if (extraFetchOpts && extraFetchOpts.keepalive) {
      fetchOpts.keepalive = true;
    }
    return root
      .fetch(remoteConfig.endpointUrl, fetchOpts)
      .then(function (resp) {
        return { synced: Boolean(resp && resp.ok), status: resp ? resp.status : 0 };
      })
      .catch(function (err) {
        return { synced: false, error: String(err) };
      });
  }

  function flushBeacon(profile) {
    if (!remoteConfig.endpointUrl) return false;
    var payloadStr = JSON.stringify(exportPrivateReport(profile));
    try {
      if (typeof navigator !== 'undefined' && navigator && typeof navigator.sendBeacon === 'function' && typeof Blob === 'function') {
        var blob = new Blob([payloadStr], { type: 'application/json' });
        return navigator.sendBeacon(remoteConfig.endpointUrl, blob);
      }
    } catch (_) {}
    flushRemote(profile, { keepalive: true });
    return true;
  }

  EduGames.Telemetry = {
    MAX_TELEMETRY_EVENTS: MAX_TELEMETRY_EVENTS,
    SKILL_LABELS: SKILL_LABELS,
    classifySkill: classifySkill,
    recordEvent: recordEvent,
    getSkillSummary: getSkillSummary,
    exportPrivateReport: exportPrivateReport,
    formatPlainTextSummary: formatPlainTextSummary,
    configureRemoteSync: configureRemoteSync,
    getRemoteSyncConfig: getRemoteSyncConfig,
    flushRemote: flushRemote,
    flushBeacon: flushBeacon
  };
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
