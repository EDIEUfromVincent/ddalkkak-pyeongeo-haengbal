/* 평어·행발 생성 엔진 (규칙 기반, 서버·API 없음)
   근거: 2026 학교생활기록부 기재요령(초), 2022 개정 초등 성취수준, 행발 영역·행동 목록(학년군별), 문장뱅크 규격 */
(function (root) {
  'use strict';

  /* ---------- 한글 활용 ---------- */
  const jong = ch => { if (!ch) return -1; const c = ch.charCodeAt(0) - 0xAC00; return c >= 0 && c < 11172 ? c % 28 : -1; };
  const setJong = (ch, j) => { const c = ch.charCodeAt(0) - 0xAC00; return String.fromCharCode(0xAC00 + c - (c % 28) + j); };
  const lastHan = w => { const m = String(w).replace(/[\s.,)'’”"\]]+$/, ''); return m[m.length - 1] || ''; };
  const has = w => { const j = jong(lastHan(w)); return j > 0; };
  const josa = (w, a, b) => {
    const ch = lastHan(w);
    if (/[0-9]/.test(ch)) return '013678'.includes(ch) ? a : b;
    if (jong(ch) < 0) return b;
    if (a === '으로') return (jong(ch) > 0 && jong(ch) !== 8) ? '으로' : '로';
    return jong(ch) > 0 ? a : b;
  };
  const J = (w, a, b) => w + josa(w, a, b);

  // 불규칙 용언 (어간 끝 음절 기준)
  const IRR = {
    '듣': { n: '들음', c: '들을', a: '듣는', m: '들으며', r: '들으려고' },
    '걷': { n: '걸음', c: '걸을', a: '걷는', m: '걸으며', r: '걸으려고' },
    '묻': { n: '물음', c: '물을', a: '묻는', m: '물으며', r: '물으려고' },
    '닫': null,
    '돕': { n: '도움', c: '도울', a: '돕는', m: '도우며', r: '도우려고' },
    '짓': { n: '지음', c: '지을', a: '짓는', m: '지으며', r: '지으려고' },
    '잇': { n: '이음', c: '이을', a: '잇는', m: '이으며', r: '이으려고' },
    '붓': { n: '부음', c: '부을', a: '붓는', m: '부으며', r: '부으려고' }
  };
  const irrOf = stem => {
    if (/깨닫$/.test(stem)) return { n: stem.slice(0, -1) + '달음', c: stem.slice(0, -1) + '달을', a: stem + '는', m: stem.slice(0, -1) + '달으며', r: stem.slice(0, -1) + '달으려고' };
    const l = stem[stem.length - 1]; const t = IRR[l];
    if (!t) return null;
    const pre = stem.slice(0, -1);
    const o = {}; for (const k in t) o[k] = pre + t[k]; return o;
  };
  const gat = s => s.endsWith('갖') ? s.slice(0, -1) + '가지' : s;
  const V = {
    nom(s) { s = gat(s); const r = irrOf(s); if (r) return r.n; const l = s[s.length - 1], j = jong(l); if (j === 0) return s.slice(0, -1) + setJong(l, 16); if (j === 8) return s.slice(0, -1) + setJong(l, 10); return s + '음'; },
    canW(s) { s = gat(s); const r = irrOf(s); if (r) return r.c; const l = s[s.length - 1], j = jong(l); if (j === 0) return s.slice(0, -1) + setJong(l, 8); if (j === 8) return s; return s + '을'; },
    can(s) { return V.canW(s) + ' 수 있음'; },
    canConn(s) { return V.canW(s) + ' 수 있으며'; },
    adn(s) { const r = irrOf(s); if (r) return r.a; const l = s[s.length - 1]; if (jong(l) === 8) return s.slice(0, -1) + setJong(l, 0) + '는'; return s + '는'; },
    conn(s) { s = gat(s); const r = irrOf(s); if (r) return r.m; const j = jong(s[s.length - 1]); return s + (j === 0 || j === 8 ? '며' : '으며'); },
    go(s) { return s + '고'; },
    ki(s) { return s + '기'; },
    ryeo(s) { s = gat(s); const r = irrOf(s); if (r) return r.r; const j = jong(s[s.length - 1]); return s + (j === 0 || j === 8 ? '려고' : '으려고'); }
  };

  const L_KEEP_EXACT = new Set(['알', '놀', '풀', '열', '걸', '밀', '빌', '울', '팔', '늘', '들', '살']);
  const L_KEEP_END = ['만들', '흔들', '이끌', '어울리'];
  const RESTORE = { '만드': '만들', '이끄': '이끌', '흔드': '흔들', '아': '알', '노': '놀', '느': '늘', '푸': '풀' };
  function restoreL(base, wholeWord) {
    for (const k of ['만드', '이끄', '흔드']) if (base.endsWith(k)) return base.slice(0, -k.length) + RESTORE[k];
    if (RESTORE[wholeWord] && wholeWord.length === 1) return RESTORE[wholeWord];
    return base;
  }
  const CAN_IRR = { '들을': '듣', '걸을': '걷', '도울': '돕', '지을': '짓', '물을': '묻', '이을': '잇', '깨달을': '깨닫' };
  function canToStem(X) {
    for (const k in CAN_IRR) if (X.endsWith(k)) return X.slice(0, -k.length) + CAN_IRR[k];
    if (X.length >= 2 && X.endsWith('을') && jong(X[X.length - 2]) > 0) return X.slice(0, -1);
    const l = X[X.length - 1];
    if (jong(l) === 8) {
      if (L_KEEP_EXACT.has(X) || L_KEEP_END.some(e => X.endsWith(e))) return X;
      return X.slice(0, -1) + setJong(l, 0);
    }
    return X;
  }
  function daToStem(W) {
    if (W.endsWith('는다')) return W.slice(0, -2);
    if (W.length >= 2 && jong(W[W.length - 2]) === 4) {
      const pre = W.slice(0, -2) + setJong(W[W.length - 2], 0);
      return restoreL(pre, W.length === 2 ? setJong(W[0], 0) : '');
    }
    return W.slice(0, -1);
  }
  function kiToStem(W) { const b = W.slice(0, -1); return restoreL(b, b); }
  function nomToStem(W) {
    const l = W[W.length - 1], j = jong(l);
    if (l === '음' && W.length > 1) { const p = W.slice(0, -1); if (p.endsWith('들')) return p.slice(0, -1) + '듣'; return p; }
    if (j === 16) return W.slice(0, -1) + setJong(l, 0);
    if (j === 10) return W.slice(0, -1) + setJong(l, 8);
    return null;
  }

  // 문장 → {body, stem} (마지막 서술어 어간)
  function parseClause(sent) {
    if (!sent) return null;
    let s = String(sent).trim().replace(/\s+/g, ' ').replace(/[.。]+$/, '').trim();
    if (!s) return null;
    const w = s.split(' ');
    let body, stem;
    if (w.length >= 3 && w[w.length - 2] === '수' && /^있(다|음)$/.test(w[w.length - 1])) {
      stem = canToStem(w[w.length - 3]); body = w.slice(0, -3).join(' ');
    } else {
      const W = w[w.length - 1]; body = w.slice(0, -1).join(' ');
      if (/다$/.test(W)) stem = daToStem(W);
      else if (/기$/.test(W)) stem = kiToStem(W);
      else if (/[가-힣]$/.test(W) && (jong(W[W.length - 1]) === 16 || jong(W[W.length - 1]) === 10)) stem = nomToStem(W);
      else return null;
    }
    if (!stem) return null;
    return { body, stem, src: s };
  }
  // 연결어미로 끝나는 앞부분 → 절
  function connPartToClause(part) {
    let s = part.trim().replace(/,$/, '');
    const w = s.split(' '); const W = w[w.length - 1]; const body = w.slice(0, -1).join(' ');
    let stem = null;
    if (/들으며$/.test(W)) stem = W.slice(0, -3) + '듣';
    else if (/(으며)$/.test(W)) stem = W.slice(0, -2);
    else if (/며$/.test(W)) stem = W.slice(0, -1);
    else if (/하고$/.test(W) || /[가-힣]고$/.test(W)) stem = W.slice(0, -1);
    else if (/하여$/.test(W)) stem = W.slice(0, -2) + '하';
    if (!stem || stem.length < 1) return null;
    return { body, stem, src: s };
  }
  const PRON = /^(이를|이것|그것|그|이|이러한|그러한|이 과정|그 과정|이들|그들)\s/;
  // 기준 문장의 여러 부분(전체/뒷부분/앞부분)
  function clauseParts(sent) {
    const full = parseClause(sent); if (!full) return [];
    const out = [{ ...full, kind: 'full' }];
    const s = full.src;
    const pieces = s.split(/,\s+/);
    if (pieces.length >= 2) {
      const last = pieces[pieces.length - 1];
      const lp = parseClause(last);
      if (lp && !PRON.test(last) && last.split(' ').length >= 3) out.push({ ...lp, kind: 'last' });
      const first = connPartToClause(pieces[0]);
      if (first && pieces[0].split(' ').length >= 3) out.push({ ...first, kind: 'first' });
    }
    return out;
  }
  const C = {
    with(cl, form, adv) {
      if (!cl) return '';
      const body = cl.body || '';
      adv = adv || cl._adv;
      const a = adv && !body.includes(adv) ? adv : '';
      if (!a) return (body ? body + ' ' : '') + V[form](cl.stem);
      const lw = body.split(' ').pop() || '';
      // 목적어·부사어 바로 뒤에서만 서술어 앞에 넣고, 아니면 절 맨 앞에 둔다
      if (!body || /(을|를|에|에서|로|으로|과|와|게|히|도|만|께|이|가)$/.test(lw)) return (body ? body + ' ' : '') + a + ' ' + V[form](cl.stem);
      return a + ' ' + body + ' ' + V[form](cl.stem);
    }
  };

  /* ---------- 난수 ---------- */
  function rng(seed) { let a = (seed >>> 0) || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const shuffle = (r, arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const end = s => { s = s.trim().replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1'); return /[.!?]$/.test(s) ? s : s + '.'; };
  const cap = s => s;

  /* ---------- 교과 평어 ---------- */
  const SUBJ_STRENGTH = {
    '국어': ['국어 활용 능력', '언어 표현력', '글을 읽고 이해하는 힘', '의사소통 능력', '말하고 듣는 힘'],
    '수학': ['수학적 사고력', '문제 해결력', '수학적 추론 능력', '수학적 의사소통 능력', '계산 능력'],
    '사회': ['사회 현상을 탐구하는 힘', '자료를 해석하는 능력', '사회 탐구 역량', '사회적 이해력'],
    '과학': ['과학 탐구 능력', '과학적 사고력', '관찰하고 분석하는 힘', '탐구 역량'],
    '도덕': ['도덕적 판단력', '도덕적 성찰 능력', '바른 가치 판단력', '도덕적 실천 의지'],
    '실과': ['실생활 적용 능력', '실천적 문제 해결력', '생활 기술 역량', '실천 능력'],
    '체육': ['운동 수행 능력', '신체 활동 역량', '움직임 수행 능력', '건강 관리 능력'],
    '음악': ['음악적 표현력', '음악적 감수성', '가창과 연주 능력', '음악 이해력'],
    '미술': ['미적 표현력', '조형 감각', '창의적 표현력', '미술 감상 능력'],
    '영어': ['영어 의사소통 능력', '영어 표현력', '영어 이해력', '영어 활용 능력'],
    '통합교과': ['생활 속 실천 능력', '주변을 탐구하는 힘', '놀이와 표현 능력', '바른 생활 습관'],
    '바른 생활': ['생활 속 실천 능력', '바른 생활 습관'], '슬기로운 생활': ['주변을 탐구하는 힘', '탐구하는 태도'], '즐거운 생활': ['놀이와 표현 능력', '표현하는 힘']
  };
  const strengthOf = subj => SUBJ_STRENGTH[subj] || ['교과 이해력', '학습 역량', '배운 내용을 활용하는 힘'];

  // 풀이 장면은 수학·과학에만 (국어·사회 등에 '풀이 과정'이 섞이지 않게)
  const SOLVE_SUBJ = /수학|과학/, SOLVE_CODE = /\[\d(수|과)/;
  function methodScenes(m, act, subj, code) {
    m = m || ''; const out = [];
    const solve = subj ? SOLVE_SUBJ.test(subj) : SOLVE_CODE.test(code || '');
    if (/서술|지필/.test(m)) {
      out.push('서술형 평가에서', '서술형 문항에서', '글로 답하는 평가에서', '지필 평가에서', '자신의 생각을 글로 밝히며', '글로 설명하는 문항에서', '서술 평가 과정에서');
      if (solve) out.push('풀이 과정을 쓰며', '풀이를 글로 정리하며', '답을 글로 풀어 쓰며');
      else out.push('생각을 글로 정리하며', '근거를 들어 글로 쓰며');
    }
    if (/쓰기 과제/.test(m)) out.push('쓰기 과제에서', '글쓰기 과제를 하며', '직접 글로 써 보며');
    if (/구술/.test(m)) out.push('구술 평가에서', '말하기 평가에서', '친구들 앞에서 말하며', '발표하는 과정에서', '말로 설명하며');
    if (/연주|가창/.test(m)) out.push('가창 실기에서', '연주 실기에서', '노래하고 연주하며', '실기 발표에서');
    else if (/작품/.test(m)) out.push('작품 제작 과정에서', '작품을 만들며', '작품 활동에서', '만들기 활동에서');
    else if (/실기/.test(m)) out.push('실기 평가에서', '직접 해 보는 활동에서', '실기 활동 중', '몸으로 익히는 활동에서');
    if (/보고서|실험|조사/.test(m)) out.push('탐구 보고서에서', '실험 결과를 정리하며', '조사 결과를 보고서로 쓰며', '탐구 활동에서', '실험 과정에서');
    if (/자기평가/.test(m)) out.push('자기평가에서', '활동을 돌아보며', '자기평가 활동에서');
    if (/동료/.test(m)) out.push('동료평가에서', '친구와 서로 평가하며');
    if (/관찰/.test(m)) out.push('수업 활동 중', '모둠 활동에서', '짝 활동에서', '활동 과정에서');
    (act || []).forEach(a => out.push(`‘${a}’ 활동에서`, `‘${a}’ 시간에`));
    out.push('평가 과정에서', '수업 시간에', '배운 내용을 확인하며', '학습 활동에서');
    return out;
  }
  function cleanActs(a) {
    return String(a || '').split(/\s*\/\s*/).map(x => x.trim()).map(x => {
      x = x.replace(/\(\d+\)$/, '').trim();
      if (/다면$/.test(x) || /차시|목표/.test(x)) return '';
      if (/[ㄹ을]까요$/.test(x) || /까요$/.test(x)) {
        const pre = x.replace(/까요$/, ''); const l = pre[pre.length - 1];
        if (pre.endsWith('을')) return pre.slice(0, -1) + '기';
        if (jong(l) === 8) return pre.slice(0, -1) + setJong(l, 0) + '기';
        return pre + '기';
      }
      if (/(해요|어요|아요|봐요)$/.test(x)) {
        if (x.endsWith('해요')) return x.slice(0, -2) + '하기';
        if (x.endsWith('봐요')) return x.slice(0, -2) + '보기';
        return '';
      }
      if (/기$/.test(x)) return x;
      return '';
    }).filter(x => x && x.length >= 6 && x.length <= 26);
  }

  // 평가 항목 준비
  function prepItem(it, idx, subj) {
    const parts = { A: clauseParts(it.A), B: clauseParts(it.B), C: clauseParts(it.C) };
    const E = parseClause(it.e) || parseClause(it.std) || parts.B[0] || null;
    const acts = cleanActs(it.a);
    return { idx, name: it.name || `평가${idx + 1}`, raw: it, parts, E, acts, scenes: methodScenes(it.m, acts, subj || it.subject || it.j, (it.c || '') + ' ' + (it.std || '')), subject: subj || it.subject };
  }
  const LV = { A: '◎', B: '○', C: '△' };
  const NEXT = { B: 'A', C: 'B' };
  const ADV_A = ['스스로', '정확하게', '능숙하게'];
  const ADV_A_EXPR = ['짜임새 있게', '구체적인 근거를 들어'];
  const isExpr = st => /(쓰|말하|발표하|설명하|제시하|표현하|정리하|소개하|이야기하)$/.test(st);
  const hasHelp = cl => cl && /(안내|도움|예시를 참고|절차에 따라|참고하여)/.test(cl.body || '');

  const isAtt = st => /(도전하|참여하|가지|갖|노력하|느끼|즐기|인식하|여기|지니|기르|깨닫|존중하|감상하|실천하)$/.test(st);
  function advA(r, cl) {
    if (cl && isAtt(cl.stem)) return pick(r, ['스스로', '적극적으로']);
    const pool = ADV_A.concat(cl && isExpr(cl.stem) ? ADV_A_EXPR : []); return pick(r, pool);
  }
  function partOf(r, item, lv, prefer) {
    const ps = item.parts[lv]; if (!ps || !ps.length) return item.E;
    if (prefer) { const f = ps.find(p => p.kind === prefer); if (f) return f; }
    const c = pick(r, ps);
    if (c.src.length > 70 && ps.length > 1 && r() < 0.65) return ps.filter(p => p !== c).sort((a, b) => a.src.length - b.src.length)[0];
    return c;
  }

  // ○·△ 문장에는 ◎ 수준 부사(정확하게·능숙하게 등)를 쓰지 않는다: 기준 문장에서 미리 지운다
  const LOW_BAN = '(?:정확하게|정확히|능숙하게|능숙히|막힘없이|완벽하게|탁월하게|뛰어나게|깊이 있게)';
  const LOW_BAN_ADJ = '(?:바르|빠르|고르|알맞|꼼꼼하|차분하|자연스럽|분명하|자세하|정성스럽|자유롭|풍부하)';
  const RE_ADJ_BAN = new RegExp('(' + LOW_BAN_ADJ + ')고 ' + LOW_BAN + '(?=[\\s,.]|$)', 'g');
  const RE_BAN_CONN = /(?:정확|능숙|완벽|탁월)(?:하고|하며) /g;
  const RE_BAN = new RegExp('(^|\\s)' + LOW_BAN + '(?=[\\s,.]|$)', 'g');
  function softenText(t) {
    if (!t) return t;
    t = String(t).replace(RE_ADJ_BAN, '$1게').replace(RE_BAN_CONN, '').replace(RE_BAN, '$1');
    return t.replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').trim();
  }
  function softenClause(cl) {
    if (!cl) return cl;
    const body = softenText(cl.body), src = softenText(cl.src);
    if (body === cl.body && src === cl.src) return cl;
    return Object.assign({}, cl, { body, src });
  }
  function softView(it) {
    if (!it || it._soft) return it && it._soft || it;
    const parts = {};
    Object.keys(it.parts || {}).forEach(k => { parts[k] = (it.parts[k] || []).map(softenClause); });
    it._soft = Object.assign({}, it, { E: softenClause(it.E), parts, scenes: (it.scenes || []).map(softenText) });
    return it._soft;
  }

  // 유형 A 성취형 (1문장)
  const TA = {
    A: [
      (r, it, cl) => `${ctx(r, it)}${C.with(cl, 'can')}`,
      (r, it, cl) => `${C.with(cl, 'adn')} 능력이 뛰어남`,
      (r, it, cl) => `${C.with(cl, 'adn')} 데 능숙함`,
      (r, it, cl) => `${ctx(r, it)}${C.with(cl, 'nom')}`,
      (r, it, cl) => `${C.with(cl, 'adn')} 힘이 돋보임`,
      (r, it, cl) => `${C.with(cl, 'conn')} 높은 성취를 보임`,
      (r, it, cl) => `${C.with(cl, 'adn')} 모습이 두드러짐`,
      (r, it, cl) => `${C.with(cl, 'adn')} 역량을 갖춤`
    ],
    B: [
      (r, it, cl) => `${C.with(cl, 'can')}`,
      (r, it, cl) => `${C.with(cl, 'adn')} 모습을 보임`,
      (r, it, cl) => `대체로 ${C.with(cl, 'nom')}`,
      (r, it, cl) => `${C.with(cl, 'adn')} 기본 능력을 갖춤`,
      (r, it, cl) => `${ctx(r, it)}${C.with(cl, 'can')}`,
      (r, it, cl) => `${C.with(cl, 'adn')} 데 무리가 없음`
    ],
    C: [
      (r, it, cl) => hasHelp(cl) ? `${C.with(cl, 'can')}` : `도움을 받아 ${C.with(cl, 'can')}`,
      (r, it, cl) => `${C.with(cl, 'nom')}`,
      (r, it, cl) => `${C.with(cl, 'adn')} 경험을 쌓고 있음`,
      (r, it, cl) => hasHelp(cl) ? `${C.with(cl, 'adn')} 과정에 참여함` : `안내에 따라 ${C.with(cl, 'adn')} 과정에 참여함`,
      (r, it, cl) => `${C.with(cl, 'ryeo')} 노력하는 모습을 보임`
    ]
  };
  function ctx(r, it) {
    if (r() < 0.45) return '';
    const s = pick(r, it.scenes);
    return s + ' ';
  }

  // 유형 B 장면형 (2문장)
  const TB = {
    A: [
      (r, it, sc) => `${sc} ${C.with(it.E, 'nom', advA(r, it.E))}`,
      (r, it, sc) => `${sc} ${C.with(it.E, 'adn', advA(r, it.E))} 모습이 돋보임`,
      (r, it, sc) => `${sc} ${C.with(partOf(r, it, 'A'), 'nom')}`,
      (r, it, sc) => `${sc} ${C.with(it.E, 'adn')} 과정을 ${pick(r, ['정확하게', '능숙하게', '꼼꼼하게', '막힘없이'])} 해냄`,
      (r, it, sc) => `${sc} ${C.with(partOf(r, it, 'A'), 'adn')} 모습을 보여 줌`,
      (r, it, sc) => `${sc} ${C.with(it.E, 'adn')} 데 ${pick(r, ['능숙함', '막힘이 없음', '자신감을 보임'])}`,
      (r, it, sc) => `${sc} ${C.with(partOf(r, it, 'A'), 'conn')} ${pick(r, ['높은 이해를 드러냄', '우수한 수행을 보임', '깊이 있게 활용함'])}`
    ],
    B: [
      (r, it, sc) => `${sc} ${C.with(it.E, 'can')}`,
      (r, it, sc) => `${sc} 대체로 ${C.with(it.E, 'nom')}`,
      (r, it, sc) => `${sc} ${C.with(it.E, 'adn')} 모습을 보임`,
      (r, it, sc) => `${sc} ${C.with(partOf(r, it, 'B'), 'nom')}`,
      (r, it, sc) => `${sc} ${C.with(partOf(r, it, 'B'), 'adn')} 기본기를 갖춤`,
      (r, it, sc) => `${sc} ${C.with(it.E, 'adn')} 데 ${pick(r, ['무리가 없음', '필요한 기본 능력을 갖춤', '차분히 참여함'])}`,
      (r, it, sc) => `${sc} ${C.with(partOf(r, it, 'B'), 'adn')} 수준에 이름`
    ],
    C: [
      (r, it, sc) => `${sc} 도움을 받아 ${C.with(it.E, 'can')}`,
      (r, it, sc) => `${sc} ${C.with(it.E, 'adn')} 과정에 참여함`,
      (r, it, sc) => { const p = partOf(r, it, 'C'); return `${sc} ${C.with(p, 'nom')}`; },
      (r, it, sc) => `${sc} 안내를 받으며 ${C.with(it.E, 'adn')} 경험을 쌓음`,
      (r, it, sc) => `${sc} ${C.with(it.E, 'ryeo')} 차근차근 노력함`,
      (r, it, sc) => `${sc} ${pick(r, ['선생님의 안내에 따라', '친구의 도움을 받아', '예시를 참고하여'])} ${C.with(it.E, 'nom')}`
    ]
  };

  // 유형 C 마무리형 (3문장)
  const TC_ALL = [
    (r, its, s, subj) => `${subj} 평가 전반에서 고르게 높은 성취를 보이며 ${J(s[0], '이', '가')} 탄탄함`,
    (r, its, s, subj) => `여러 평가에서 고른 성취를 보여 ${J(s[0], '과', '와')} ${J(s[1], '을', '를')} 두루 갖춤`,
    (r, its, s, subj) => { const [x, y] = shuffle(r, its); return y ? `${C.with(x.E, 'adn')} 데 그치지 않고 ${C.with(y.E, 'ki')}까지 안정적으로 해내어 ${J(s[0], '이', '가')} 돋보임` : `${subj} 학습 전반에서 ${J(s[0], '이', '가')} 돋보임`; },
    (r, its, s, subj) => `${subj} 학습 전반에서 ${J(s[0], '이', '가')} 뛰어나 앞으로 더 깊이 있는 배움이 기대됨`,
    (r, its, s, subj) => `모든 평가 영역에서 잘함 수준의 성취를 보여 ${J(s[0], '이', '가')} 돋보임`,
    (r, its, s, subj) => `배운 내용을 평가마다 안정적으로 해내며 ${J(s[0], '과', '와')} ${J(s[1], '이', '가')} 고루 자라고 있음`,
    (r, its, s, subj) => `평가 전 영역에서 잘함 수준을 보여 ${subj} 학습의 기초가 단단하며 ${J(s[0], '이', '가')} 돋보임`,
    (r, its, s, subj) => `${J(s[0], '과', '와')} ${J(s[1], '을', '를')} 고르게 갖추어 ${subj} 시간에 배운 내용을 안정적으로 활용함`,
    (r, its, s, subj) => { const x = pick(r, its); return `${C.with(x.E, 'adn')} 활동을 포함한 모든 평가에서 높은 성취를 보여 ${J(s[0], '이', '가')} 뛰어남`; },
    (r, its, s, subj) => `여러 영역의 평가를 두루 잘 해내어 ${J(s[0], '이', '가')} 탄탄하게 자리 잡음`
  ];
  // 성장 마무리 표현은 3어절 이하 (고정 꼬리가 길면 학생 사이 4어절 중복이 생김)
  const G_END = ['더 자랄 것임', '한층 성장할 것임', '성취가 높아질 것임', '배움이 깊어질 것임', '더욱 발전할 것임', '좋은 성장이 기대됨', '실력이 탄탄해질 것임', '한층 나아갈 것임', '크게 성장할 것임', '폭넓게 성장할 것임', '이해가 깊어질 것임', '더 단단해질 것임', '발전이 기대됨', '성취가 오를 것임'];
  const G_DIR = [
    t => `${C.with(t, 'adn')} 연습을 이어 가면`, t => `${C.with(t, 'adn')} 경험을 쌓으면`, t => `${J(C.with(t, 'ki'), '에', '에')} 꾸준히 도전하면`,
    t => `${C.with(t, 'adn')} 힘을 기르면`, t => `${C.with(t, 'adn')} 데 익숙해지면`, t => `${C.with(t, 'adn')} 단계로 나아가면`,
    t => `앞으로 ${C.with(t, 'adn')} 활동을 늘려 가면`, t => `${J(C.with(t, 'ki'), '을', '를')} 목표로 연습하면`, t => `${C.with(t, 'adn')} 데까지 나아가면`
  ];
  const G_CUR = {
    B: [
      (r, it, cur) => `${C.with(cur, 'canConn')},`, (r, it, cur) => `${C.with(it.E, 'adn')} 기본 능력을 갖추었으며,`,
      (r, it, cur) => `${C.with(cur, 'adn')} 모습을 보이며,`, (r, it, cur) => `대체로 ${C.with(cur, 'conn')}`,
      (r, it, cur) => `${C.with(it.E, 'adn')} 데 무리가 없어,`, (r, it, cur) => `${C.with(cur, 'adn')} 수준에 이르렀으며,`,
      (r, it, cur) => `${C.with(cur, 'adn')} 데 기본기를 갖추었고,`, (r, it, cur) => `기본적으로 ${C.with(cur, 'conn')}`,
      (r, it, cur) => `${J(C.with(it.E, 'ki'), '을', '를')} 대체로 해내며,`, (r, it, cur) => `평가에서 ${C.with(cur, 'adn')} 모습을 보여 주었으며,`
    ],
    C: [
      (r, it, cur) => `도움을 받아 ${C.with(it.E, 'canConn')}`, (r, it, cur) => `${C.with(cur, 'adn')} 단계까지 해낼 수 있으며,`,
      (r, it, cur) => `안내에 따라 ${C.with(it.E, 'adn')} 경험을 쌓고 있으며,`, (r, it, cur) => `${C.with(it.E, 'ryeo')} 노력하는 모습을 보이며,`,
      (r, it, cur) => `도움을 받으며 ${C.with(it.E, 'adn')} 과정에 참여하고 있어,`, (r, it, cur) => `${C.with(cur, 'adn')} 데까지 해내고 있어,`,
      (r, it, cur) => `친구의 도움을 받아 ${C.with(it.E, 'adn')} 경험을 늘리고 있으며,`, (r, it, cur) => `선생님의 안내를 받으며 ${C.with(cur, 'conn')}`,
      (r, it, cur) => `${J(C.with(it.E, 'ki'), '을', '를')} 차근차근 익히고 있으며,`, (r, it, cur) => `예시를 참고하여 ${C.with(it.E, 'adn')} 연습을 이어 가며,`
    ]
  };
  function gTail(r, tgt) {
    for (let k = 0; k < 6; k++) {
      const d = pick(r, G_DIR)(tgt), e = pick(r, G_END);
      if (/나아가/.test(d) && /나아갈/.test(e)) continue;
      if (/단계/.test(d) && /단계/.test(e)) continue;
      if (/나아가/.test(d) && /나아갈/.test(e)) continue;
      return d + ' ' + e;
    }
    return pick(r, G_DIR)(tgt) + ' 더 자랄 것임';
  }
  const TC_GROW = {
    B: [(r, it, cur, tgt) => `${pick(r, G_CUR.B)(r, it, cur)} ${gTail(r, tgt)}`],
    C: [(r, it, cur, tgt) => `${pick(r, G_CUR.C)(r, it, cur)} ${r() < 0.4 ? '차근차근 ' : ''}${gTail(r, tgt)}`]
  };

  // 다음 단계 기준 문장이 길면, 지금 단계와 다른 핵심 부사어만 뽑아 짧은 성장 방향으로 만든다
  const GOOD_ADV = new Set(['구체적으로', '적절하게', '효과적으로', '다양하게', '분명하게', '명확하게', '능동적으로', '종합적으로', '체계적으로', '충분히', '자세히', '창의적으로', '올바르게', '타당하게', '논리적으로', '풍부하게', '바르게', '적극적으로', '자신 있게', '다채롭게', '꼼꼼하게', '스스로', '주도적으로', '협력적으로']);
  function shortTarget(r, it, cur, tgt) {
    if (!tgt || !it.E) return tgt;
    if (tgt.src.length <= 48) return tgt;
    const cw = new Set(((cur && cur.src) || '').split(' '));
    const diff = tgt.src.split(' ').map(w => w.replace(/[,.]$/, '')).filter(w => !cw.has(w) && GOOD_ADV.has(w));
    if (diff.length) return { body: it.E.body, stem: it.E.stem, src: it.E.src, adv: diff[0] , kind: 'short', _adv: diff[0] };
    return it.E;
  }
  function memoSentence(r, memo) {
    let m = String(memo || '').trim().replace(/[.。]+$/, ''); if (!m) return '';
    const W = m.split(' ').pop();
    if (/다$/.test(W)) { const cl = parseClause(m); if (cl) m = C.with(cl, 'nom'); }
    else if (/요$/.test(W)) m = m.replace(/(해요)$/, '함').replace(/요$/, '');
    else if (!/[가-힣]$/.test(W) || !(jong(W[W.length - 1]) === 16 || jong(W[W.length - 1]) === 10 || /(임|음|됨|짐)$/.test(W))) m = m + '이 관찰됨'.replace(/^이/, josa(m, '이', '가'));
    return end((r() < 0.5 ? '특히 ' : '') + m);
  }

  // 한 학생 평어
  function subjectComment(items, levels, opt) {
    opt = opt || {};
    const r = rng(opt.seed || 1);
    const subj = opt.subject || '';
    const its = items.map((it, i) => ({ it: levels[i] === 'A' ? it : softView(it), lv: levels[i] })).filter(x => x.lv && x.it.E);
    if (!its.length) return null;
    const As = its.filter(x => x.lv === 'A'), Bs = its.filter(x => x.lv === 'B'), Cs = its.filter(x => x.lv === 'C');
    // 마무리 대상: 가장 낮은 단계
    let low = Cs.length ? pick(r, Cs) : Bs.length && As.length ? pick(r, Bs) : Bs.length ? pick(r, Bs) : null;
    // 강점 문장 대상
    const strongPool = As.length ? As : Bs.length ? Bs : Cs;
    let s1p = strongPool.filter(x => x !== low); if (!s1p.length) s1p = strongPool;
    const one = pick(r, s1p);
    let rest = its.filter(x => x !== one && x !== low);
    if (!rest.length) rest = its.filter(x => x !== one);
    if (!rest.length) rest = [one];
    // 두 번째 △가 있으면 장면 문장에서 다룬다
    const otherC = Cs.filter(x => x !== low);
    const two = otherC.length ? pick(r, otherC) : pick(r, rest);
    const sents = [], basis = [];
    // 1
    const cl1 = partOf(r, one.it, one.lv);
    sents.push(end(pick(r, TA[one.lv])(r, one.it, cl1)));
    // 2
    let sc = pick(r, two.it.scenes); if (two === one) sc = pick(r, two.it.scenes.filter(s => !sents[0].includes(s))) || sc;
    sents.push(end(pick(r, TB[two.lv])(r, two.it, sc)));
    // 3
    if (low) {
      const cur = partOf(r, low.it, low.lv, r() < 0.5 ? 'last' : null);
      const tgt = shortTarget(r, low.it, cur, partOf(r, low.it, NEXT[low.lv], 'last'));
      sents.push(end(pick(r, TC_GROW[low.lv])(r, low.it, cur, tgt)));
    } else {
      const ss = shuffle(r, strengthOf(subj));
      sents.push(end(pick(r, TC_ALL)(r, its.map(x => x.it), ss, subj || '교과')));
    }
    let memoUsed = false;
    if (opt.memo && String(opt.memo).trim()) {
      const ms = memoSentence(r, opt.memo);
      if (ms) { sents.splice(r() < 0.5 ? 1 : 2, 0, ms); memoUsed = true; }
    }
    items.forEach((it, i) => { if (levels[i]) basis.push(`${it.name}:${LV[levels[i]]}`); });
    let text = sents.join(' ');
    return { text, basis: basis.join(', '), memoUsed };
  }

  // 문장 뱅크용 단일 문장
  function bankSentence(item, lv, type, seed) {
    const r = rng(seed);
    if (lv !== 'A') item = softView(item);
    if (type === 'A') return end(pick(r, TA[lv])(r, item, partOf(r, item, lv)));
    if (type === 'B') return end(pick(r, TB[lv])(r, item, pick(r, item.scenes)));
    if (lv === 'A') { const ss = shuffle(r, strengthOf(item.subject)); return end(pick(r, TC_ALL)(r, [item], ss, item.subject || '교과')); }
    const cur = partOf(r, item, lv), tgt = shortTarget(r, item, cur, partOf(r, item, NEXT[lv], 'last'));
    return end(pick(r, TC_GROW[lv])(r, item, cur, tgt));
  }

  // 결과 조합
  const COMBOS = [
    { id: 'allA', label: '모두 ◎' },
    { id: 'oneB', label: '◎ 중심에 ○ 하나' },
    { id: 'mixed', label: '◎·○·△ 섞임' },
    { id: 'allB', label: '모두 ○' },
    { id: 'twoC', label: '△ 두 개 이상' },
    { id: 'any', label: '무작위' }
  ];
  function comboLevels(id, n, r) {
    const L = Array(n).fill('A');
    if (id === 'allA') return L;
    if (id === 'allB') return L.fill('B');
    if (id === 'oneB') { if (n === 1) return ['B']; L[Math.floor(r() * n)] = 'B'; return L; }
    if (id === 'mixed') {
      if (n === 1) return [pick(r, ['A', 'B', 'C'])];
      if (n === 2) return shuffle(r, ['A', pick(r, ['B', 'C'])]);
      const base = shuffle(r, ['A', 'B', 'C'].concat(Array(n - 3).fill(0).map(() => pick(r, ['A', 'B', 'C']))));
      return base;
    }
    if (id === 'twoC') {
      if (n === 1) return ['C'];
      const idx = shuffle(r, [...Array(n).keys()]);
      const out = Array(n).fill(0).map(() => pick(r, ['B', 'B', 'A']));
      out[idx[0]] = 'C'; out[idx[1]] = 'C';
      return out;
    }
    return Array(n).fill(0).map(() => pick(r, ['A', 'A', 'B', 'B', 'C']));
  }

  /* ---------- 행동특성 및 종합의견 ---------- */
  const AXES = {
    '생활': ['기본생활습관', '공동체 활동', '1인 1역·학급 역할', '규범과 갈등해소', '나눔과 봉사'],
    '인성': ['배려·공감', '공정성', '정직', '책임감', '자기관리', '감정 조절', '적극성', '친화력·대인관계'],
    '학습': ['수업태도', '교과활동', '협력 학습', '표현력·발표', '독서', '문제해결', '디지털 활용 태도']
  };
  const AXIS_OF = {}; Object.keys(AXES).forEach(a => AXES[a].forEach(x => AXIS_OF[x] = a));
  const BANK = {
    '1-2': {
      '기본생활습관': ['자기 물건을 제자리에 정리함', '등교 시간과 약속 시간을 잘 지킴', '바른 자세로 인사하고 고운 말을 씀'],
      '공동체 활동': ['학급 규칙을 친구들과 함께 지킴', '반 친구들과 놀이 규칙을 정하고 따름', '학급 행사 준비물을 함께 챙김'],
      '1인 1역·학급 역할': ['맡은 1인 1역을 잊지 않고 해냄', '칠판 정리 같은 학급 일을 맡아 함', '교실 화분 가꾸기에 참여함'],
      '규범과 갈등해소': ['줄을 설 때 차례를 지킴', '친구와 다투었을 때 말로 마음을 전함', '복도에서 안전하게 걷는 규칙을 지킴'],
      '나눔과 봉사': ['준비물을 챙기지 못한 친구에게 빌려줌', '넘어진 친구를 일으켜 도와줌', '교실 바닥의 쓰레기를 스스로 치움'],
      '배려·공감': ['속상해하는 친구 곁에서 위로함', '친구의 말을 끝까지 들어 줌', '혼자 있는 친구에게 함께 놀자고 말을 건넴'],
      '공정성': ['놀이할 때 순서를 공평하게 나눔', '게임 규칙을 지키며 정정당당하게 참여함', '친구들을 가리지 않고 고르게 대함'],
      '정직': ['잘못한 일을 솔직하게 말함', '선생님과 한 약속을 지킴', '있었던 일을 있는 그대로 전함'],
      '책임감': ['맡은 일을 끝까지 마무리함', '숙제와 준비물을 빠짐없이 챙김', '자기가 어지른 자리를 스스로 치움'],
      '자기관리': ['손 씻기와 양치 같은 위생 습관을 지킴', '스스로 할 일을 정해 차근차근 해냄', '쉬는 시간과 공부 시간을 구분하여 생활함'],
      '감정 조절': ['속상한 마음을 말로 차분히 표현함', '자기 차례가 올 때까지 차분히 기다림', '실수해도 포기하지 않고 다시 해 봄'],
      '적극성': ['새로운 놀이와 활동에 먼저 손을 들고 참여함', '궁금한 것을 선생님께 스스럼없이 질문함', '발표 시간에 자기 생각을 자신 있게 말함'],
      '친화력·대인관계': ['여러 친구와 두루 어울림', '밝은 표정으로 교실 분위기를 환하게 함', '새로 온 친구에게 먼저 다가가 말을 건넴'],
      '수업태도': ['바른 자세로 앉아 수업에 집중함', '수업 준비물을 미리 꺼내 놓음', '선생님의 설명을 귀 기울여 경청함'],
      '교과활동': ['배운 내용을 집에서 다시 읽어 봄', '좋아하는 교과 시간에 열심히 참여함', '받아쓰기와 셈하기를 반복하여 연습함'],
      '협력 학습': ['짝 활동에서 친구와 역할을 나누어 함', '모둠 친구가 모르는 것을 알려 줌', '친구의 의견을 듣고 함께 정리함'],
      '표현력·발표': ['자기 생각을 또박또박 말함', '겪은 일을 그림일기로 표현함', '노래와 몸짓으로 느낌을 나타냄'],
      '독서': ['그림책을 즐겨 읽음', '읽은 책의 내용을 친구에게 들려줌', '학급 문고의 책을 스스로 골라 읽음'],
      '문제해결': ['모르는 문제를 여러 번 다시 풀어 봄', '어려운 일이 생기면 방법을 스스로 찾아봄', '친구와 함께 해결 방법을 궁리함'],
      '디지털 활용 태도': ['태블릿을 약속한 시간만큼 바르게 사용함', '기기를 조심스럽게 다루고 제자리에 둠', '온라인에서도 고운 말을 씀']
    },
    '3-4': {
      '기본생활습관': ['사물함과 책상 서랍을 스스로 정리정돈함', '등교 시간과 과제 제출 기한을 잘 지킴', '웃어른께 바르게 인사하고 고운 말을 사용함'],
      '공동체 활동': ['학급 회의에서 자기 의견을 분명하게 말함', '학급 규칙을 정하는 과정에 적극적으로 참여함', '학급 행사를 준비하며 맡은 몫을 해냄'],
      '1인 1역·학급 역할': ['맡은 1인 1역을 책임 있게 해냄', '학급 도우미 역할을 맡아 친구들을 챙김', '교실 환경을 가꾸는 일에 스스로 나섬'],
      '규범과 갈등해소': ['학교와 학급의 규칙을 바르게 지킴', '친구와의 갈등을 대화로 풀어 나감', '친구 사이의 다툼을 중재함'],
      '나눔과 봉사': ['어려움을 겪는 친구를 먼저 도와줌', '자기 물건을 친구와 기꺼이 나눔', '교실과 학교를 위한 봉사에 스스로 참여함'],
      '배려·공감': ['친구의 마음을 헤아려 위로함', '다른 사람의 의견을 존중하며 경청함', '소외된 친구와 함께 활동함'],
      '공정성': ['놀이와 경기에서 규칙을 공정하게 지킴', '역할과 차례를 공평하게 나눔', '친구들을 편견 없이 고르게 대함'],
      '정직': ['자신의 잘못을 솔직하게 인정함', '친구와 한 약속을 소중히 지킴', '있는 그대로 정직하게 말함'],
      '책임감': ['맡은 일을 끝까지 책임지고 마무리함', '과제를 빠짐없이 해 옴', '자신의 행동을 돌아보고 고침'],
      '자기관리': ['스스로 계획을 세워 실천함', '건강과 위생 습관을 바르게 지킴', '해야 할 일의 순서를 정해 시간을 알맞게 나누어 씀'],
      '감정 조절': ['속상한 마음을 말로 차분하게 표현함', '화가 나는 상황에서도 잠시 멈추고 생각함', '실수를 받아들이고 다시 도전함'],
      '적극성': ['새로운 활동에 먼저 도전함', '학급 활동에 자발적으로 참여함', '궁금한 점을 적극적으로 질문함'],
      '친화력·대인관계': ['여러 친구와 두루 어울려 지냄', '밝은 표정과 말투로 모둠 분위기를 부드럽게 함', '새로운 친구에게 먼저 다가가 말을 건넴'],
      '수업태도': ['바른 자세로 수업에 집중함', '수업 준비물을 빠뜨리지 않고 챙김', '선생님과 친구의 말을 귀 기울여 경청함'],
      '교과활동': ['배운 내용을 스스로 복습함', '관심 있는 교과에서 깊이 있는 질문을 함', '과제를 정성껏 완성함'],
      '협력 학습': ['모둠 활동에서 역할을 나누어 맡음', '친구의 학습을 도와줌', '모둠의 의견을 모아 정리함'],
      '표현력·발표': ['자기 생각을 자신 있게 발표함', '생각을 글로 조리 있게 씀', '그림과 몸짓 등 다양한 방법으로 표현함'],
      '독서': ['다양한 분야의 책을 즐겨 읽음', '읽은 책을 친구들에게 소개함', '독서 기록장에 읽은 책을 차곡차곡 기록함'],
      '문제해결': ['어려운 문제를 여러 가지 방법으로 시도함', '모르는 것을 스스로 찾아봄', '생활 속 문제의 해결 방법을 제안함'],
      '디지털 활용 태도': ['디지털 기기를 약속에 맞게 바르게 사용함', '온라인 예절을 지킴', '디지털 도구로 자료를 찾아 정리함']
    },
    '5-6': {
      '기본생활습관': ['자기 주변을 스스로 정돈하며 생활 습관을 꾸려 감', '시간 약속과 과제 기한을 철저히 지킴', '상황에 맞는 예절과 바른 언어를 사용함'],
      '공동체 활동': ['학급 자치 회의에서 근거를 들어 의견을 제시함', '학급의 문제를 해결할 방안을 친구들과 함께 찾음', '학교 행사에서 맡은 역할을 주도적으로 수행함'],
      '1인 1역·학급 역할': ['맡은 역할을 책임감 있게 수행함', '학급 임원으로서 친구들의 의견을 모아 전달함', '학급 환경을 개선할 방법을 제안하고 실천함'],
      '규범과 갈등해소': ['공동체 규칙의 의미를 이해하고 지킴', '갈등 상황에서 상대의 입장을 듣고 대화로 해결함', '친구들 사이의 갈등을 중재함'],
      '나눔과 봉사': ['도움이 필요한 친구를 먼저 살피고 도와줌', '하급생을 배려하고 이끌어 줌', '학교와 지역의 봉사 활동에 자발적으로 참여함'],
      '배려·공감': ['상대의 감정에 공감하며 진심으로 위로함', '자신과 다른 의견도 존중하며 경청함', '소외되는 친구가 없도록 함께하는 분위기를 이끌어 감'],
      '공정성': ['경기와 활동에서 규칙을 공정하게 적용함', '역할을 공평하게 나누고 결과를 인정함', '편견 없이 친구들을 대함'],
      '정직': ['실수를 감추지 않고 솔직하게 인정함', '약속과 신뢰를 소중히 여김', '사실에 근거하여 정직하게 말함'],
      '책임감': ['맡은 일을 끝까지 책임지고 완수함', '과제를 기한 안에 완성도 있게 해냄', '자신의 선택과 행동을 돌아보고 책임 있게 행동함'],
      '자기관리': ['목표를 세우고 계획에 따라 실천함', '건강한 생활 습관을 스스로 관리함', '해야 할 일의 우선순위를 정해 시간을 관리함'],
      '감정 조절': ['감정을 적절한 말로 표현하고 조절함', '어려운 상황에서도 차분하게 대처함', '실패를 받아들이고 다시 도전함'],
      '적극성': ['새로운 과제에 먼저 도전함', '학급 활동에 자발적으로 참여함', '궁금한 점을 탐구하고 적극적으로 질문함'],
      '친화력·대인관계': ['다양한 친구들과 두루 어울려 지냄', '유쾌한 말과 행동으로 모둠 분위기를 밝게 함', '새로운 친구가 학급에 적응하도록 먼저 다가감'],
      '수업태도': ['수업에 집중하며 바른 태도로 참여함', '학습 준비를 스스로 갖춤', '다른 사람의 발표를 경청하고 질문함'],
      '교과활동': ['배운 내용을 스스로 정리하고 복습함', '관심 있는 교과를 깊이 있게 탐구함', '과제를 꼼꼼하게 완성함'],
      '협력 학습': ['모둠 활동에서 역할을 조율함', '친구의 학습을 도우며 함께 성장함', '모둠의 다양한 의견을 종합하여 정리함'],
      '표현력·발표': ['자기 생각을 근거를 들어 조리 있게 발표함', '생각을 짜임새 있는 글로 표현함', '다양한 매체를 활용하여 생각을 표현함'],
      '독서': ['다양한 분야의 책을 폭넓게 읽음', '읽은 책에 대한 생각을 친구들과 나눔', '독서 기록을 체계적으로 남김'],
      '문제해결': ['어려운 문제를 여러 가지 전략으로 해결함', '스스로 자료를 찾아 탐구함', '생활 속 문제의 해결 방안을 제안하고 실천함'],
      '디지털 활용 태도': ['디지털 기기를 책임감 있게 사용함', '온라인에서 예절과 저작권을 지킴', '디지털 도구로 정보를 찾아 비판적으로 정리함']
    }
  };
  const STRENGTH = {
    '기본생활습관': ['바른 생활습관', '단정한 생활태도', '좋은 습관'], '공동체 활동': ['공동체 의식', '참여하는 자세', '협동 의식'],
    '1인 1역·학급 역할': ['책임 있는 자세', '역할 수행력', '맡은 일에 대한 책임감'], '규범과 갈등해소': ['규범 의식', '갈등 해결력', '규칙을 지키는 자세'],
    '나눔과 봉사': ['나눔의 자세', '봉사 정신', '돕는 마음'], '배려·공감': ['배려심', '공감 능력', '따뜻한 배려'],
    '공정성': ['공정한 태도', '공평한 마음', '바른 판단력'], '정직': ['정직함', '솔직한 태도', '바른 양심'],
    '책임감': ['책임감', '완수하는 힘', '책임 의식'], '자기관리': ['자기 관리력', '계획성', '자기 조절력'],
    '감정 조절': ['감정 조절력', '차분한 마음가짐', '회복력'], '적극성': ['적극성', '도전 정신', '진취적 태도'],
    '친화력·대인관계': ['친화력', '어울림의 힘', '대인 관계 능력'], '수업태도': ['바른 학습 태도', '집중력', '학습 자세'],
    '교과활동': ['배움의 열의', '학습 의욕', '탐구심'], '협력 학습': ['협동심', '협력하는 태도', '소통 능력'],
    '표현력·발표': ['표현력', '발표력', '전달력'], '독서': ['독서 습관', '책 읽는 습관', '독서 열의'],
    '문제해결': ['문제 해결력', '사고력', '탐구하는 힘'], '디지털 활용 태도': ['디지털 시민성', '정보 활용 능력', '바른 기기 사용 습관']
  };
  const TRAITS = ['차분한', '밝고 활발한', '꼼꼼한', '호기심이 많은', '끈기 있는', '생각이 깊은', '창의적인', '친구를 이끄는', '조용하지만 한결같은', '유머 감각이 있는'];
  // 영역·행동 번호별로 어울리는 상황만 붙인다 (예: 급식·청소 시간에 책을 읽음 같은 어긋남 방지)
  const SIT_OK = {
    '기본생활습관': { 0: ['급식·청소 시간에', '쉬는 시간에'], 2: ['등하굣길에'] },
    '1인 1역·학급 역할': { 0: ['급식·청소 시간에'] },
    '규범과 갈등해소': { 0: ['현장 체험학습에서'], 1: ['쉬는 시간에'], 2: ['쉬는 시간에'] },
    '나눔과 봉사': { 0: ['쉬는 시간에', '모둠 활동에서'], 1: ['쉬는 시간에'] },
    '배려·공감': { 0: ['쉬는 시간에', '모둠 활동에서'], 1: ['모둠 활동에서'], 2: ['쉬는 시간에', '모둠 활동에서'] },
    '공정성': { 0: ['쉬는 시간에', '학교 행사에서'], 1: ['모둠 활동에서'] },
    '책임감': { 0: ['모둠 활동에서', '학교 행사에서'] },
    '감정 조절': { 0: ['쉬는 시간에', '모둠 활동에서'], 1: ['쉬는 시간에', '모둠 활동에서'], 2: ['모둠 활동에서'] },
    '적극성': { 0: ['수업 시간에', '학교 행사에서', '현장 체험학습에서'], 1: ['학교 행사에서'] },
    '친화력·대인관계': { 0: ['쉬는 시간에', '현장 체험학습에서'], 1: ['쉬는 시간에'], 2: ['쉬는 시간에'] },
    '교과활동': { 1: ['수업 시간에'] }, '표현력·발표': { 0: ['수업 시간에'], 2: ['수업 시간에'] },
    '문제해결': { 0: ['수업 시간에'] }, '디지털 활용 태도': { 0: ['수업 시간에'], 2: ['수업 시간에'] }
  };
  const PLACE_WORD = /(회의|행사|수업|모둠|짝|쉬는|급식|청소|교실|복도|온라인|등교|놀이|경기|발표 시간|게임|줄을|학급 문고|집에서|독서 기록)/;
  // 기대 표현은 3어절 이하로 두어, 같은 총평 틀이 겹쳐도 4어절 중복이 덜 생기게 한다
  const FUTURE = {
    '1-2': ['앞으로가 더욱 기대됨', '바른 성장이 기대됨', '쑥쑥 자랄 것임', '더욱 단단해질 것임', '바르게 자라고 있음', '밝게 성장하고 있음', '차근차근 나아갈 것임', '좋은 모습이 기대됨', '다음 학년이 기대됨', '크게 자랄 것임', '앞날이 밝음', '꾸준히 자라날 것임'],
    '3-4': ['앞으로의 성장이 기대됨', '큰 발전이 기대됨', '앞으로의 활약이 기대됨', '크게 성장할 것임', '든든하게 자라고 있음', '큰 성취가 기대됨', '한층 나아갈 것임', '꾸준히 성장하고 있음', '배움이 넓어질 것임', '앞으로가 더욱 기대됨', '다음 학년이 기대됨', '성장 가능성이 큼'],
    '5-6': ['큰 성장이 기대됨', '공동체에 기여할 것임', '앞으로의 발전이 기대됨', '든든한 구성원으로 자람', '스스로 성장할 것임', '주도적으로 성장하고 있음', '큰 역할이 기대됨', '앞으로가 더욱 기대됨', '한층 성숙해질 것임', '배움을 넓혀 감', '다음 학교급이 기대됨', '성장 가능성이 큼']
  };
  const band = g => (+g <= 2 ? '1-2' : +g <= 4 ? '3-4' : '5-6');

  function behClause(bnd, item) {
    const txt = item.custom && item.custom.trim() ? item.custom.trim() : ((BANK[bnd][item.area] || [])[item.beh || 0] || '');
    let cl = parseClause(txt);
    if (!cl) cl = { body: txt.replace(/[.]$/, ''), stem: '하', src: txt, raw: true };
    return cl;
  }
  const sitFor = (r, item, cl) => {
    if (PLACE_WORD.test(cl.src)) return '';
    if (item.custom) return '';
    const ok = (SIT_OK[item.area] || {})[item.beh || 0]; if (!ok || r() < 0.55) return '';
    return pick(r, ok) + ' ';
  };
  const hasK = cl => /꾸준히|성실히/.test(cl.src);
  const EX = [
    (r, c, s) => `${s}${C.with(c, 'adn')} 모습이 돋보임`,
    (r, c, s) => `${s}${C.with(c, 'conn')} 좋은 본보기가 됨`,
    (r, c, s) => `${s}${C.with(c, 'adn')} 데 앞장섬`,
    (r, c, s) => `${s}${C.with(c, 'adn')} 모습이 두드러짐`,
    (r, c, s) => `${s}${C.with(c, 'adn')} 모습으로 본보기가 됨`,
    (r, c, s) => `${s}${C.with(c, 'conn')} 모범이 됨`,
    (r, c, s) => `${s}${C.with(c, 'adn')} 태도가 몸에 뱀`,
    (r, c, s) => `${s}${C.with(c, 'adn')} 점이 눈에 띔`,
    (r, c, s) => `${s}${C.with(c, 'adn')} 데 솔선함`,
    (r, c, s) => `${s}${C.with(c, 'adn')} 모습에서 성숙함이 드러남`
  ];
  const ST = [
    (r, c, s) => hasK(c) ? `${s}${C.with(c, 'nom')}` : `${s}꾸준히 ${C.with(c, 'nom')}`,
    (r, c, s) => `${s}${C.with(c, 'ryeo')} 성실히 노력함`,
    (r, c, s) => hasK(c) ? `${s}${C.with(c, 'adn')} 모습을 보임` : `${s}${C.with(c, 'adn')} 모습을 꾸준히 보임`,
    (r, c, s) => `평소 ${s}${C.with(c, 'adn')} 습관을 이어 감`,
    (r, c, s) => `한 해 동안 ${s}${C.with(c, 'adn')} 모습을 이어 감`,
    (r, c, s) => `${s}${C.with(c, 'conn')} 성실하게 생활함`,
    (r, c, s) => `${s}${C.with(c, 'ryeo')} 노력하는 모습을 보임`,
    (r, c, s) => `${s}${C.with(c, 'adn')} 일을 성실히 해 나감`,
    (r, c, s) => `날마다 ${s}${C.with(c, 'ryeo')} 힘씀`
  ];
  const GR = [
    (r, c) => `${C.with(c, 'ryeo')} 애쓰는 모습이 늘어남`,
    (r, c) => `차츰 ${C.with(c, 'adn')} 일에 익숙해지고 있음`,
    (r, c) => `도움을 받아 ${C.with(c, 'adn')} 경험을 쌓고 있음`,
    (r, c) => `${C.with(c, 'adn')} 힘을 기르는 중임`,
    (r, c) => `학기 초보다 ${C.with(c, 'adn')} 모습이 자주 보임`,
    (r, c) => `${C.with(c, 'adn')} 연습을 이어 감`,
    (r, c) => `조금씩 ${C.with(c, 'ryeo')} 노력하고 있음`,
    (r, c) => `${C.with(c, 'adn')} 횟수가 차츰 늘고 있음`
  ];
  const OPEN = [t => `${t} 학생으로, `, t => `${t} 성격으로 `, t => `평소 ${t} 모습을 보이며, `];
  const CLOSE_EX = [
    (n, t, f) => n[1] ? `${J(n[0], '과', '와')} ${J(n[1], '을', '를')} 고루 갖추어 ${f}` : `${J(n[0], '을', '를')} 갖추어 ${f}`,
    (n, t, f) => `${J(n[0], '이', '가')} 돋보이는 학생으로 ${f}`,
    (n, t, f) => t ? `${t} 성품과 ${J(n[0], '을', '를')} 바탕으로 ${f}` : `${J(n[0], '을', '를')} 바탕으로 ${f}`,
    (n, t, f) => `학급 생활 전반에서 ${J(n[0], '을', '를')} 보여 주어 ${f}`,
    (n, t, f) => n[1] ? `${J(n[0], '과', '와')} ${J(n[1], '이', '가')} 어우러져 ${f}` : `${J(n[0], '이', '가')} 단단하여 ${f}`,
    (n, t, f) => n[1] ? `${J(n[0], '과', '와')} ${J(n[1], '을', '를')} 겸비한 학생으로 ${f}` : `${J(n[0], '을', '를')} 겸비한 학생으로 ${f}`,
    (n, t, f) => `무엇보다 ${J(n[0], '이', '가')} 큰 장점이며 ${f}`,
    (n, t, f) => `한 해 동안 ${J(n[0], '을', '를')} 꾸준히 보여 주었으며 ${f}`
  ];
  const CLOSE_ST = [
    (n, t, f) => `${J(n[0], '을', '를')} 꾸준히 길러 가고 있어 ${f}`,
    (n, t, f) => `성실한 생활 속에서 ${J(n[0], '을', '를')} 차곡차곡 쌓아 가고 있어 ${f}`,
    (n, t, f) => n[1] ? `${J(n[0], '과', '와')} ${J(n[1], '을', '를')} 바탕으로 ${f}` : `${J(n[0], '을', '를')} 바탕으로 ${f}`,
    (n, t, f) => `한 해 동안 ${J(n[0], '을', '를')} 성실히 키워 와 ${f}`,
    (n, t, f) => `${J(n[0], '이', '가')} 차츰 자리 잡아 ${f}`,
    (n, t, f) => `${J(n[0], '을', '를')} 키워 가는 모습이 꾸준하여 ${f}`
  ];

  function behaviorComment(st, grade, opt) {
    opt = opt || {};
    const r = rng(opt.seed || 1);
    const bnd = band(grade);
    const items = (st.items || []).filter(x => x && (x.area || x.custom));
    const memo = String(st.memo || '').trim();
    if (!items.length && !memo) return null;
    const main = items.filter(x => x.level !== '성장'), grow = items.filter(x => x.level === '성장');
    const exs = main.filter(x => (x.level || '뛰어남') === '뛰어남');
    const lead = exs.length ? pick(r, exs) : main[0];
    const seq = lead ? [lead].concat(shuffle(r, main.filter(x => x !== lead))) : [];
    const trait = (st.traits || [])[0] || '';
    const out = [], basis = [];
    const usedEx = new Set(), usedSt = new Set();
    const one = (it, i) => {
      const cl = behClause(bnd, it), s = sitFor(r, it, cl);
      const lv = it.level || '뛰어남';
      const pool = lv === '꾸준함' ? ST : EX, used = lv === '꾸준함' ? usedSt : usedEx;
      let k = Math.floor(r() * pool.length), tries = 0; while (used.has(k) && tries++ < pool.length) k = (k + 1) % pool.length; used.add(k);
      let sent = pool[k](r, cl, s);
      if (i === 0 && trait && r() < 0.8) sent = pick(r, OPEN)(trait) + sent;
      else if (i === 0 && !s && !/^(평소|한 해)/.test(sent) && r() < 0.45) sent = pick(r, ['학교생활 전반에서 ', '학급에서 ', '평소 ', '한 해 동안 ']) + sent;
      return sent;
    };
    let i = 0;
    while (i < seq.length) {
      const it = seq[i], nx = seq[i + 1];
      // 두 항목을 한 문장으로 잇기 (나열 줄이기)
      if (i > 0 && nx && r() < 0.45) {
        const a = behClause(bnd, it), b = behClause(bnd, nx);
        const la = it.level || '뛰어남', lb = nx.level || '뛰어남';
        let s;
        if (la === '뛰어남' && lb === '뛰어남') s = pick(r, [`${C.with(a, 'adn')} 것은 물론, ${C.with(b, 'adn')} 모습도 돋보임`, `${C.with(a, 'conn')} ${C.with(b, 'adn')} 데에도 앞장섬`]);
        else {
          // 꾸준함 항목에는 돋보임·앞장 같은 표현을 붙이지 않는다: 뛰어남(또는 앞 항목)을 앞에, 꾸준함을 뒤에
          const [X, Y] = la === '꾸준함' && lb === '뛰어남' ? [b, a] : [a, b];
          s = pick(r, [`${C.with(X, 'conn')} ${C.with(Y, 'adn')} 모습도 꾸준히 보임`, `${C.with(X, 'adn')} 한편, ${C.with(Y, 'ryeo')} 성실히 노력함`]);
        }
        if (hasK(a) || hasK(b)) s = s.replace('꾸준히 보임', '보임');
        out.push(end(s)); basis.push(`${AXIS_OF[it.area] || '직접'}:${it.area || '직접 입력'}(${la})`, `${AXIS_OF[nx.area] || '직접'}:${nx.area || '직접 입력'}(${lb})`);
        i += 2; continue;
      }
      out.push(end(one(it, i))); basis.push(`${AXIS_OF[it.area] || '직접'}:${it.area || '직접 입력'}(${it.level || '뛰어남'})`);
      i++;
    }
    let memoUsed = false;
    if (memo) {
      const ms = memoSentence(r, memo);
      if (ms) { out.splice(Math.min(out.length, out.length ? 1 : 0), 0, ms); memoUsed = true; }
    }
    grow.forEach(g => { out.push(end(pick(r, GR)(r, behClause(bnd, g)))); basis.push(`성장:${g.area || '직접 입력'}`); });
    if (seq.length) {
      const strong = seq.filter(x => (x.level || '뛰어남') === '뛰어남');
      const src = (strong.length ? strong : seq).filter(x => STRENGTH[x.area]);
      const nouns = shuffle(r, src).slice(0, 2).map(x => pick(r, STRENGTH[x.area]));
      if (nouns.length) {
        const t2 = (st.traits || [])[1] || (out[0].startsWith(trait) ? '' : trait);
        const f = pick(r, FUTURE[bnd]);
        out.push(end(pick(r, strong.length ? CLOSE_EX : CLOSE_ST)(nouns, t2, f)));
      }
    }
    const text = out.join(' ').replace(/^평소 (.*?), 평소 /, '평소 $1, ');
    return { text, basis: basis.join(', '), memoUsed };
  }

  /* ---------- 4어절 중복 검사 ---------- */
  const norm = w => w.replace(/[.,'"“”‘’()]/g, '');
  function ngrams(text, n) {
    const set = new Set();
    String(text || '').split(/(?<=[.!?])\s+/).forEach(sent => {
      const w = sent.split(/\s+/).map(norm).filter(Boolean);
      for (let i = 0; i + n <= w.length; i++) set.add(w.slice(i, i + n).join(' '));
    });
    return set;
  }
  // 근거 문구(기준 문장·행동 목록) 겹침인지: 4어절 중 3어절 이상이 근거 문장에 있으면 근거 겹침
  let _srcRaw = null, _srcNorm = '';
  function normSrc(srcText) {
    if (srcText !== _srcRaw) { _srcRaw = srcText; _srcNorm = String(srcText || '').split(/\s+/).map(norm).filter(Boolean).join(' '); }
    return _srcNorm;
  }
  function isSrc(p, srcText) {
    if (!srcText) return false;
    const s = normSrc(srcText);
    if (s.includes(p)) return true;
    const w = p.split(' ');
    const elig = w.filter(x => x.length >= 2);
    const hit = elig.filter(x => s.includes(x) || s.includes(x.slice(0, -1))).length;
    return hit >= 3 || (hit >= 2 && elig.length - hit <= 0);
  }
  function overlaps(items, srcText, n) {
    n = n || 4; const owners = new Map();
    items.forEach(it => { if (!it.text) return; ngrams(it.text, n).forEach(p => { if (!owners.has(p)) owners.set(p, []); owners.get(p).push(it.no); }); });
    const res = [];
    owners.forEach((nos, p) => {
      if (nos.length < 2) return;
      const w = p.split(' '); const head = w.slice(0, -1).join(' '), tail = w.slice(1).join(' ');
      const src = isSrc(p, srcText);
      res.push({ phrase: p, nos, type: src ? 'src' : 'tpl' });
    });
    return res;
  }
  function sig(text) {
    const g = ngrams(text, 4); const w = String(text || '').split(/\s+/).map(norm).filter(Boolean);
    if (w.length > 3) { g.add('^ ' + w.slice(0, 2).join(' ')); g.add('$ ' + w.slice(-2).join(' ')); }
    return g;
  }
  function scoreAgainst(text, acceptedSets, srcText) {
    let s = 0; const g = sig(text);
    g.forEach(p => { let hit = 0; for (const A of acceptedSets) if (A.has(p)) hit++; if (!hit) return; if (p[0] === '^') s += hit; else if (p[0] === '$') s += hit > 1 ? hit - 1 : 0; else if (!isSrc(p, srcText)) s += hit; });
    return s;
  }
  // 반 전체: 학생마다 여러 후보 중 겹침이 가장 적은 것
  // tpl 겹침만 센다(문장 첫·끝 2어절 표지는 제외): 마무리 단계의 판정 기준
  function tplScore(text, acceptedSets, srcText) {
    let s = 0;
    ngrams(text, 4).forEach(p => { if (isSrc(p, srcText)) return; for (const A of acceptedSets) if (A.has(p)) s++; });
    return s;
  }
  function bestOf(makeFn, baseSeed, acceptedSets, srcText, tries, scorer) {
    let best = null, bestS = Infinity;
    for (let k = 0; k < (tries || 30); k++) {
      const seed = baseSeed + k * 7919;
      const res = makeFn(seed); if (!res) return null;
      const s = (scorer || scoreAgainst)(res.text, acceptedSets, srcText);
      if (s < bestS) { bestS = s; best = Object.assign({ seed, score: s }, res); if (s === 0) break; }
    }
    return best;
  }

  // 반 전체: 탐욕 선택 후 두 번 더 다듬기 (다른 학생 전체와 비교)
  function optimizeClass(students, makeFn, srcText, tries) {
    const res = students.map(() => null);
    const sets = () => res.map(x => x ? sig(x.text) : null);
    students.forEach((st, i) => {
      if (!st) return;
      const others = res.filter(Boolean).map(x => sig(x.text));
      res[i] = bestOf(seed => makeFn(st, seed), (st.seed || 1) + i * 104729, others, srcText, tries || 40);
    });
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      const S = sets();
      students.forEach((st, i) => {
        if (!st || !res[i]) return;
        const others = S.filter((x, j) => x && j !== i);
        const cur = scoreAgainst(res[i].text, others, srcText);
        if (cur === 0) return;
        const nb = bestOf(seed => makeFn(st, seed), (st.seed || 1) + i * 104729 + (pass + 1) * 7777777, others, srcText, (tries || 40) * 2);
        if (nb && nb.score < cur) { res[i] = nb; S[i] = sig(nb.text); changed = true; }
      });
      if (!changed) break;
    }
    // 마무리: 그래도 남은 tpl 겹침은 겹친 학생부터 후보를 넓혀 다시 뽑는다
    for (let round = 0; round < 5; round++) {
      const rows = res.map((x, i) => ({ no: i, text: x ? x.text : '' }));
      const conf = overlaps(rows, srcText, 4).filter(o => o.type === 'tpl');
      if (!conf.length) break;
      const count = new Map();
      conf.forEach(o => o.nos.forEach(n => count.set(n, (count.get(n) || 0) + 1)));
      const order = [...count.keys()].sort((a, b) => count.get(b) - count.get(a));
      const S = sets(); let changed = false;
      for (const i of order) {
        const st = students[i]; if (!st || !res[i]) continue;
        const others = S.filter((x, j) => x && j !== i);
        const cur = tplScore(res[i].text, others, srcText);
        if (cur === 0) continue;
        const nb = bestOf(seed => makeFn(st, seed), (st.seed || 1) + i * 104729 + (round + 11) * 3331333, others, srcText, (tries || 40) * 3, tplScore);
        if (nb && nb.score < cur) { res[i] = nb; S[i] = sig(nb.text); changed = true; }
      }
      if (!changed) break;
    }
    return res;
  }

  /* ---------- 행발 빠른 입력: "3 발표 잘함 친구 잘 도와줌" ---------- */
  const KW = [
    [/독서 ?기록|독서록/, '독서', 2], [/책 ?소개|책을 ?소개/, '독서', 1], [/독서|책/, '독서', 0],
    [/공부 ?도와|학습 ?도와|가르쳐|알려 ?줌|알려줌/, '협력 학습', 1], [/의견 ?정리|의견을 ?모아/, '협력 학습', 2], [/모둠|협력|협동|짝 ?활동/, '협력 학습', 0],
    [/정리|정돈|사물함|서랍/, '기본생활습관', 0], [/지각|시간 ?약속|등교 ?시간|기한/, '기본생활습관', 1], [/인사|고운 ?말|바른 ?말|예절|존댓말/, '기본생활습관', 2],
    [/회의|의견 ?제시|의견을 ?냄/, '공동체 활동', 0], [/규칙 ?정/, '공동체 활동', 1], [/행사/, '공동체 활동', 2],
    [/1인 ?1역|일인일역|당번/, '1인 1역·학급 역할', 0], [/도우미|임원|회장|반장/, '1인 1역·학급 역할', 1], [/화분|환경 ?가꾸|교실 ?꾸미/, '1인 1역·학급 역할', 2],
    [/갈등|다툼|싸움|화해/, '규범과 갈등해소', 1], [/중재/, '규범과 갈등해소', 2], [/규칙|질서|차례|줄 ?서|안전/, '규범과 갈등해소', 0],
    [/나눔|나눠|빌려|양보/, '나눔과 봉사', 1], [/봉사|쓰레기|청소/, '나눔과 봉사', 2], [/도와|돕|도움을 ?줌/, '나눔과 봉사', 0],
    [/위로|공감|마음을 ?헤아/, '배려·공감', 0], [/배려|존중|친절/, '배려·공감', 1], [/소외|혼자 ?있는/, '배려·공감', 2],
    [/공정|정정당당/, '공정성', 0], [/공평|순서/, '공정성', 1], [/편견|고르게/, '공정성', 2],
    [/솔직|잘못 ?인정|사과/, '정직', 0], [/약속/, '정직', 1], [/정직|거짓말 ?안/, '정직', 2],
    [/책임|끝까지|마무리/, '책임감', 0], [/숙제|과제/, '책임감', 1], [/반성|돌아보/, '책임감', 2],
    [/시간 ?관리/, '자기관리', 2], [/계획|자기 ?관리/, '자기관리', 0], [/위생|손 ?씻|양치|건강/, '자기관리', 1],
    [/감정|화를 ?참|속상/, '감정 조절', 0], [/기다/, '감정 조절', 1], [/실수|재도전|포기하지|다시 ?도전|회복/, '감정 조절', 2],
    [/도전|새로운/, '적극성', 0], [/적극성|자발|손 ?들/, '적극성', 1], [/질문/, '적극성', 2],
    [/새 ?친구|전학|다가/, '친화력·대인관계', 2], [/어울|친구 ?많|교우|친화|사교/, '친화력·대인관계', 0], [/분위기|유쾌|웃음/, '친화력·대인관계', 1],
    [/집중|자세|수업 ?태도/, '수업태도', 0], [/준비물|준비/, '수업태도', 1], [/경청|잘 ?들음|귀 ?기울/, '수업태도', 2],
    [/복습|예습|공부/, '교과활동', 0], [/흥미|좋아하는 ?교과|탐구심/, '교과활동', 1], [/정성|완성/, '교과활동', 2],
    [/발표|말하기|말을 ?잘/, '표현력·발표', 0], [/글쓰기|글을 ?잘|일기|글 ?솜씨/, '표현력·발표', 1], [/그림|노래|몸짓|표현/, '표현력·발표', 2],
    [/해결 ?방법 ?제안/, '문제해결', 2], [/문제 ?해결|여러 ?방법/, '문제해결', 0], [/스스로 ?찾|탐구|조사/, '문제해결', 1],
    [/온라인|저작권/, '디지털 활용 태도', 1], [/자료 ?검색|검색/, '디지털 활용 태도', 2], [/태블릿|크롬북|기기|컴퓨터|디지털/, '디지털 활용 태도', 0]
  ];
  const LV_WORDS = [
    [/노력 ?중|나아짐|나아지|좋아짐|좋아지|늘어남|늘고|아직|부족|서툴|어려워|개선|발전 ?중|성장 ?중/, '성장'],
    [/성실|꾸준|조용|차분히|열심|노력|항상|늘 /, '꾸준함'],
    [/잘함|잘해|잘 |적극|앞장|뛰어|우수|최고|훌륭|돋보|모범|리더|탁월|매우/, '뛰어남']
  ];
  const TRAIT_WORDS = [[/조용/, '조용하지만 한결같은'], [/차분/, '차분한'], [/밝|활발/, '밝고 활발한'], [/꼼꼼/, '꼼꼼한'], [/호기심/, '호기심이 많은'], [/끈기/, '끈기 있는'],
    [/생각이 ?깊|사려/, '생각이 깊은'], [/창의|아이디어/, '창의적인'], [/리더|이끄|주도/, '친구를 이끄는'], [/유머|재미있/, '유머 감각이 있는']];
  const SURNAME = '김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국은편용예봉경사부';
  function parseKeywords(line) {
    let raw = String(line || '').trim();
    const m0 = raw.match(/^\s*(\d+(?:-\d+)*)\s*[.):|번\]]?\s*/);
    if (!m0) return null;
    const no = m0[1]; let t = raw.slice(m0[0].length);
    let memo = '';
    const mm = t.match(/(?:메모\s*[:：]\s*)(.+)$/) || t.match(/[“"']([^”"']+)[”"']/) || t.match(/\(([^)]+)\)/);
    if (mm) { memo = mm[1].trim(); t = t.replace(mm[0], ' '); }
    let nameDropped = '';
    const first = t.trim().split(/\s+/)[0] || '';
    if (/^[가-힣]{3}$/.test(first) && SURNAME.includes(first[0]) && !KW.some(k => k[0].test(first)) && !LV_WORDS.some(k => k[0].test(first)) && !TRAIT_WORDS.some(k => k[0].test(first))) { nameDropped = first; t = t.replace(first, ' '); }
    const hits = [];
    KW.forEach(([re, area, beh]) => {
      const g = new RegExp(re.source, 'g'); let m;
      while ((m = g.exec(t))) { hits.push({ area, beh, i: m.index, e: m.index + m[0].length, w: m[0] }); if (!m[0].length) g.lastIndex++; }
    });
    hits.sort((a, b) => a.i - b.i || (b.e - b.i) - (a.e - a.i));
    const kept = [];
    hits.forEach(h => { if (kept.some(k => h.i < k.e && h.e > k.i)) return; if (kept.some(k => k.area === h.area)) { kept.covered = (kept.covered || []).concat([h]); return; } kept.push(h); });
    const lvHits = [];
    LV_WORDS.forEach(([re, lv]) => { const g = new RegExp(re.source, 'g'); let m; while ((m = g.exec(t))) lvHits.push({ lv, i: m.index, e: m.index + m[0].length, w: m[0] }); });
    // 겹치는 정도 낱말은 앞선 규칙(성장>꾸준함>뛰어남)을 남긴다
    const lvKept = []; lvHits.forEach(h => { if (lvKept.some(k => h.i < k.e && h.e > k.i)) return; lvKept.push(h); });
    const items = kept.map(h => ({ area: h.area, beh: h.beh, level: null, word: h.w, _i: h.i, _e: h.e }));
    lvKept.forEach(l => {
      if (!items.length) return;
      // 정도 낱말은 바로 앞 영역에 붙인다. 앞에 영역이 없거나 '잘·꾸준히' 같은 부사가 바로 뒤 영역 앞에 있으면 뒤 영역에 붙인다
      const prev = items.filter(it => it._e <= l.i).pop(), next = items.find(it => it._i >= l.e);
      const adverb = /^(잘|늘|항상|매우|꾸준히|성실히|열심히|적극적으로)\s?$/.test(l.w) || /히$/.test(l.w.trim());
      let best = prev || next;
      if (next && (!prev || (adverb && next._i - l.e <= 1))) best = next;
      if (!best) return;
      const rank = { '성장': 3, '꾸준함': 2, '뛰어남': 1 };
      if (!best.level || rank[l.lv] > rank[best.level]) best.level = l.lv;
    });
    items.forEach(it => { if (!it.level) it.level = '뛰어남'; });
    const traits = []; TRAIT_WORDS.forEach(([re, tr]) => { if (re.test(t) && traits.length < 2) traits.push(tr); });
    // 해석 못한 말
    const covered = kept.concat(kept.covered || []).concat(lvKept).map(h => [h.i, h.e]);
    const left = t.split(/\s+/).filter(Boolean).filter(w => { const idx = t.indexOf(w); return !covered.some(([a, b]) => idx < b && idx + w.length > a) && !TRAIT_WORDS.some(k => k[0].test(w)) && !/^(친구|친구를|친구에게|친구와|친구들|잘|함|하고|및|또|그리고|활동|조절|사용|있음|있고|좋아함|좋아|바르게|하는|중|많이|아주|정말|\/|,)$/.test(w); });
    const out = items.slice(0, 5).map(({ area, beh, level, word }) => ({ area, beh, level, word }));
    return { no, items: out, traits, memo, unknown: left, nameDropped };
  }

  /* ---------- 기재요령 점검 ---------- */
  const RULES = [
    { re: /(대회|경시|수상|입상|상장|금상|은상|동상|대상을|최우수상|우수상|장려상|표창|감사장|공로상)/, why: '교내·외 대회 참여 사실과 수상 실적, 교외상은 학교생활기록부 어느 항목에도 기재할 수 없음(기재요령 18쪽).', fix: '' },
    { re: /(학원|과외|학습지|사교육|선행 학습|인강)/, why: '사교육 관련 내용은 기재 불가(사교육 유발 요인).', fix: '' },
    { re: /(방과후|방과 후)/, why: '방과후학교 활동은 성취수준 및 특기사항에 입력할 수 없음(기재요령 100쪽).', fix: '' },
    { re: /(토익|TOEIC|TOEFL|토플|TEPS|HSK|JLPT|한자능력|한자급수|급수|인증시험|자격증)/i, why: '공인어학시험·인증시험·자격증은 기재 불가.', fix: '' },
    { re: /(어학연수|해외 봉사|해외 캠프|유학)/, why: '어학연수 등 해외 활동실적은 기재 불가.', fix: '' },
    { re: /(아버지|어머니|아빠|엄마|부모님|할머니|할아버지|부모의|가정 형편|한부모|조손|맞벌이|이혼|기초생활|다문화 가정)/, why: '가정환경·부모 정보는 쓰지 않음(부모의 사회·경제적 지위 암시 기재 불가).', fix: '' },
    { re: /(장학금|장학생)/, why: '장학생·장학금 관련 내용은 기재 불가.', fix: '' },
    { re: /(특허|출원|도서 출간|책을 출간|논문)/, why: '특허·도서출간·논문 관련 사실은 기재 불가.', fix: '' },
    { re: /(ADHD|자폐|틱 장애|우울증|불안장애|장애가|경계선|발달 지연|난독증)/i, why: '진단명은 쓰지 않음.', fix: '' },
    { re: /(산만함|산만하|문제 행동|이기적|게으르|게으름|버릇없|폭력적|고집이 세|말썽|거짓말을 자주|욕설)/, why: '낙인 표현. 할 수 있는 것을 먼저 쓰고 성장 방향으로 바꿈.', fix: 'stigma' },
    { re: /(\d+\s?점|만점|100점|1등|등수|석차|반에서 가장|전교)/, why: '성적·등수·비교 표현은 쓰지 않음.', fix: '' },
    { re: /(부족함|어려움이 있음|못함|못하며|하지 못함|미흡함|떨어짐)/, why: '△ 단계 금지 표현. "도움을 받아 ~할 수 있음", "~하면 더 자랄 것임"으로 바꿈.', fix: 'weak' },
    { re: /(대학교|대학|재단|협회|주식회사|㈜)/, why: '특정 대학·기관·상호명은 기재 불가(교육관련기관 제외).', fix: '' }
  ];
  const SUPER = /(탁월|매우 우수|뛰어나게|최고의|완벽하게|모범이 됨|돋보임|돋보이)/;
  const CLICHE = ['배려심이 깊고', '교우 관계가 원만', '책임감이 강하여', '성실하고 착한', '모든 일에 적극적', '바른 생활 태도를 지님', '매사에 성실', '착하고 바른'];
  // 낙인 표현이 든 문장은 할 수 있는 것·성장 방향 문장으로 통째로 바꾼다
  const STIGMA_FIX = [
    [/산만/, '활동에 집중하는 시간을 조금씩 늘려 가고 있음.'], [/이기적/, '친구의 입장을 생각해 보려는 노력을 이어 가고 있음.'],
    [/게으/, '스스로 할 일을 챙기려고 노력하고 있음.'], [/고집이 세/, '자기 생각이 분명하며 친구의 의견도 들어 보려 노력함.'],
    [/문제 행동/, '바른 생활 습관을 기르는 중임.'], [/말썽/, '규칙을 지키려는 노력을 이어 가고 있음.'], [/버릇없/, '예절을 지키려는 노력을 이어 가고 있음.'],
    [/폭력적/, '속상한 마음을 말로 표현하는 연습을 이어 가고 있음.'], [/거짓말을 자주/, '있었던 일을 있는 그대로 말하려고 노력하고 있음.'], [/욕설/, '고운 말을 쓰려고 노력하고 있음.']
  ];
  function weakFix(t) {
    if (/(\S+)는 데 어려움이 있음|(\S+)지 못함/.test(t)) t = '도움을 받아 ' + t.replace(/(\S+)는 데 어려움이 있음/g, (m, w) => V.can(w)).replace(/(\S+)지 못함/g, (m, w) => V.can(w));
    return t
      .replace(/(\S+)[이가] 부족함/g, (m, w) => J(w, '을', '를') + ' 기르는 중임')
      .replace(/어려움이 있음/g, '도움을 받아 해낼 수 있음').replace(/미흡함/g, '더 연습하면 자랄 것임').replace(/부족함/g, '더 연습하면 자랄 것임').replace(/못함/g, '도움을 받아 할 수 있음').replace(/떨어짐/g, '더 연습하면 자랄 것임');
  }
  function fixAll(text) {
    let sents = String(text).split(/(?<=[.!?])\s+/);
    sents = sents.filter(x => !RULES.some(r => !r.fix && r.re.test(x)));
    sents = sents.map(x => { const f = STIGMA_FIX.find(([re]) => re.test(x)); return f ? f[1] : x; });
    return sents.map(weakFix).join(' ').trim();
  }
  function check(lines) {
    const res = [], ok = [];
    const items = lines.map((t, i) => {
      const m = String(t).match(/^\s*([0-9]+(?:-[0-9]+)*)\s*[|.:\t)\]]?\s*(.*)$/);
      return m ? { no: m[1], text: m[2].trim() } : { no: String(i + 1), text: String(t).trim() };
    }).filter(x => x.text);
    items.forEach(it => {
      const probs = [];
      const fixed = fixAll(it.text);
      RULES.forEach(rule => {
        const m = it.text.match(rule.re); if (!m) return;
        probs.push({ phrase: m[0], why: rule.why, fix: probs.length ? '↑ 위와 같음' : (fixed || '(문장 전체 다시 쓰기)') });
      });
      const sm = it.text.match(SUPER);
      if (sm) probs.push({ phrase: sm[0], why: '최상급 표현. 보통(○)·꾸준함 학생이라면 "~할 수 있음", "꾸준히 ~함"으로 낮춤.', fix: '' });
      if (!(() => { const t = it.text.trim().replace(/[.\s]+$/, ''); const j = jong(t[t.length - 1]); return j === 16 || j === 10; })()) /* 받침 ㅁ·ㄻ = 명사형(함·씀·앎 등) */ probs.push({ phrase: it.text.trim().slice(-6), why: '명사형 종결(~함, ~보임)이 아님.', fix: '' });
      if (probs.length) probs.forEach(p => res.push(Object.assign({ no: it.no }, p))); else ok.push(it.no);
    });
    CLICHE.forEach(c => { const nos = items.filter(it => it.text.includes(c)).map(it => it.no); if (nos.length >= 2) res.push({ no: nos.join(', '), phrase: c, why: `여러 학생에게 반복된 상투어(${nos.length}명).`, fix: '' }); });
    const ov = overlaps(items, '', 4).filter(o => o.nos.length >= 2);
    const seen = new Set();
    ov.forEach(o => { const k = o.nos.join(','); if (seen.has(k + o.phrase.split(' ')[0])) return; seen.add(k + o.phrase.split(' ')[0]); res.push({ no: o.nos.join(', '), phrase: o.phrase, why: '4어절 이상 같은 구절이 두 학생 이상에게 나옴.', fix: '' }); });
    const bad = new Set(res.flatMap(r => String(r.no).split(', ')));
    return { problems: res, ok: items.filter(it => !bad.has(it.no)).map(it => it.no), count: items.length };
  }

  const bytes = s => { let b = 0; for (const ch of String(s)) { const c = ch.codePointAt(0); b += c < 128 ? 1 : 3; } return b; };

  const API = { jong, josa, V, parseClause, clauseParts, cleanActs, prepItem, subjectComment, bankSentence, COMBOS, comboLevels, rng, pick, shuffle,
    AXES, AXIS_OF, BANK, STRENGTH, TRAITS, band, behaviorComment, behClause, ngrams, sig, overlaps, bestOf, scoreAgainst, optimizeClass, parseKeywords, check, bytes, LV, strengthOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ENG = API;
})(typeof window !== 'undefined' ? window : globalThis);
