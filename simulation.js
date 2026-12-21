(() => {
  'use strict';

  // -----------------------------
  // 물체 및 수업 프리셋 정의
  // -----------------------------
  const OBJECT_PRESETS = {
    steel: {
      name: '쇠구슬',
      mass: 1.0,
      dragK: 0.0008, // 0.5 * 1.225 * 0.47 * pi * 0.03^2
      radiusPx: 14,
      color: '#475569'
    },
    bowling: {
      name: '볼링공',
      mass: 5.0,
      dragK: 0.0109, // 0.5 * 1.225 * 0.47 * pi * 0.11^2
      radiusPx: 20,
      color: '#1e293b'
    },
    basketball: {
      name: '농구공',
      mass: 0.62,
      dragK: 0.0130, // 0.5 * 1.225 * 0.47 * pi * 0.12^2
      radiusPx: 19,
      color: '#ea580c'
    },
    pingpong: {
      name: '탁구공',
      mass: 0.0027,
      dragK: 0.0004, // 0.5 * 1.225 * 0.47 * pi * 0.02^2
      radiusPx: 11,
      color: '#f8fafc'
    },
    feather: {
      name: '깃털',
      mass: 0.002,
      dragK: 0.0059, // 0.5 * 1.225 * 1.2 * 0.008
      radiusPx: 16,
      color: '#f1f5f9'
    },
    paper: {
      name: '종이',
      mass: 0.005,
      dragK: 0.0423, // 0.5 * 1.225 * 1.15 * 0.06
      radiusPx: 16,
      color: '#ffffff'
    },
    custom: {
      name: '사용자 정의',
      mass: 1.0,
      dragK: 0.005,
      radiusPx: 15,
      color: '#2563eb'
    }
  };

  const SCENARIO_PRESETS = {
    basic: {
      air: false,
      g: 9.8,
      h0: 20,
      v0: 0,
      compare: false,
      a: { type: 'steel' },
      b: { type: 'feather' },
      strobeDt: 0.2,
      graph: 'h'
    },
    'vacuum-compare': {
      air: false,
      g: 9.8,
      h0: 20,
      v0: 0,
      compare: true,
      a: { type: 'steel' },
      b: { type: 'feather' },
      strobeDt: 0.2,
      graph: 'v'
    },
    'air-compare': {
      air: true,
      g: 9.8,
      h0: 20,
      v0: 0,
      compare: true,
      a: { type: 'steel' },
      b: { type: 'feather' },
      strobeDt: 0.5,
      graph: 'h'
    },
    terminal: {
      air: true,
      g: 9.8,
      h0: 60,
      v0: 0,
      compare: true,
      a: { type: 'basketball' },
      b: { type: 'pingpong' },
      strobeDt: 0.5,
      graph: 'speed'
    },
    'throw-up': {
      air: false,
      g: 9.8,
      h0: 10,
      v0: 12,
      compare: false,
      a: { type: 'basketball' },
      b: { type: 'feather' },
      strobeDt: 0.2,
      graph: 'v'
    },
    moon: {
      air: false,
      g: 1.62,
      h0: 20,
      v0: 0,
      compare: true,
      a: { type: 'steel' },
      b: { type: 'feather' },
      strobeDt: 0.5,
      graph: 'h'
    }
  };

  const GRAPH_META = {
    h: {
      label: '높이 h (m)',
      caption: '<strong>높이-시간 (h-t)</strong>: 자유낙하 시 시간에 따라 포물선 형태로 떨어지며, 그래프의 기울기가 순간 속도입니다.'
    },
    v: {
      label: '속도 v (m/s)',
      caption: '<strong>속도-시간 (v-t)</strong>: 위쪽을 (+), 아래쪽을 (−)로 표시합니다. 진공에서는 직선(기울기 = −g), 공기 중에서는 점차 종단 속도에 수렴합니다.'
    },
    speed: {
      label: '속력 |v| (m/s)',
      caption: '<strong>속력-시간 (|v|-t)</strong>: 운동 방향과 무관한 빠르기입니다. 공기 저항이 있으면 기울기(가속도)가 줄어들며 수평선(종단 속도)에 가까워집니다.'
    },
    a: {
      label: '가속도 a (m/s²)',
      caption: '<strong>가속도-시간 (a-t)</strong>: 진공에서는 항상 −g로 일정합니다. 공기 중에서는 저항력이 커지면서 가속도가 점차 0으로 다가갑니다.'
    },
    e: {
      label: '에너지 E (J)',
      caption: '<strong>에너지-시간 (E-t)</strong>: 보라색(E<sub>p</sub>) 위치에너지, 파란색(E<sub>k</sub>) 운동에너지, 짙은 색(E<sub>m</sub>) 역학적 에너지 합을 나타냅니다. 진공에서는 총합이 보존됩니다.'
    }
  };

  const PHYSICS_DT = 0.002;
  const SAMPLE_DT = 0.02;
  const MAX_SIM_TIME = 90;

  // -----------------------------
  // 앱 상태
  // -----------------------------
  const state = {
    air: false,
    g: 9.8,
    h0: 20,
    v0: 0,
    compare: false,
    showStrobe: true,
    showVelocity: true,
    showForces: true,
    showLabels: true,
    strobeDt: 0.2,
    speed: 1,
    activeGraph: 'h',
    activeView: 'graph',
    analysisPanels: {
      telemetry: false,
      graph: false,
      table: false,
      concepts: false
    },
    objA: { type: 'steel', mass: 1.0, dragK: 0.0008, name: '쇠구슬' },
    objB: { type: 'feather', mass: 0.002, dragK: 0.0059, name: '깃털' },

    // 시뮬레이션 실행 상태
    sim: null,
    t: 0,
    playing: false,
    lastFrameMs: 0,
    rafId: null,

    // 그래프 마우스 호버
    hoverT: null,
    hoverPx: null
  };

  // -----------------------------
  // DOM 캐시
  // -----------------------------
  const el = {
    workspace: document.getElementById('workspace'),
    analysisMenuWrap: document.getElementById('analysisMenuWrap'),
    analysisMenuBtn: document.getElementById('analysisMenuBtn'),
    analysisMenu: document.getElementById('analysisMenu'),
    analysisCount: document.getElementById('analysisCount'),
    analysisCheckboxes: Array.from(document.querySelectorAll('#analysisMenu input[type="checkbox"][data-panel]')),
    openAllAnalysisBtn: document.getElementById('openAllAnalysisBtn'),
    closeAllAnalysisBtn: document.getElementById('closeAllAnalysisBtn'),
    analysisColumn: document.getElementById('analysisColumn'),
    telemetryPanel: document.getElementById('telemetryPanel'),
    analysisTabsPanel: document.getElementById('analysisTabsPanel'),
    closeTelemetryBtn: document.getElementById('closeTelemetryBtn'),
    closeAnalysisTabsBtn: document.getElementById('closeAnalysisTabsBtn'),
    stageResultPill: document.getElementById('stageResultPill'),

    presetBtns: Array.from(document.querySelectorAll('.preset-btn')),
    compareToggle: document.getElementById('compareToggle'),
    airBtns: Array.from(document.querySelectorAll('.seg-btn')),
    gravitySlider: document.getElementById('gravitySlider'),
    gravityValue: document.getElementById('gravityValue'),
    gravityChips: Array.from(document.querySelectorAll('.gravity-chips .chip:not(.strobe-chip)')),
    heightSlider: document.getElementById('heightSlider'),
    heightValue: document.getElementById('heightValue'),
    velocitySlider: document.getElementById('velocitySlider'),
    velocityValue: document.getElementById('velocityValue'),
    v0QuickBtns: Array.from(document.querySelectorAll('.mini-btn[data-v0]')),

    presetA: document.getElementById('presetA'),
    massA: document.getElementById('massA'),
    massAValue: document.getElementById('massAValue'),
    dragA: document.getElementById('dragA'),
    dragAValue: document.getElementById('dragAValue'),
    terminalA: document.getElementById('terminalA'),

    objectBPanel: document.getElementById('objectBPanel'),
    presetB: document.getElementById('presetB'),
    massB: document.getElementById('massB'),
    massBValue: document.getElementById('massBValue'),
    dragB: document.getElementById('dragB'),
    dragBValue: document.getElementById('dragBValue'),
    terminalB: document.getElementById('terminalB'),

    showStrobe: document.getElementById('showStrobe'),
    showVelocity: document.getElementById('showVelocity'),
    showForces: document.getElementById('showForces'),
    showLabels: document.getElementById('showLabels'),
    strobeIntervalField: document.getElementById('strobeIntervalField'),
    strobeValue: document.getElementById('strobeValue'),
    strobeChips: Array.from(document.querySelectorAll('.strobe-chip')),

    envBadge: document.getElementById('envBadge'),
    envBadgeText: document.getElementById('envBadgeText'),
    timeDisplay: document.getElementById('timeDisplay'),
    dragLegend: document.getElementById('dragLegend'),
    stageWrap: document.getElementById('stageWrap'),
    stageCanvas: document.getElementById('stageCanvas'),

    playBtn: document.getElementById('playBtn'),
    playIcon: document.getElementById('playIcon'),
    playText: document.getElementById('playText'),
    stepBackBtn: document.getElementById('stepBackBtn'),
    stepFwdBtn: document.getElementById('stepFwdBtn'),
    resetBtn: document.getElementById('resetBtn'),
    speedBtns: Array.from(document.querySelectorAll('.speed-btn')),
    timeScrubber: document.getElementById('timeScrubber'),
    scrubberMax: document.getElementById('scrubberMax'),

    telemetryB: document.getElementById('telemetryB'),
    nameA: document.getElementById('nameA'),
    statusA: document.getElementById('statusA'),
    hA: document.getElementById('hA'),
    dyA: document.getElementById('dyA'),
    vA: document.getElementById('vA'),
    aA: document.getElementById('aA'),
    epBarA: document.getElementById('epBarA'),
    ekBarA: document.getElementById('ekBarA'),
    epTextA: document.getElementById('epTextA'),
    ekTextA: document.getElementById('ekTextA'),
    emTextA: document.getElementById('emTextA'),

    nameB: document.getElementById('nameB'),
    statusB: document.getElementById('statusB'),
    hB: document.getElementById('hB'),
    dyB: document.getElementById('dyB'),
    vB: document.getElementById('vB'),
    aB: document.getElementById('aB'),
    epBarB: document.getElementById('epBarB'),
    ekBarB: document.getElementById('ekBarB'),
    epTextB: document.getElementById('epTextB'),
    ekTextB: document.getElementById('ekTextB'),
    emTextB: document.getElementById('emTextB'),

    resultBanner: document.getElementById('resultBanner'),

    tabBtns: Array.from(document.querySelectorAll('.tab-btn')),
    tabContents: Array.from(document.querySelectorAll('.tab-content')),
    graphPills: Array.from(document.querySelectorAll('.pill-btn[data-graph]')),
    graphWrap: document.getElementById('graphWrap'),
    graphCanvas: document.getElementById('graphCanvas'),
    graphTooltip: document.getElementById('graphTooltip'),
    graphCaption: document.getElementById('graphCaption'),

    tableInfo: document.getElementById('tableInfo'),
    tableHead: document.getElementById('tableHead'),
    tableBody: document.getElementById('tableBody'),
    exportCsvBtn: document.getElementById('exportCsvBtn')
  };

  const stageCtx = el.stageCanvas.getContext('2d');
  const graphCtx = el.graphCanvas.getContext('2d');

  // 배경 공기 입자 (일관된 시드)
  const AIR_PARTICLES = Array.from({ length: 42 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41 + 17) % 100) / 100,
    r: 1 + (i % 3) * 0.65,
    alpha: 0.14 + (i % 4) * 0.04
  }));

  // -----------------------------
  // 물리 엔진 (RK4 고정 간격 적분)
  // -----------------------------
  function computeAccel(v, mass, dragK, g, air) {
    if (!air) return -g;
    // F_drag = -k * |v| * v (운동 반대 방향)
    return -g - (dragK / mass) * Math.abs(v) * v;
  }

  function simulateObject(obj, g, h0, v0, air) {
    const mass = Math.max(0.0005, obj.mass);
    const dragK = Math.max(0, obj.dragK);
    const vt = air && dragK > 0 ? Math.sqrt((mass * g) / dragK) : null;

    let y = h0;
    let v = v0;
    let t = 0;
    let landed = false;
    let hitTime = null;
    let hitVelocity = null;
    let maxHeight = h0;
    let terminalTime = null;

    const initialEnergy = mass * g * h0 + 0.5 * mass * v0 * v0;
    const samples = [];

    const makeSample = (tt, yy, vv, isLanded) => {
      const clampedY = Math.max(0, yy);
      const a = isLanded ? 0 : computeAccel(vv, mass, dragK, g, air);
      const fd = air && !isLanded ? -dragK * Math.abs(vv) * vv : 0;
      const ep = mass * g * clampedY;
      const ek = 0.5 * mass * vv * vv;
      return {
        t: tt,
        y: clampedY,
        dy: h0 - clampedY,
        v: vv,
        a,
        fd,
        mg: -mass * g,
        ep,
        ek,
        em: ep + ek,
        landed: isLanded
      };
    };

    samples.push(makeSample(0, y, v, false));

    let nextSampleT = SAMPLE_DT;
    let stepCount = 0;
    const maxSteps = Math.ceil(MAX_SIM_TIME / PHYSICS_DT);

    while (!landed && stepCount < maxSteps) {
      const dt = PHYSICS_DT;
      const prevY = y;
      const prevV = v;
      const prevT = t;

      // RK4
      const k1y = v;
      const k1v = computeAccel(v, mass, dragK, g, air);

      const v2 = v + 0.5 * dt * k1v;
      const k2y = v2;
      const k2v = computeAccel(v2, mass, dragK, g, air);

      const v3 = v + 0.5 * dt * k2v;
      const k3y = v3;
      const k3v = computeAccel(v3, mass, dragK, g, air);

      const v4 = v + dt * k3v;
      const k4y = v4;
      const k4v = computeAccel(v4, mass, dragK, g, air);

      y = y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
      v = v + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      t = (stepCount + 1) * dt;
      stepCount++;

      if (y > maxHeight) maxHeight = y;

      if (vt && terminalTime === null && v < 0 && Math.abs(v) >= 0.98 * vt) {
        terminalTime = t;
      }

      if (y <= 0 && prevY > 0) {
        // 정확한 착지 시각 선형 보간
        const frac = prevY / (prevY - y);
        hitTime = prevT + frac * dt;
        hitVelocity = prevV + frac * (v - prevV);
        y = 0;
        v = hitVelocity;
        t = hitTime;
        landed = true;
        samples.push(makeSample(hitTime, 0, hitVelocity, true));
        break;
      }

      if (t >= nextSampleT - 1e-9) {
        samples.push(makeSample(t, y, v, false));
        nextSampleT += SAMPLE_DT;
      }
    }

    if (!landed) {
      samples.push(makeSample(t, y, v, false));
    }

    return {
      mass,
      dragK,
      vt,
      landed,
      hitTime,
      hitVelocity,
      maxHeight,
      terminalTime,
      initialEnergy,
      samples,
      endTime: landed ? hitTime : t
    };
  }

  function sampleAtTime(track, queryT) {
    const samples = track.samples;
    if (queryT <= 0) return samples[0];
    const last = samples[samples.length - 1];
    if (queryT >= last.t) {
      if (track.landed) {
        return {
          ...last,
          t: queryT,
          y: 0,
          dy: state.h0,
          v: 0,
          a: 0,
          fd: 0,
          ep: 0,
          ek: 0,
          em: 0,
          landed: true,
          impactVelocity: track.hitVelocity
        };
      }
      return last;
    }

    // 이진 탐색
    let lo = 0;
    let hi = samples.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].t <= queryT) lo = mid;
      else hi = mid;
    }

    const s0 = samples[lo];
    const s1 = samples[hi];
    const span = s1.t - s0.t;
    const f = span > 0 ? (queryT - s0.t) / span : 0;

    return {
      t: queryT,
      y: s0.y + (s1.y - s0.y) * f,
      dy: s0.dy + (s1.dy - s0.dy) * f,
      v: s0.v + (s1.v - s0.v) * f,
      a: s0.a + (s1.a - s0.a) * f,
      fd: s0.fd + (s1.fd - s0.fd) * f,
      mg: s0.mg,
      ep: s0.ep + (s1.ep - s0.ep) * f,
      ek: s0.ek + (s1.ek - s0.ek) * f,
      em: s0.em + (s1.em - s0.em) * f,
      landed: false
    };
  }

  function recomputeSimulation() {
    const trackA = simulateObject(state.objA, state.g, state.h0, state.v0, state.air);
    const trackB = state.compare
      ? simulateObject(state.objB, state.g, state.h0, state.v0, state.air)
      : null;

    const totalTime = trackB ? Math.max(trackA.endTime, trackB.endTime) : trackA.endTime;
    const maxHeight = trackB ? Math.max(trackA.maxHeight, trackB.maxHeight) : trackA.maxHeight;

    state.sim = {
      a: trackA,
      b: trackB,
      totalTime: Math.max(0.1, totalTime),
      maxHeight: Math.max(state.h0, maxHeight)
    };

    // 표시용 상단 높이 여유
    el.timeScrubber.max = state.sim.totalTime.toFixed(4);
    el.timeScrubber.disabled = false;
    el.scrubberMax.textContent = `${state.sim.totalTime.toFixed(2)} s`;

    updateTerminalHints();
    updateEnvBadge();
    resetPlayback(false);
    renderTable();
    renderAll();
  }

  // -----------------------------
  // 포맷 헬퍼
  // -----------------------------
  function fmtMass(m) {
    if (m < 0.01) return `${(m * 1000).toFixed(1)} g`;
    if (m < 0.1) return `${(m * 1000).toFixed(0)} g`;
    return `${m.toFixed(2)} kg`;
  }

  function fmtEnergy(e) {
    if (Math.abs(e) < 1) return `${e.toFixed(3)} J`;
    if (Math.abs(e) < 10) return `${e.toFixed(2)} J`;
    return `${e.toFixed(1)} J`;
  }

  function fmtNum(n, d = 2) {
    if (!Number.isFinite(n)) return '-';
    const fixed = n.toFixed(d);
    return fixed === `-0.${'0'.repeat(d)}` ? `0.${'0'.repeat(d)}` : fixed;
  }

  // -----------------------------
  // UI 동기화
  // -----------------------------
  function updateEnvBadge() {
    const dot = el.envBadge.querySelector('.env-dot');
    if (state.air) {
      dot.className = 'env-dot air';
      el.envBadgeText.textContent = `공기 중 (저항 있음) · g = ${state.g.toFixed(2)} m/s²`;
      el.dragLegend.classList.remove('hidden');
    } else {
      dot.className = 'env-dot vacuum';
      el.envBadgeText.textContent = `진공 챔버 (저항 없음) · g = ${state.g.toFixed(2)} m/s²`;
      el.dragLegend.classList.add('hidden');
    }
  }

  function updateTerminalHints() {
    const apply = (node, track) => {
      if (!state.air || !track || !track.vt) {
        node.textContent = '진공 상태 (종단 속도 없음)';
        node.classList.add('vacuum');
      } else {
        node.textContent = `예상 종단 속도: ${track.vt.toFixed(2)} m/s`;
        node.classList.remove('vacuum');
      }
    };
    apply(el.terminalA, state.sim?.a);
    apply(el.terminalB, state.sim?.b);
  }

  function syncControlInputs() {
    el.compareToggle.checked = state.compare;
    el.objectBPanel.classList.toggle('hidden', !state.compare);
    el.telemetryB.classList.toggle('hidden', !state.compare);

    el.airBtns.forEach(btn => {
      btn.classList.toggle('active', String(state.air) === btn.dataset.air);
    });

    el.gravitySlider.value = state.g;
    el.gravityValue.textContent = `${state.g.toFixed(2)} m/s²`;
    el.gravityChips.forEach(ch => {
      ch.classList.toggle('active', Math.abs(parseFloat(ch.dataset.g) - state.g) < 0.02);
    });

    el.heightSlider.value = state.h0;
    el.heightValue.textContent = `${state.h0.toFixed(1)} m`;

    el.velocitySlider.value = state.v0;
    const sign = state.v0 > 0 ? '+' : '';
    el.velocityValue.textContent = `${sign}${state.v0.toFixed(1)} m/s`;

    el.presetA.value = state.objA.type;
    el.massA.value = state.objA.mass;
    el.massAValue.textContent = fmtMass(state.objA.mass);
    el.dragA.value = state.objA.dragK;
    el.dragAValue.textContent = state.objA.dragK.toFixed(4);
    el.nameA.textContent = `물체 A · ${state.objA.name}`;

    el.presetB.value = state.objB.type;
    el.massB.value = state.objB.mass;
    el.massBValue.textContent = fmtMass(state.objB.mass);
    el.dragB.value = state.objB.dragK;
    el.dragBValue.textContent = state.objB.dragK.toFixed(4);
    el.nameB.textContent = `물체 B · ${state.objB.name}`;

    el.strobeValue.textContent = `${state.strobeDt.toFixed(2)} s`;
    el.strobeChips.forEach(ch => {
      ch.classList.toggle('active', Math.abs(parseFloat(ch.dataset.dt) - state.strobeDt) < 0.001);
    });
    el.strobeIntervalField.classList.toggle('hidden', !state.showStrobe);
    el.tableInfo.textContent = `연속 사진 간격(${state.strobeDt.toFixed(2)} s)과 착지 시점의 측정값을 기록합니다.`;

    el.graphPills.forEach(p => {
      p.classList.toggle('active', p.dataset.graph === state.activeGraph);
    });
    el.graphCaption.innerHTML = GRAPH_META[state.activeGraph].caption;
  }

  function clearActivePreset() {
    el.presetBtns.forEach(b => b.classList.remove('active'));
  }

  function updatePlayButton() {
    if (state.playing) {
      el.playBtn.classList.add('playing');
      el.playIcon.textContent = '⏸';
      el.playText.textContent = '일시정지';
    } else if (state.sim && state.t >= state.sim.totalTime - 1e-4) {
      el.playBtn.classList.remove('playing');
      el.playIcon.textContent = '↻';
      el.playText.textContent = '다시 낙하';
    } else if (state.t > 0) {
      el.playBtn.classList.remove('playing');
      el.playIcon.textContent = '▶';
      el.playText.textContent = '계속 낙하';
    } else {
      el.playBtn.classList.remove('playing');
      el.playIcon.textContent = '▶';
      el.playText.textContent = '낙하 시작';
    }
  }

  function updateTelemetry() {
    const sA = sampleAtTime(state.sim.a, state.t);
    applyTelemetryCard(sA, state.sim.a, {
      status: el.statusA,
      h: el.hA,
      dy: el.dyA,
      v: el.vA,
      a: el.aA,
      epBar: el.epBarA,
      ekBar: el.ekBarA,
      epText: el.epTextA,
      ekText: el.ekTextA,
      emText: el.emTextA
    });

    if (state.compare && state.sim.b) {
      const sB = sampleAtTime(state.sim.b, state.t);
      applyTelemetryCard(sB, state.sim.b, {
        status: el.statusB,
        h: el.hB,
        dy: el.dyB,
        v: el.vB,
        a: el.aB,
        epBar: el.epBarB,
        ekBar: el.ekBarB,
        epText: el.epTextB,
        ekText: el.ekTextB,
        emText: el.emTextB
      });
    }

    el.timeDisplay.textContent = state.t.toFixed(2);
    el.timeScrubber.value = Math.min(state.t, state.sim.totalTime);

    updateResultBanner();
  }

  function applyTelemetryCard(sample, track, refs) {
    refs.h.textContent = `${fmtNum(sample.y, 2)} m`;
    refs.dy.textContent = `${fmtNum(sample.dy, 2)} m`;
    refs.v.textContent = `${fmtNum(sample.v, 2)} m/s`;
    refs.a.textContent = `${fmtNum(sample.a, 2)} m/s²`;

    const denom = Math.max(track.initialEnergy, 1e-6);
    const epPct = Math.max(0, Math.min(100, (sample.ep / denom) * 100));
    const ekPct = Math.max(0, Math.min(100 - epPct, (sample.ek / denom) * 100));
    refs.epBar.style.width = `${epPct}%`;
    refs.ekBar.style.width = `${ekPct}%`;
    refs.epText.innerHTML = `E<sub>p</sub> ${fmtEnergy(sample.ep)}`;
    refs.ekText.innerHTML = `E<sub>k</sub> ${fmtEnergy(sample.ek)}`;
    refs.emText.innerHTML = `합 ${fmtEnergy(sample.em)}`;

    if (sample.t <= 0.0001) {
      refs.status.textContent = '대기 중';
      refs.status.className = 'status-tag';
    } else if (sample.landed) {
      refs.status.textContent = `착지 (${track.hitTime.toFixed(2)}s)`;
      refs.status.className = 'status-tag landed';
    } else if (track.vt && sample.v < 0 && Math.abs(sample.v) >= 0.96 * track.vt) {
      refs.status.textContent = '종단 속도 도달';
      refs.status.className = 'status-tag terminal';
    } else if (sample.v > 0.05) {
      refs.status.textContent = '상승 중';
      refs.status.className = 'status-tag falling';
    } else {
      refs.status.textContent = '낙하 중';
      refs.status.className = 'status-tag falling';
    }
  }

  function updateResultBanner() {
    const a = state.sim.a;
    const b = state.sim.b;
    const done = state.t >= state.sim.totalTime - 1e-3;
    if (!done) {
      el.resultBanner.classList.add('hidden');
      el.stageResultPill.classList.add('hidden');
      return;
    }

    let message = '';
    if (state.compare && b) {
      const aTime = a.landed ? `${a.hitTime.toFixed(2)}초 (${Math.abs(a.hitVelocity).toFixed(2)} m/s)` : '90초 초과';
      const bTime = b.landed ? `${b.hitTime.toFixed(2)}초 (${Math.abs(b.hitVelocity).toFixed(2)} m/s)` : '90초 초과';
      let diffText = '';
      if (a.landed && b.landed) {
        const diff = Math.abs(a.hitTime - b.hitTime);
        if (diff < 0.015) {
          diffText = ' 두 물체가 사실상 <strong>동시에 착지</strong>했습니다!';
        } else {
          const faster = a.hitTime < b.hitTime ? `물체 A(${state.objA.name})` : `물체 B(${state.objB.name})`;
          diffText = ` ${faster}가 <strong>${diff.toFixed(2)}초 먼저</strong> 착지했습니다.`;
        }
      }
      message = `착지 결과 — A(${state.objA.name}): ${aTime} · B(${state.objB.name}): ${bTime}.${diffText}`;
    } else {
      if (a.landed) {
        message =
          `착지 완료 — 낙하 시간 <strong>${a.hitTime.toFixed(2)} s</strong>, 착지 속력 <strong>${Math.abs(a.hitVelocity).toFixed(2)} m/s</strong>` +
          (state.air ? ` (역학적 에너지 손실 ${fmtEnergy(Math.max(0, a.initialEnergy - 0.5 * a.mass * a.hitVelocity * a.hitVelocity))})` : ' (역학적 에너지 보존)');
      } else {
        message = `시뮬레이션 최대 시간(${MAX_SIM_TIME}s)에 도달하여 일시 정지했습니다.`;
      }
    }

    el.resultBanner.innerHTML = message;
    el.resultBanner.classList.remove('hidden');

    // 측정값 창이 닫혀 있을 때는 스테이지 하단에 착지 요약을 표시
    if (!state.analysisPanels.telemetry) {
      el.stageResultPill.innerHTML = message;
      el.stageResultPill.classList.remove('hidden');
    } else {
      el.stageResultPill.classList.add('hidden');
    }
  }

  // -----------------------------
  // 캔버스 리사이즈 헬퍼 (DPR 대응)
  // -----------------------------
  function resizeCanvasToParent(canvas, parent) {
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(180, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    return { w, h, dpr };
  }

  // -----------------------------
  // 스테이지(낙하 화면) 렌더링
  // -----------------------------
  function getScaleStep(maxM) {
    if (maxM <= 12) return 2;
    if (maxM <= 28) return 5;
    if (maxM <= 60) return 10;
    return 20;
  }

  function renderStage() {
    const { w, h, dpr } = resizeCanvasToParent(el.stageCanvas, el.stageWrap);
    const ctx = stageCtx;
    ctx.save();
    ctx.scale(dpr, dpr);

    // 여백 및 좌표 매핑
    const groundHeight = 52;
    const topPad = 42;
    const rulerWidth = 56;
    const maxDisplayM = Math.ceil(state.sim.maxHeight * 1.08);
    const plotTop = topPad;
    const plotBottom = h - groundHeight;
    const plotH = Math.max(100, plotBottom - plotTop);

    const yToPx = (meters) => plotBottom - (meters / maxDisplayM) * plotH;

    // 1. 배경
    if (state.air) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, plotBottom);
      skyGrad.addColorStop(0, '#bae6fd');
      skyGrad.addColorStop(0.65, '#e0f2fe');
      skyGrad.addColorStop(1, '#f8fafc');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, plotBottom);

      // 은은한 공기 입자 (저항감 표현)
      const shiftY = (state.t * 28) % plotH;
      ctx.fillStyle = '#0284c7';
      AIR_PARTICLES.forEach(p => {
        const px = rulerWidth + p.x * (w - rulerWidth - 16);
        const py = plotTop + ((p.y * plotH - shiftY + plotH) % plotH);
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    } else {
      const vacGrad = ctx.createLinearGradient(0, 0, 0, plotBottom);
      vacGrad.addColorStop(0, '#e2e8f0');
      vacGrad.addColorStop(0.5, '#f1f5f9');
      vacGrad.addColorStop(1, '#f8fafc');
      ctx.fillStyle = vacGrad;
      ctx.fillRect(0, 0, w, plotBottom);

      // 진공 챔버 유리 테두리 & 은은한 광택
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(rulerWidth + 8, 12, w - rulerWidth - 20, plotBottom - 12);

      const glassGrad = ctx.createLinearGradient(rulerWidth + 8, 0, rulerWidth + 70, 0);
      glassGrad.addColorStop(0, 'rgba(255,255,255,0.45)');
      glassGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glassGrad;
      ctx.fillRect(rulerWidth + 10, 14, 60, plotBottom - 16);
    }

    // 2. 수평 보조선 및 왼쪽 높이 눈금자
    const step = getScaleStep(maxDisplayM);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(0, 0, rulerWidth, plotBottom);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rulerWidth, 0);
    ctx.lineTo(rulerWidth, plotBottom);
    ctx.stroke();

    ctx.font = '600 11px Pretendard, Malgun Gothic, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let m = 0; m <= maxDisplayM; m += step) {
      const py = yToPx(m);
      if (py < 18) continue;

      // 수평 그리드
      ctx.strokeStyle = m === 0 ? '#94a3b8' : 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1;
      ctx.setLineDash(m === 0 ? [] : [4, 4]);
      ctx.beginPath();
      ctx.moveTo(rulerWidth, py);
      ctx.lineTo(w - 10, py);
      ctx.stroke();
      ctx.setLineDash([]);

      // 눈금
      ctx.strokeStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(rulerWidth - 8, py);
      ctx.lineTo(rulerWidth, py);
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.fillText(`${m}m`, rulerWidth - 11, py);
    }

    // 초기 높이 h0 기준 점선
    const h0Px = yToPx(state.h0);
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.4)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rulerWidth, h0Px);
    ctx.lineTo(w - 12, h0Px);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#2563eb';
    ctx.font = '700 10.5px Pretendard, Malgun Gothic, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`h₀ = ${state.h0}m`, rulerWidth + 14, h0Px - 9);

    // 3. 바닥 플랫폼
    const groundGrad = ctx.createLinearGradient(0, plotBottom, 0, h);
    groundGrad.addColorStop(0, '#cbd5e1');
    groundGrad.addColorStop(0.14, '#94a3b8');
    groundGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, plotBottom, w, groundHeight);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, plotBottom);
    ctx.lineTo(w, plotBottom);
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 11px Pretendard, Malgun Gothic, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('기준면 (0 m)', 12, plotBottom + 24);

    // 4. 물체 x 좌표 계산
    const chamberLeft = rulerWidth + 18;
    const chamberW = w - chamberLeft - 22;
    const xA = state.compare ? chamberLeft + chamberW * 0.32 : chamberLeft + chamberW * 0.5;
    const xB = chamberLeft + chamberW * 0.70;

    // 낙하 안내 수직 가이드선
    drawDropGuide(ctx, xA, h0Px, plotBottom, 'rgba(37, 99, 235, 0.16)');
    if (state.compare) {
      drawDropGuide(ctx, xB, h0Px, plotBottom, 'rgba(234, 88, 12, 0.16)');
    }

    // 5. 연속 사진(잔상) 그리기
    if (state.showStrobe) {
      drawStrobeTrail(ctx, state.sim.a, state.objA, xA, yToPx, '#2563eb');
      if (state.compare && state.sim.b) {
        drawStrobeTrail(ctx, state.sim.b, state.objB, xB, yToPx, '#ea580c');
      }
    }

    // 6. 현재 물체, 그림자, 충격 파동, 벡터 그리기
    const sA = sampleAtTime(state.sim.a, state.t);
    drawObjectEntity(ctx, xA, yToPx(sA.y), plotBottom, state.objA, sA, state.sim.a, '#2563eb', 'A');

    if (state.compare && state.sim.b) {
      const sB = sampleAtTime(state.sim.b, state.t);
      drawObjectEntity(ctx, xB, yToPx(sB.y), plotBottom, state.objB, sB, state.sim.b, '#ea580c', 'B');
    }

    ctx.restore();
  }

  function drawDropGuide(ctx, x, topY, bottomY, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x, bottomY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawStrobeTrail(ctx, track, obj, x, yToPx, accentColor) {
    const dt = state.strobeDt;
    const endT = Math.min(state.t, track.endTime);
    if (endT <= 0.001) return;

    const maxGhosts = Math.floor(endT / dt);
    for (let i = 0; i <= maxGhosts; i++) {
      const tt = i * dt;
      if (tt >= endT - 0.01 && i > 0) continue; // 현재 위치와 너무 겹치면 생략
      const s = sampleAtTime(track, tt);
      const py = yToPx(s.y);
      const sway = state.air && (obj.type === 'feather' || obj.type === 'paper')
        ? Math.sin(tt * 5.2) * (obj.type === 'paper' ? 8 : 6)
        : 0;

      ctx.save();
      ctx.globalAlpha = 0.24 + (i / Math.max(1, maxGhosts)) * 0.14;
      drawShape(ctx, obj.type, x + sway, py, (OBJECT_PRESETS[obj.type]?.radiusPx || 14) * 0.88, accentColor, tt);
      ctx.restore();

      // 작은 시각 표시 (너무 촘촘하지 않을 때)
      if (i > 0 && maxGhosts <= 14) {
        ctx.save();
        ctx.fillStyle = accentColor;
        ctx.globalAlpha = 0.65;
        ctx.font = '600 9.5px Pretendard, Malgun Gothic, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${tt.toFixed(1)}s`, x + 18 + sway, py);
        ctx.restore();
      }
    }
  }

  function drawObjectEntity(ctx, x, py, groundY, obj, sample, track, accentColor, badgeLabel) {
    const preset = OBJECT_PRESETS[obj.type] || OBJECT_PRESETS.custom;
    const radius = preset.radiusPx;
    const isLightFlutter = state.air && !sample.landed && state.t > 0 && (obj.type === 'feather' || obj.type === 'paper');
    const swayX = isLightFlutter ? Math.sin(state.t * 5.2) * (obj.type === 'paper' ? 8 : 6) : 0;
    const drawX = x + swayX;
    // 물체 하단이 바닥면에 딱 닿게 보정
    const drawY = Math.min(py, groundY - (obj.type === 'feather' || obj.type === 'paper' ? 6 : radius));

    // 바닥 그림자
    const heightRatio = Math.max(0, Math.min(1, sample.y / Math.max(1, state.sim.maxHeight)));
    const shadowRx = radius * (1.25 - heightRatio * 0.55);
    const shadowAlpha = 0.28 * (1 - heightRatio * 0.65);
    ctx.save();
    ctx.fillStyle = `rgba(15, 23, 42, ${shadowAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(drawX, groundY + 3, shadowRx, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 착지 충격 파동 효과
    if (sample.landed && track.hitTime !== null) {
      const since = state.t - track.hitTime;
      if (since >= 0 && since < 0.55) {
        const p = since / 0.55;
        ctx.save();
        ctx.strokeStyle = accentColor;
        ctx.globalAlpha = (1 - p) * 0.65;
        ctx.lineWidth = 2.5 * (1 - p);
        ctx.beginPath();
        ctx.ellipse(drawX, groundY, radius + p * 34, 4 + p * 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 힘 벡터 (중력 mg, 공기 저항력 Fd)
    if (state.showForces && !sample.landed) {
      const mgLen = 48; // 일정한 기준으로 중력을 48px로 표시
      drawVector(ctx, drawX - 10, drawY, drawX - 10, drawY + mgLen, '#dc2626', 'mg', 'left');

      if (state.air && Math.abs(sample.fd) > 1e-6) {
        const ratio = Math.min(1.4, Math.abs(sample.fd) / (track.mass * state.g));
        const fdLen = ratio * mgLen;
        if (fdLen >= 4) {
          const dir = sample.fd > 0 ? -1 : 1; // 저항력은 속도 반대 방향
          drawVector(ctx, drawX + 10, drawY, drawX + 10, drawY + dir * fdLen, '#059669', 'Fd', 'right');
        }
      }
    }

    // 속도 벡터 v
    if (state.showVelocity && !sample.landed && Math.abs(sample.v) > 0.15) {
      const refV = Math.max(12, Math.sqrt(2 * state.g * state.h0));
      const vLen = Math.min(78, (Math.abs(sample.v) / refV) * 58);
      const dir = sample.v > 0 ? -1 : 1;
      const offsetX = state.showForces ? 26 : 0;
      drawVector(ctx, drawX + offsetX, drawY, drawX + offsetX, drawY + dir * vLen, '#2563eb', 'v', 'right');
    }

    // 본체
    drawShape(ctx, obj.type, drawX, drawY, radius, accentColor, isLightFlutter ? state.t : 0);

    // 물체 A/B 배지 (비교 모드)
    if (state.compare) {
      ctx.save();
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(drawX - radius - 8, drawY - radius - 2, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '800 10px Pretendard, Malgun Gothic, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeLabel, drawX - radius - 8, drawY - radius - 1.5);
      ctx.restore();
    }

    // 높이·속도 라벨
    if (state.showLabels) {
      const labelText = `h ${sample.y.toFixed(1)}m · v ${sample.v.toFixed(1)}m/s`;
      const lx = drawX;
      const ly = Math.max(22, drawY - radius - 18);
      ctx.save();
      ctx.font = '700 10.5px Pretendard, Malgun Gothic, sans-serif';
      const tw = ctx.measureText(labelText).width;
      const bx = Math.max(62, Math.min(el.stageCanvas.clientWidth - tw - 22, lx - tw / 2 - 6));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1;
      roundRect(ctx, bx, ly - 10, tw + 12, 20, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText, bx + 6, ly);
      ctx.restore();
    }
  }

  function drawShape(ctx, type, x, y, r, accentColor, animT) {
    ctx.save();
    ctx.translate(x, y);

    if (type === 'steel') {
      const grad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#f8fafc');
      grad.addColorStop(0.35, '#94a3b8');
      grad.addColorStop(0.85, '#334155');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'bowling') {
      const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#64748b');
      grad.addColorStop(0.4, '#1e293b');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#020617';
      [[-4, -5], [4, -5], [0, 2]].forEach(([hx, hy]) => {
        ctx.beginPath();
        ctx.arc(hx, hy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (type === 'basketball') {
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#fdba74');
      grad.addColorStop(0.45, '#f97316');
      grad.addColorStop(1, '#9a3412');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(28, 25, 23, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.moveTo(0, -r);
      ctx.lineTo(0, r);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.68, 0, r * 0.65, -0.9, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.68, 0, r * 0.65, Math.PI - 0.9, Math.PI + 0.9);
      ctx.stroke();
    } else if (type === 'pingpong') {
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.08, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.75, '#f1f5f9');
      grad.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (type === 'feather') {
      const tilt = -0.35 + Math.sin(animT * 5.2) * 0.25;
      ctx.rotate(tilt);
      // 깃털 깃
      ctx.fillStyle = '#fefce8';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.quadraticCurveTo(-4, -10, 16, -4);
      ctx.quadraticCurveTo(2, 8, -16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 깃대
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-19, 5);
      ctx.quadraticCurveTo(-2, -1, 15, -3.5);
      ctx.stroke();
    } else if (type === 'paper') {
      const tilt = Math.sin(animT * 5.2) * 0.24;
      ctx.rotate(tilt);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-18, -3);
      ctx.lineTo(14, -7);
      ctx.lineTo(18, 4);
      ctx.lineTo(-14, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-10, -1);
      ctx.lineTo(9, -3);
      ctx.moveTo(-8, 3);
      ctx.lineTo(11, 1);
      ctx.stroke();
    } else {
      const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      grad.addColorStop(0, '#93c5fd');
      grad.addColorStop(0.55, accentColor);
      grad.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawVector(ctx, x1, y1, x2, y2, color, label, side) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 3) return;
    const ux = dx / len;
    const uy = dy / len;
    const head = Math.min(8, len * 0.45);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // 화살촉
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - ux * head - uy * head * 0.65, y2 - uy * head + ux * head * 0.65);
    ctx.lineTo(x2 - ux * head + uy * head * 0.65, y2 - uy * head - ux * head * 0.65);
    ctx.closePath();
    ctx.fill();

    // 라벨
    ctx.font = '800 10.5px Pretendard, Malgun Gothic, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = side === 'left' ? 'right' : 'left';
    const lx = x2 + (side === 'left' ? -5 : 5);
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeText(label, lx, y2);
    ctx.fillStyle = color;
    ctx.fillText(label, lx, y2);
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // -----------------------------
  // 그래프 렌더링
  // -----------------------------
  function getGraphValue(sample, mode) {
    switch (mode) {
      case 'h': return sample.y;
      case 'v': return sample.v;
      case 'speed': return Math.abs(sample.v);
      case 'a': return sample.a;
      case 'e': return sample.em;
      default: return sample.y;
    }
  }

  function niceStep(range, targetTicks = 5) {
    if (range <= 0) return 1;
    const raw = range / targetTicks;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    if (norm <= 1) return mag;
    if (norm <= 2) return 2 * mag;
    if (norm <= 5) return 5 * mag;
    return 10 * mag;
  }

  let graphGeom = null;

  function renderGraph() {
    if (state.activeView !== 'graph' || !state.analysisPanels.graph) return;
    const { w, h, dpr } = resizeCanvasToParent(el.graphCanvas, el.graphWrap);
    const ctx = graphCtx;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const pad = { top: 26, right: 18, bottom: 34, left: 54 };
    const gw = Math.max(60, w - pad.left - pad.right);
    const gh = Math.max(60, h - pad.top - pad.bottom);

    const xMax = Math.max(0.5, state.sim.totalTime);
    const mode = state.activeGraph;

    // y 범위 계산
    let yMin = 0;
    let yMax = 1;
    const tracks = state.compare && state.sim.b ? [state.sim.a, state.sim.b] : [state.sim.a];

    if (mode === 'h') {
      yMin = 0;
      yMax = state.sim.maxHeight * 1.08;
    } else if (mode === 'v') {
      let mn = 0;
      let mx = 0;
      tracks.forEach(tr => tr.samples.forEach(s => {
        if (s.v < mn) mn = s.v;
        if (s.v > mx) mx = s.v;
      }));
      const span = Math.max(4, mx - mn);
      yMin = mn - span * 0.08;
      yMax = mx + span * 0.08;
    } else if (mode === 'speed') {
      let mx = 1;
      tracks.forEach(tr => tr.samples.forEach(s => {
        if (Math.abs(s.v) > mx) mx = Math.abs(s.v);
      }));
      yMin = 0;
      yMax = mx * 1.12;
    } else if (mode === 'a') {
      yMin = -state.g * 1.15;
      yMax = Math.max(1.5, state.g * 0.2);
    } else if (mode === 'e') {
      yMin = 0;
      yMax = Math.max(0.5, state.sim.a.initialEnergy * 1.12);
    }

    const tToX = (t) => pad.left + (t / xMax) * gw;
    const yToPy = (val) => pad.top + gh - ((val - yMin) / (yMax - yMin)) * gh;
    graphGeom = { pad, gw, gh, xMax, yMin, yMax, tToX, yToPy };

    // 그리드 & 눈금
    const xStep = niceStep(xMax, 6);
    const yStep = niceStep(yMax - yMin, 5);

    ctx.font = '600 10.5px Pretendard, Malgun Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let tx = 0; tx <= xMax + xStep * 0.01; tx += xStep) {
      if (tx > xMax * 1.001) break;
      const px = tToX(tx);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + gh);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.fillText(tx.toFixed(xStep < 1 ? 1 : 0), px, pad.top + gh + 6);
    }

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const yStart = Math.ceil(yMin / yStep) * yStep;
    for (let yv = yStart; yv <= yMax + yStep * 0.01; yv += yStep) {
      if (yv > yMax * 1.001) break;
      const py = yToPy(yv);
      const isZero = Math.abs(yv) < 1e-6;
      ctx.strokeStyle = isZero ? '#94a3b8' : '#e2e8f0';
      ctx.lineWidth = isZero ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + gw, py);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      const decimals = yStep < 0.2 ? 2 : yStep < 2 ? 1 : 0;
      ctx.fillText(yv.toFixed(decimals), pad.left - 7, py);
    }

    // 축 라벨
    ctx.fillStyle = '#334155';
    ctx.font = '700 11px Pretendard, Malgun Gothic, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('시간 t (s)', pad.left + gw / 2, h - 4);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(GRAPH_META[mode].label, pad.left, 7);

    // 종단 속도 기준 점선 (공기 중, v 또는 speed)
    if (state.air && (mode === 'v' || mode === 'speed')) {
      const drawVtLine = (tr, color, lbl) => {
        if (!tr || !tr.vt) return;
        const val = mode === 'v' ? -tr.vt : tr.vt;
        if (val < yMin || val > yMax) return;
        const py = yToPy(val);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.45;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pad.left, py);
        ctx.lineTo(pad.left + gw, py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.78;
        ctx.font = '700 9.5px Pretendard, Malgun Gothic, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`${lbl} 종단 ${tr.vt.toFixed(1)}`, pad.left + gw - 3, py - 2);
        ctx.restore();
      };
      drawVtLine(state.sim.a, '#2563eb', state.compare ? 'A' : '');
      if (state.compare && state.sim.b) drawVtLine(state.sim.b, '#ea580c', 'B');
    }

    // 축 테두리
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(pad.left, pad.top, gw, gh);

    // 전체 예상 곡선 (연한 점선 가이드)
    if (mode === 'e') {
      drawEnergyCurves(ctx, state.sim.a, state.t, tToX, yToPy, true);
      drawEnergyCurves(ctx, state.sim.a, state.t, tToX, yToPy, false);
    } else {
      drawSeries(ctx, state.sim.a, mode, state.sim.totalTime, tToX, yToPy, 'rgba(37, 99, 235, 0.2)', 1.5, [3, 4]);
      if (state.compare && state.sim.b) {
        drawSeries(ctx, state.sim.b, mode, state.sim.totalTime, tToX, yToPy, 'rgba(234, 88, 12, 0.2)', 1.5, [3, 4]);
      }

      // 현재 시각까지 실선 곡선
      drawSeries(ctx, state.sim.a, mode, state.t, tToX, yToPy, '#2563eb', 2.6, []);
      if (state.compare && state.sim.b) {
        drawSeries(ctx, state.sim.b, mode, state.t, tToX, yToPy, '#ea580c', 2.6, []);
      }

      // 현재 시점 마커
      drawCurrentDot(ctx, state.sim.a, mode, state.t, tToX, yToPy, '#2563eb');
      if (state.compare && state.sim.b) {
        drawCurrentDot(ctx, state.sim.b, mode, state.t, tToX, yToPy, '#ea580c');
      }
    }

    // 범례 (우측 상단)
    drawGraphLegend(ctx, pad.left + gw, 8, mode);

    // 호버 크로스헤어
    if (state.hoverT !== null && state.hoverT >= 0 && state.hoverT <= xMax) {
      const hx = tToX(state.hoverT);
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + gh);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawSeries(ctx, track, mode, maxT, tToX, yToPy, color, lineWidth, dash) {
    if (!track || track.samples.length === 0) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.setLineDash(dash);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < track.samples.length; i++) {
      const s = track.samples[i];
      if (s.t > maxT) break;
      const px = tToX(s.t);
      const py = yToPy(getGraphValue(s, mode));
      if (!started) {
        ctx.moveTo(px, py);
        started = true;
      } else {
        ctx.lineTo(px, py);
      }
    }
    // 마지막 보간 점
    if (maxT > 0 && maxT <= track.endTime) {
      const cur = sampleAtTime(track, maxT);
      const px = tToX(maxT);
      const py = yToPy(getGraphValue(cur, mode));
      if (!started) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawEnergyCurves(ctx, track, maxT, tToX, yToPy, isPreview) {
    const limitT = isPreview ? track.endTime : Math.min(maxT, track.endTime);
    const alpha = isPreview ? 0.2 : 1;
    const lw = isPreview ? 1.4 : 2.3;
    const dash = isPreview ? [3, 4] : [];

    const specs = [
      { key: 'ep', color: '#7c3aed' },
      { key: 'ek', color: '#2563eb' },
      { key: 'em', color: '#0f172a' }
    ];

    specs.forEach(({ key, color }) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < track.samples.length; i++) {
        const s = track.samples[i];
        if (s.t > limitT) break;
        const px = tToX(s.t);
        const py = yToPy(s[key]);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      if (!isPreview && limitT > 0) {
        const cur = sampleAtTime(track, limitT);
        ctx.lineTo(tToX(limitT), yToPy(cur[key]));
      }
      ctx.stroke();
      ctx.restore();
    });

    if (!isPreview) {
      const cur = sampleAtTime(track, Math.min(maxT, track.endTime));
      specs.forEach(({ key, color }) => {
        ctx.save();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(tToX(Math.min(maxT, track.endTime)), yToPy(cur[key]), 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      });
    }
  }

  function drawCurrentDot(ctx, track, mode, curT, tToX, yToPy, color) {
    const tPlot = Math.min(curT, track.endTime);
    const s = sampleAtTime(track, tPlot);
    const px = tToX(tPlot);
    const py = yToPy(getGraphValue(s, mode));
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  function drawGraphLegend(ctx, rightX, topY, mode) {
    ctx.save();
    ctx.font = '700 10.5px Pretendard, Malgun Gothic, sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'right';

    const items = mode === 'e'
      ? [
          { label: '합(Em)', color: '#0f172a' },
          { label: '운동(Ek)', color: '#2563eb' },
          { label: '위치(Ep)', color: '#7c3aed' }
        ]
      : state.compare
        ? [
            { label: `B ${state.objB.name}`, color: '#ea580c' },
            { label: `A ${state.objA.name}`, color: '#2563eb' }
          ]
        : [{ label: `A ${state.objA.name}`, color: '#2563eb' }];

    let cursorX = rightX;
    items.forEach(item => {
      const tw = ctx.measureText(item.label).width;
      ctx.fillStyle = '#334155';
      ctx.fillText(item.label, cursorX, topY);
      ctx.fillStyle = item.color;
      ctx.fillRect(cursorX - tw - 15, topY + 4, 11, 3.2);
      cursorX -= tw + 26;
    });
    ctx.restore();
  }

  // -----------------------------
  // 측정 데이터 표 & CSV 내보내기
  // -----------------------------
  function getRecordTimes() {
    const dt = state.strobeDt;
    const total = state.sim.totalTime;
    const set = new Set([0]);
    for (let t = dt; t < total; t += dt) {
      set.add(Number(t.toFixed(4)));
    }
    if (state.sim.a.landed) set.add(Number(state.sim.a.hitTime.toFixed(4)));
    if (state.sim.b && state.sim.b.landed) set.add(Number(state.sim.b.hitTime.toFixed(4)));
    return Array.from(set).sort((x, y) => x - y);
  }

  function renderTable() {
    if (state.compare && state.sim.b) {
      el.tableHead.innerHTML = `
        <tr>
          <th>t (s)</th>
          <th class="col-a">h<sub>A</sub> (m)</th>
          <th class="col-a">v<sub>A</sub> (m/s)</th>
          <th class="col-b">h<sub>B</sub> (m)</th>
          <th class="col-b">v<sub>B</sub> (m/s)</th>
        </tr>`;
    } else {
      el.tableHead.innerHTML = `
        <tr>
          <th>t (s)</th>
          <th>h<sub>A</sub> (m)</th>
          <th>Δy<sub>A</sub> (m)</th>
          <th>v<sub>A</sub> (m/s)</th>
          <th>a<sub>A</sub> (m/s²)</th>
        </tr>`;
    }

    const times = getRecordTimes();
    const rows = times.map(tt => {
      const sA = sampleAtTime(state.sim.a, tt);
      const isImpactA = state.sim.a.landed && Math.abs(tt - state.sim.a.hitTime) < 0.001;
      const isImpactB = state.sim.b && state.sim.b.landed && Math.abs(tt - state.sim.b.hitTime) < 0.001;
      const cls = isImpactA || isImpactB ? ' class="impact-row"' : '';
      const vADisp = isImpactA ? state.sim.a.hitVelocity : sA.v;

      if (state.compare && state.sim.b) {
        const sB = sampleAtTime(state.sim.b, tt);
        const vBDisp = isImpactB ? state.sim.b.hitVelocity : sB.v;
        return `<tr${cls}>
          <td>${tt.toFixed(2)}</td>
          <td class="col-a">${fmtNum(sA.y)}</td>
          <td class="col-a">${fmtNum(vADisp)}</td>
          <td class="col-b">${fmtNum(sB.y)}</td>
          <td class="col-b">${fmtNum(vBDisp)}</td>
        </tr>`;
      }

      return `<tr${cls}>
        <td>${tt.toFixed(2)}</td>
        <td>${fmtNum(sA.y)}</td>
        <td>${fmtNum(sA.dy)}</td>
        <td>${fmtNum(vADisp)}</td>
        <td>${fmtNum(sA.a)}</td>
      </tr>`;
    });

    el.tableBody.innerHTML = rows.join('');
  }

  function exportCsv() {
    const times = getRecordTimes();
    const lines = [];
    if (state.compare && state.sim.b) {
      lines.push(`시간(s),A높이(m),A속도(m/s),A가속도(m/s2),B높이(m),B속도(m/s),B가속도(m/s2)`);
      times.forEach(tt => {
        const sA = sampleAtTime(state.sim.a, tt);
        const sB = sampleAtTime(state.sim.b, tt);
        const isImpactA = state.sim.a.landed && Math.abs(tt - state.sim.a.hitTime) < 0.001;
        const isImpactB = state.sim.b.landed && Math.abs(tt - state.sim.b.hitTime) < 0.001;
        lines.push([
          tt.toFixed(3),
          sA.y.toFixed(3),
          (isImpactA ? state.sim.a.hitVelocity : sA.v).toFixed(3),
          sA.a.toFixed(3),
          sB.y.toFixed(3),
          (isImpactB ? state.sim.b.hitVelocity : sB.v).toFixed(3),
          sB.a.toFixed(3)
        ].join(','));
      });
    } else {
      lines.push(`시간(s),높이(m),낙하거리(m),속도(m/s),가속도(m/s2),위치에너지(J),운동에너지(J),역학적에너지(J)`);
      times.forEach(tt => {
        const sA = sampleAtTime(state.sim.a, tt);
        const isImpactA = state.sim.a.landed && Math.abs(tt - state.sim.a.hitTime) < 0.001;
        const vDisp = isImpactA ? state.sim.a.hitVelocity : sA.v;
        lines.push([
          tt.toFixed(3),
          sA.y.toFixed(3),
          sA.dy.toFixed(3),
          vDisp.toFixed(3),
          sA.a.toFixed(3),
          sA.ep.toFixed(3),
          (isImpactA ? 0.5 * state.sim.a.mass * vDisp * vDisp : sA.ek).toFixed(3),
          sA.em.toFixed(3)
        ].join(','));
      });
    }

    const csv = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `낙하운동_측정기록_${state.air ? '공기중' : '진공'}_${state.h0}m.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // -----------------------------
  // 재생 루프
  // -----------------------------
  function renderAll() {
    updateTelemetry();
    updatePlayButton();
    renderStage();
    renderGraph();
  }

  function startAnimation() {
    if (state.playing) return;
    if (state.t >= state.sim.totalTime - 1e-4) {
      state.t = 0;
    }
    state.playing = true;
    state.lastFrameMs = performance.now();
    updatePlayButton();
    state.rafId = requestAnimationFrame(tick);
  }

  function pauseAnimation() {
    state.playing = false;
    if (state.rafId !== null) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    updatePlayButton();
  }

  function resetPlayback(shouldRender = true) {
    pauseAnimation();
    state.t = 0;
    if (shouldRender) renderAll();
  }

  function tick(nowMs) {
    if (!state.playing) return;
    const elapsedSec = Math.min(0.05, (nowMs - state.lastFrameMs) / 1000);
    state.lastFrameMs = nowMs;

    state.t += elapsedSec * state.speed;
    if (state.t >= state.sim.totalTime) {
      state.t = state.sim.totalTime;
      pauseAnimation();
      renderAll();
      return;
    }

    renderAll();
    state.rafId = requestAnimationFrame(tick);
  }

  function applyObjectPreset(target, presetKey) {
    const p = OBJECT_PRESETS[presetKey];
    if (!p) return;
    target.type = presetKey;
    target.name = p.name;
    if (presetKey !== 'custom') {
      target.mass = p.mass;
      target.dragK = p.dragK;
    }
  }

  function applyScenario(key) {
    const sc = SCENARIO_PRESETS[key];
    if (!sc) return;
    state.air = sc.air;
    state.g = sc.g;
    state.h0 = sc.h0;
    state.v0 = sc.v0;
    state.compare = sc.compare;
    state.strobeDt = sc.strobeDt;
    state.activeGraph = sc.graph;
    applyObjectPreset(state.objA, sc.a.type);
    applyObjectPreset(state.objB, sc.b.type);

    el.presetBtns.forEach(b => b.classList.toggle('active', b.dataset.preset === key));
    syncControlInputs();
    recomputeSimulation();
  }

  // -----------------------------
  // 이벤트 바인딩
  // -----------------------------
  function setAnalysisMenuOpen(open) {
    el.analysisMenu.classList.toggle('hidden', !open);
    el.analysisMenuBtn.setAttribute('aria-expanded', String(open));
  }

  function activateView(view) {
    state.activeView = view;
    el.tabBtns.forEach(b => {
      const active = b.dataset.view === view;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    el.tabContents.forEach(c => {
      c.classList.toggle('active', c.id === `view-${view}`);
    });
  }

  function syncAnalysisPanels(preferredView = null) {
    const p = state.analysisPanels;
    const tabKeys = ['graph', 'table', 'concepts'];
    const openTabs = tabKeys.filter(k => p[k]);
    const showTelemetry = Boolean(p.telemetry);
    const showTabs = openTabs.length > 0;
    const anyOpen = showTelemetry || showTabs;
    const openCount = (showTelemetry ? 1 : 0) + openTabs.length;

    // 상단 버튼 배지 및 체크박스 동기화
    el.analysisCheckboxes.forEach(cb => {
      cb.checked = Boolean(p[cb.dataset.panel]);
    });
    el.analysisCount.textContent = String(openCount);
    el.analysisCount.classList.toggle('hidden', openCount === 0);
    el.analysisMenuBtn.classList.toggle('has-open', anyOpen);

    // 컬럼 / 패널 표시 토글
    el.workspace.classList.toggle('analysis-closed', !anyOpen);
    el.analysisColumn.classList.toggle('hidden', !anyOpen);
    el.analysisColumn.classList.toggle('single-pane', showTelemetry !== showTabs);
    el.telemetryPanel.classList.toggle('hidden', !showTelemetry);
    el.analysisTabsPanel.classList.toggle('hidden', !showTabs);

    // 열린 탭만 탭 바에 표시
    el.tabBtns.forEach(btn => {
      const key = btn.dataset.view;
      btn.classList.toggle('hidden', !p[key]);
    });

    if (showTabs) {
      if (preferredView && p[preferredView]) {
        activateView(preferredView);
      } else if (!p[state.activeView]) {
        activateView(openTabs[0]);
      } else {
        activateView(state.activeView);
      }
    }

    if (state.sim) {
      updateResultBanner();
      renderStage();
      renderGraph();
      requestAnimationFrame(() => {
        renderStage();
        renderGraph();
      });
    }
  }

  function bindEvents() {
    // 실시간 분석 창 선택 드롭다운
    el.analysisMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = el.analysisMenu.classList.contains('hidden');
      setAnalysisMenuOpen(willOpen);
    });

    el.analysisCheckboxes.forEach(cb => {
      cb.addEventListener('change', () => {
        const key = cb.dataset.panel;
        state.analysisPanels[key] = cb.checked;
        syncAnalysisPanels(cb.checked && key !== 'telemetry' ? key : null);
      });
    });

    el.openAllAnalysisBtn.addEventListener('click', () => {
      state.analysisPanels.telemetry = true;
      state.analysisPanels.graph = true;
      state.analysisPanels.table = true;
      state.analysisPanels.concepts = true;
      syncAnalysisPanels('graph');
    });

    el.closeAllAnalysisBtn.addEventListener('click', () => {
      state.analysisPanels.telemetry = false;
      state.analysisPanels.graph = false;
      state.analysisPanels.table = false;
      state.analysisPanels.concepts = false;
      syncAnalysisPanels();
      setAnalysisMenuOpen(false);
    });

    el.closeTelemetryBtn.addEventListener('click', () => {
      state.analysisPanels.telemetry = false;
      syncAnalysisPanels();
    });

    el.closeAnalysisTabsBtn.addEventListener('click', () => {
      state.analysisPanels.graph = false;
      state.analysisPanels.table = false;
      state.analysisPanels.concepts = false;
      syncAnalysisPanels();
    });

    document.addEventListener('click', (e) => {
      if (!el.analysisMenuWrap.contains(e.target)) {
        setAnalysisMenuOpen(false);
      }
    });

    el.presetBtns.forEach(btn => {
      btn.addEventListener('click', () => applyScenario(btn.dataset.preset));
    });

    el.compareToggle.addEventListener('change', () => {
      clearActivePreset();
      state.compare = el.compareToggle.checked;
      syncControlInputs();
      recomputeSimulation();
    });

    el.airBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        clearActivePreset();
        state.air = btn.dataset.air === 'true';
        syncControlInputs();
        recomputeSimulation();
      });
    });

    el.gravityChips.forEach(chip => {
      chip.addEventListener('click', () => {
        clearActivePreset();
        state.g = parseFloat(chip.dataset.g);
        syncControlInputs();
        recomputeSimulation();
      });
    });

    el.gravitySlider.addEventListener('input', () => {
      clearActivePreset();
      state.g = parseFloat(el.gravitySlider.value);
      syncControlInputs();
      recomputeSimulation();
    });

    el.heightSlider.addEventListener('input', () => {
      clearActivePreset();
      state.h0 = parseFloat(el.heightSlider.value);
      syncControlInputs();
      recomputeSimulation();
    });

    el.velocitySlider.addEventListener('input', () => {
      clearActivePreset();
      state.v0 = parseFloat(el.velocitySlider.value);
      syncControlInputs();
      recomputeSimulation();
    });

    el.v0QuickBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        clearActivePreset();
        state.v0 = parseFloat(btn.dataset.v0);
        syncControlInputs();
        recomputeSimulation();
      });
    });

    // 물체 A
    el.presetA.addEventListener('change', () => {
      clearActivePreset();
      applyObjectPreset(state.objA, el.presetA.value);
      syncControlInputs();
      recomputeSimulation();
    });
    el.massA.addEventListener('input', () => {
      clearActivePreset();
      state.objA.type = 'custom';
      state.objA.name = '사용자 정의';
      state.objA.mass = parseFloat(el.massA.value);
      syncControlInputs();
      recomputeSimulation();
    });
    el.dragA.addEventListener('input', () => {
      clearActivePreset();
      state.objA.type = 'custom';
      state.objA.name = '사용자 정의';
      state.objA.dragK = parseFloat(el.dragA.value);
      syncControlInputs();
      recomputeSimulation();
    });

    // 물체 B
    el.presetB.addEventListener('change', () => {
      clearActivePreset();
      applyObjectPreset(state.objB, el.presetB.value);
      syncControlInputs();
      recomputeSimulation();
    });
    el.massB.addEventListener('input', () => {
      clearActivePreset();
      state.objB.type = 'custom';
      state.objB.name = '사용자 정의';
      state.objB.mass = parseFloat(el.massB.value);
      syncControlInputs();
      recomputeSimulation();
    });
    el.dragB.addEventListener('input', () => {
      clearActivePreset();
      state.objB.type = 'custom';
      state.objB.name = '사용자 정의';
      state.objB.dragK = parseFloat(el.dragB.value);
      syncControlInputs();
      recomputeSimulation();
    });

    // 시각화 옵션
    el.showStrobe.addEventListener('change', () => {
      state.showStrobe = el.showStrobe.checked;
      syncControlInputs();
      renderStage();
    });
    el.showVelocity.addEventListener('change', () => {
      state.showVelocity = el.showVelocity.checked;
      renderStage();
    });
    el.showForces.addEventListener('change', () => {
      state.showForces = el.showForces.checked;
      renderStage();
    });
    el.showLabels.addEventListener('change', () => {
      state.showLabels = el.showLabels.checked;
      renderStage();
    });
    el.strobeChips.forEach(chip => {
      chip.addEventListener('click', () => {
        state.strobeDt = parseFloat(chip.dataset.dt);
        syncControlInputs();
        renderTable();
        renderStage();
      });
    });

    // 재생 제어
    el.playBtn.addEventListener('click', () => {
      if (state.playing) pauseAnimation();
      else startAnimation();
    });
    el.resetBtn.addEventListener('click', () => resetPlayback(true));
    el.stepBackBtn.addEventListener('click', () => {
      pauseAnimation();
      state.t = Math.max(0, state.t - 0.05);
      renderAll();
    });
    el.stepFwdBtn.addEventListener('click', () => {
      pauseAnimation();
      state.t = Math.min(state.sim.totalTime, state.t + 0.05);
      renderAll();
    });
    el.speedBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        state.speed = parseFloat(btn.dataset.speed);
        el.speedBtns.forEach(b => b.classList.toggle('active', b === btn));
      });
    });
    el.timeScrubber.addEventListener('input', () => {
      pauseAnimation();
      state.t = Math.min(state.sim.totalTime, Math.max(0, parseFloat(el.timeScrubber.value)));
      renderAll();
    });

    // 탭 전환
    el.tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        activateView(view);
        if (view === 'graph') renderGraph();
      });
    });

    el.graphPills.forEach(pill => {
      pill.addEventListener('click', () => {
        state.activeGraph = pill.dataset.graph;
        syncControlInputs();
        renderGraph();
      });
    });

    // 그래프 호버 툴팁
    el.graphCanvas.addEventListener('mousemove', (e) => {
      if (!graphGeom) return;
      const rect = el.graphCanvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const { pad, gw, gh, xMax } = graphGeom;

      if (mx < pad.left || mx > pad.left + gw || my < pad.top || my > pad.top + gh) {
        state.hoverT = null;
        el.graphTooltip.classList.add('hidden');
        renderGraph();
        return;
      }

      const tt = ((mx - pad.left) / gw) * xMax;
      state.hoverT = tt;
      const sA = sampleAtTime(state.sim.a, tt);
      let html = `<strong>t = ${tt.toFixed(2)} s</strong>`;

      if (state.activeGraph === 'e') {
        html += `<br>E<sub>p</sub>: ${fmtEnergy(sA.ep)}`;
        html += `<br>E<sub>k</sub>: ${fmtEnergy(sA.ek)}`;
        html += `<br>합 E<sub>m</sub>: ${fmtEnergy(sA.em)}`;
      } else {
        const unit = state.activeGraph === 'h' ? 'm' : state.activeGraph === 'a' ? 'm/s²' : 'm/s';
        html += `<br><span style="color:#93c5fd">A(${state.objA.name}):</span> ${fmtNum(getGraphValue(sA, state.activeGraph))} ${unit}`;
        if (state.compare && state.sim.b) {
          const sB = sampleAtTime(state.sim.b, tt);
          html += `<br><span style="color:#fdba74">B(${state.objB.name}):</span> ${fmtNum(getGraphValue(sB, state.activeGraph))} ${unit}`;
        }
      }

      el.graphTooltip.innerHTML = html;
      el.graphTooltip.classList.remove('hidden');

      const tipW = el.graphTooltip.offsetWidth || 130;
      const leftPos = mx + 14 + tipW > rect.width ? mx - tipW - 12 : mx + 14;
      const topPos = Math.max(8, Math.min(rect.height - 68, my - 14));
      el.graphTooltip.style.left = `${leftPos}px`;
      el.graphTooltip.style.top = `${topPos}px`;
      renderGraph();
    });

    el.graphCanvas.addEventListener('mouseleave', () => {
      state.hoverT = null;
      el.graphTooltip.classList.add('hidden');
      renderGraph();
    });

    el.exportCsvBtn.addEventListener('click', exportCsv);

    // 단축키
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        setAnalysisMenuOpen(false);
        return;
      }
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (state.playing) pauseAnimation();
        else startAnimation();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        pauseAnimation();
        state.t = Math.min(state.sim.totalTime, state.t + 0.05);
        renderAll();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        pauseAnimation();
        state.t = Math.max(0, state.t - 0.05);
        renderAll();
      } else if (e.key === 'r' || e.key === 'R') {
        resetPlayback(true);
      }
    });

    // 리사이즈 대응
    window.addEventListener('resize', () => {
      renderStage();
      renderGraph();
    });
  }

  // 초기화 실행
  bindEvents();
  syncControlInputs();
  syncAnalysisPanels();
  recomputeSimulation();
})();
