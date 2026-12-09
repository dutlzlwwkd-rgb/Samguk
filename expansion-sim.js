(() => {
  const STORAGE_KEY = "samguk_ck_fm_deep_v1";
  const SEASONS = ["봄", "여름", "가을", "겨울"];

  const INITIAL_STATE = {
    year: 589,
    season: 1,
    turn: 1,
    selectedRealmId: "baekje",
    activeTab: "war", // war | dynasty | characters | diplomacy | chronicle
    historyFlags: {
      baekjeNorthernBreakthrough: false,
      goguryeoGrandMarch: false,
      sillaRoyalMarriageShift: false,
      successionCrisis: false,
    },
    realms: {
      baekje: {
        id: "baekje",
        name: "백제",
        dynasty: "부여씨 왕조",
        gold: 680,
        food: 760,
        manpower: 560,
        supply: 75, // 보급 상태(0~100): 낮으면 원정 소모 증가
        crownAuthority: 55,
        stability: 68,
        rulerId: "wideok",
        heirId: "mu",
        relations: { goguryeo: 12, silla: -30 },
      },
      goguryeo: {
        id: "goguryeo",
        name: "고구려",
        dynasty: "고씨 왕조",
        gold: 620,
        food: 700,
        manpower: 820,
        supply: 80,
        crownAuthority: 62,
        stability: 65,
        rulerId: "yeongyang",
        heirId: "yeo_geonmu",
        relations: { baekje: 12, silla: -40 },
      },
      silla: {
        id: "silla",
        name: "신라",
        dynasty: "김씨 왕실",
        gold: 640,
        food: 680,
        manpower: 600,
        supply: 72,
        crownAuthority: 45,
        stability: 62,
        rulerId: "jinpyeong",
        heirId: "kim_chun",
        relations: { baekje: -30, goguryeo: -40 },
      },
    },
    characters: [
      {
        id: "wideok",
        name: "위덕왕",
        realmId: "baekje",
        role: "군주",
        family: "부여 가문",
        spouse: "사비 왕비",
        stats: { command: 65, martial: 58, politics: 76, intrigue: 64 },
        ambition: 55,
        loyalty: 100,
        prestige: 78,
      },
      {
        id: "mu",
        name: "부여무",
        realmId: "baekje",
        role: "왕자(후계후보)",
        family: "부여 가문",
        spouse: null,
        stats: { command: 80, martial: 77, politics: 73, intrigue: 82 },
        ambition: 88,
        loyalty: 72,
        prestige: 68,
      },
      {
        id: "sabin_lord",
        name: "좌평 윤충",
        realmId: "baekje",
        role: "대귀족",
        family: "윤씨 가문",
        spouse: null,
        stats: { command: 78, martial: 72, politics: 70, intrigue: 79 },
        ambition: 84,
        loyalty: 54,
        prestige: 74,
      },
      {
        id: "yeongyang",
        name: "영양왕",
        realmId: "goguryeo",
        role: "군주",
        family: "고씨 가문",
        spouse: "평원 왕후",
        stats: { command: 84, martial: 85, politics: 68, intrigue: 62 },
        ambition: 80,
        loyalty: 100,
        prestige: 82,
      },
      {
        id: "yeo_geonmu",
        name: "고건무",
        realmId: "goguryeo",
        role: "왕자(후계후보)",
        family: "고씨 가문",
        spouse: null,
        stats: { command: 79, martial: 81, politics: 72, intrigue: 74 },
        ambition: 76,
        loyalty: 82,
        prestige: 67,
      },
      {
        id: "yeomgan_general",
        name: "수문장 연태조",
        realmId: "goguryeo",
        role: "무장",
        family: "연씨 가문",
        spouse: null,
        stats: { command: 89, martial: 90, politics: 56, intrigue: 78 },
        ambition: 89,
        loyalty: 58,
        prestige: 80,
      },
      {
        id: "jinpyeong",
        name: "진평왕",
        realmId: "silla",
        role: "군주",
        family: "경주 김씨",
        spouse: "마야 부인",
        stats: { command: 62, martial: 54, politics: 75, intrigue: 68 },
        ambition: 52,
        loyalty: 100,
        prestige: 76,
      },
      {
        id: "kim_chun",
        name: "김용춘",
        realmId: "silla",
        role: "왕족(후계후보)",
        family: "경주 김씨",
        spouse: null,
        stats: { command: 75, martial: 69, politics: 80, intrigue: 77 },
        ambition: 83,
        loyalty: 75,
        prestige: 70,
      },
      {
        id: "hwabaek_elder",
        name: "상대등 비담계",
        realmId: "silla",
        role: "귀족수장",
        family: "진골 귀족파",
        spouse: null,
        stats: { command: 72, martial: 67, politics: 84, intrigue: 85 },
        ambition: 91,
        loyalty: 46,
        prestige: 82,
      },
    ],
    pendingEvent: null,
    chronicle: [
      {
        year: 589,
        season: "봄",
        text: "삼국의 전선과 왕실 계승 구도가 동시에 움직이기 시작했습니다.",
      },
    ],
  };

  function clone(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function clamp(v, min = 0, max = 100) {
    return Math.max(min, Math.min(max, v));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return clone(INITIAL_STATE);
      return { ...clone(INITIAL_STATE), ...JSON.parse(raw) };
    } catch {
      return clone(INITIAL_STATE);
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function addLog(text) {
    state.chronicle.unshift({
      year: state.year,
      season: SEASONS[(state.season - 1) % 4],
      text,
    });
    if (state.chronicle.length > 70) state.chronicle.pop();
  }

  function reinforceSupply() {
    if (state.pendingEvent) return;
    const r = state.realms[state.selectedRealmId];
    if (r.gold < 90 || r.food < 110) return;
    r.gold -= 90;
    r.food -= 110;
    r.supply = clamp(r.supply + 20);
    addLog(`${r.name}이 둔전 식량과 군량을 확보해 원정 보급률을 ${r.supply}%까지 끌어올렸습니다.`);
    saveState();
    render();
  }

  function launchCampaign(targetId, commanderId) {
    if (state.pendingEvent) return;
    const atk = state.realms[state.selectedRealmId];
    const def = state.realms[targetId];
    const cmd = state.characters.find((c) => c.id === commanderId) ||
      state.characters.find((c) => c.realmId === atk.id);

    if (!def || atk.manpower < 180 || atk.food < 120) return;

    const deploy = Math.min(260, Math.floor(atk.manpower * 0.45));
    atk.manpower -= deploy;
    atk.food -= 120;
    atk.supply = clamp(atk.supply - 14);

    // 전장 전투력: 병력 + 장수 통솔/무력 + 보급 보정 vs 방어국 병력/안정도
    const supplyMult = 0.65 + (atk.supply / 100) * 0.55;
    const atkPower =
      (deploy * 0.8 + (cmd.stats.command + cmd.stats.martial) * 1.4) * supplyMult;
    const defPower =
      def.manpower * 0.65 + def.stability * 1.3 + def.crownAuthority * 0.8;

    const atkLosses = Math.round(deploy * (defPower >= atkPower ? 0.52 : 0.28));
    const defLosses = Math.round(
      Math.min(def.manpower * 0.45, def.manpower * (atkPower >= defPower ? 0.34 : 0.16))
    );

    def.manpower = Math.max(80, def.manpower - defLosses);
    atk.manpower += Math.max(0, deploy - atkLosses); // 생존 병력 귀환

    if (atkPower >= defPower) {
      const lootGold = 130;
      atk.gold += lootGold;
      def.gold = Math.max(0, def.gold - 80);
      def.stability = clamp(def.stability - 8);
      atk.relations[targetId] = clamp((atk.relations[targetId] ?? 0) - 22, -100, 100);
      def.relations[atk.id] = clamp((def.relations[atk.id] ?? 0) - 22, -100, 100);
      cmd.prestige = clamp(cmd.prestige + 10);

      if (atk.id === "baekje" && targetId === "goguryeo") {
        state.historyFlags.baekjeNorthernBreakthrough = true;
      }
      if (atk.id === "goguryeo" && targetId === "silla") {
        state.historyFlags.goguryeoGrandMarch = true;
      }

      addLog(
        `[전장 승리] ${atk.name}(지휘: ${cmd.name})이 ${def.name} 원정에서 승리! 적 병력 ${defLosses} 손실, 아군 ${atkLosses} 손실, 전리품 금 +${lootGold}.`
      );
    } else {
      atk.stability = clamp(atk.stability - 6);
      cmd.loyalty = clamp(cmd.loyalty - 5);
      addLog(
        `[전장 고전] ${atk.name}(지휘: ${cmd.name})의 ${def.name} 원정이 거센 저항에 부딪혔습니다. 아군 ${atkLosses} 손실, 보급 ${atk.supply}%.`
      );
    }

    saveState();
    render();
  }

  function arrangeMarriage(charId, targetRealmId) {
    if (state.pendingEvent) return;
    const r = state.realms[state.selectedRealmId];
    const target = state.realms[targetRealmId];
    const char = state.characters.find((c) => c.id === charId);
    if (!char || !target || r.gold < 150) return;

    r.gold -= 150;
    char.spouse = `${target.name} 왕실·귀족 가문`;
    char.prestige = clamp(char.prestige + 8);
    char.loyalty = clamp(char.loyalty + 7);
    r.relations[targetRealmId] = clamp((r.relations[targetRealmId] ?? 0) + 30, -100, 100);
    target.relations[r.id] = clamp((target.relations[r.id] ?? 0) + 30, -100, 100);

    if (r.id === "silla") {
      state.historyFlags.sillaRoyalMarriageShift = true;
    }

    addLog(
      `[혼인 동맹] ${char.name}이(가) ${target.name}과(와) 정략혼을 맺어 양국 관계가 +30 상승했습니다.`
    );
    saveState();
    render();
  }

  function appointHeir(charId) {
    if (state.pendingEvent) return;
    const r = state.realms[state.selectedRealmId];
    const cand = state.characters.find((c) => c.id === charId && c.realmId === r.id);
    if (!cand) return;

    r.heirId = cand.id;
    cand.prestige = clamp(cand.prestige + 6);
    cand.loyalty = clamp(cand.loyalty + 8);

    // 야망 높은 다른 귀족·왕족의 불만 분기
    const rivals = state.characters.filter(
      (c) => c.realmId === r.id && c.id !== cand.id && c.role !== "군주" && c.ambition >= 82
    );
    rivals.forEach((rv) => {
      rv.loyalty = clamp(rv.loyalty - 8);
    });

    addLog(`[후계 책봉] ${r.name}이(가) ${cand.name}을(를) 차기 후계자로 책봉했습니다.`);

    if (rivals.length > 0 && !state.historyFlags.successionCrisis) {
      state.historyFlags.successionCrisis = true;
      state.pendingEvent = {
        id: "succession_dispute",
        title: "[계승·가문 분기] 후계 책봉을 둘러싼 가문 반발",
        desc: `${cand.name} 후계 책봉 이후 야망 높은 가신·귀족 세력이 반발하고 있습니다. 어떻게 수습하시겠습니까?`,
        choices: [
          {
            label: "반발 가문에 관직·이권 배분으로 타협 (금 -110, 안정도 +8)",
            apply: () => {
              r.gold = Math.max(0, r.gold - 110);
              r.stability = clamp(r.stability + 8);
              rivals.forEach((rv) => (rv.loyalty = clamp(rv.loyalty + 14)));
              addLog(`${r.name}이 가문 간 이해관계를 조율해 계승 갈등을 봉합했습니다.`);
            },
          },
          {
            label: "왕권으로 밀어붙여 후계 권위 확립 (왕권 +12, 반발 인물 충성 -8)",
            apply: () => {
              r.crownAuthority = clamp(r.crownAuthority + 12);
              addLog(`${r.name}이 왕권으로 후계 구도를 강행하며 권위를 세웠습니다.`);
            },
          },
        ],
      };
    }

    saveState();
    render();
  }

  function resolveEvent(idx) {
    if (!state.pendingEvent) return;
    const ch = state.pendingEvent.choices[idx];
    if (ch && typeof ch.apply === "function") ch.apply();
    state.pendingEvent = null;
    saveState();
    render();
  }

  function nextTurn() {
    if (state.pendingEvent) return;
    const mult = state.season === 3 ? 1.2 : state.season === 4 ? 0.85 : 1.0;

    Object.values(state.realms).forEach((r) => {
      r.gold += Math.round((90 + r.crownAuthority * 0.6) * mult);
      r.food += Math.round((100 + r.stability * 0.5) * mult);
      r.manpower += Math.round(50 + r.stability * 0.4);
      r.supply = clamp(r.supply + 5);
    });

    state.turn += 1;
    if (state.season === 4) {
      state.season = 1;
      state.year += 1;
    } else {
      state.season += 1;
    }

    saveState();
    render();
  }

  function injectStyles() {
    if (document.getElementById("ck-fm-deep-style")) return;
    const st = document.createElement("style");
    st.id = "ck-fm-deep-style";
    st.textContent = `
      .sim-wrap { max-width: 1080px; margin: 16px auto; padding: 18px; border-radius: 12px;
        background: linear-gradient(180deg, #24180f 0%, #140d08 100%); color: #f5e7c9;
        border: 2px solid #c2923c; font-family: "Noto Sans KR", sans-serif; }
      .sim-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; align-items: center; }
      .sim-btn { background: linear-gradient(180deg, #dfb04c 0%, #9b6c1d 100%); color: #191007;
        border: 1px solid #f7d688; border-radius: 7px; padding: 7px 12px; font-weight: 700; cursor: pointer; }
      .sim-btn.alt { background: #2d1f14; color: #efd49d; border-color: #8b6627; }
      .sim-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(125px, 1fr)); gap: 9px; margin: 14px 0; }
      .sim-kpi { background: rgba(255, 236, 194, 0.05); border: 1px solid rgba(212, 168, 79, 0.28);
        border-radius: 8px; padding: 9px; }
      .sim-kpi span { display: block; font-size: 12px; color: #ccb281; }
      .sim-kpi strong { font-size: 17px; color: #ffda7e; }
      .sim-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
      .sim-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 12px; }
      .sim-card { background: rgba(0,0,0,0.28); border: 1px solid rgba(212,168,79,0.25); border-radius: 8px; padding: 12px; }
      .sim-modal { background: #2f1d0e; border: 2px solid #f3c864; border-radius: 10px; padding: 14px; margin-bottom: 14px; }
      .sim-log { max-height: 240px; overflow-y: auto; font-size: 13px; line-height: 1.55; }
    `;
    document.head.appendChild(st);
  }

  function render() {
    injectStyles();
    let root = document.getElementById("ck-fm-deep-app");
    if (!root) {
      root = document.createElement("div");
      root.id = "ck-fm-deep-app";
      document.body.prepend(root);
    }

    const r = state.realms[state.selectedRealmId];
    const seasonLabel = SEASONS[(state.season - 1) % 4];
    const realmChars = state.characters.filter((c) => c.realmId === r.id);
    const heir = state.characters.find((c) => c.id === r.heirId);
    const enemies = Object.values(state.realms).filter((x) => x.id !== r.id);

    const eventBlock = state.pendingEvent
      ? `
      <div class="sim-modal">
        <h3>${state.pendingEvent.title}</h3>
        <p>${state.pendingEvent.desc}</p>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${state.pendingEvent.choices
            .map((c, i) => `<button class="sim-btn" data-ev="${i}">${c.label}</button>`)
            .join("")}
        </div>
      </div>`
      : "";

    let bodyHtml = "";
    if (state.activeTab === "war") {
      bodyHtml = `
        <div class="sim-grid">
          <div class="sim-card">
            <h4>원정 보급 및 군비 지원</h4>
            <p style="font-size:13px; color:#d7c197;">현재 보급률: <strong>${r.supply}%</strong> (보급이 높을수록 원정 병력 손실이 줄어듭니다)</p>
            <button class="sim-btn" id="btn-supply">보급선 강화 (금 90, 식량 110 → 보급 +20%)</button>
          </div>
          ${enemies
            .map(
              (en) => `
            <div class="sim-card">
              <h4>대 ${en.name} 전선</h4>
              <div style="font-size:13px; color:#d7c197; margin-bottom:8px;">
                적 병력: ${en.manpower} · 적 안정도: ${en.stability} · 관계도: ${r.relations[en.id] ?? 0}
              </div>
              <button class="sim-btn" data-war="${en.id}">${en.name} 원정 출병 (병력 차출 · 식량 120)</button>
            </div>`
            )
            .join("")}
        </div>`;
    } else if (state.activeTab === "dynasty") {
      bodyHtml = `
        <div class="sim-grid">
          <div class="sim-card">
            <h4>왕위 계승 및 후계 지정</h4>
            <p style="font-size:13px; color:#d7c197;">현재 후계자: <strong>${heir ? heir.name : "미정"}</strong></p>
            <div style="display:flex; flex-direction:column; gap:6px;">
              ${realmChars
                .filter((c) => c.role !== "군주")
                .map(
                  (c) =>
                    `<button class="sim-btn alt" data-heir="${c.id}">${c.name} (${c.role}) 후계 책봉</button>`
                )
                .join("")}
            </div>
          </div>
          <div class="sim-card">
            <h4>정략 혼인 동맹 (금 150)</h4>
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${enemies
                .map(
                  (en) =>
                    `<button class="sim-btn" data-marry="${r.heirId || realmChars[0].id}|${en.id}">${en.name}과 혼인 동맹 (관계 +30)</button>`
                )
                .join("")}
            </div>
          </div>
        </div>`;
    } else if (state.activeTab === "characters") {
      bodyHtml = `
        <div class="sim-grid">
          ${realmChars
            .map(
              (c) => `
            <div class="sim-card">
              <strong>${c.name}</strong> <span style="font-size:12px; color:#cbb281;">(${c.role} · ${c.family})</span>
              <div style="font-size:13px; margin:6px 0;">
                통솔 ${c.stats.command} · 무력 ${c.stats.martial} · 정치 ${c.stats.politics} · 책략 ${c.stats.intrigue}
              </div>
              <div style="font-size:12px; color:#d7c197;">
                충성 ${c.loyalty} · 야망 ${c.ambition} · 명성 ${c.prestige} · 혼인: ${c.spouse || "미혼"}
              </div>
            </div>`
            )
            .join("")}
        </div>`;
    } else {
      bodyHtml = `
        <div class="sim-card sim-log">
          ${state.chronicle
            .map((x) => `<div><strong>[${x.year}년 ${x.season}]</strong> ${x.text}</div>`)
            .join("")}
        </div>`;
    }

    root.innerHTML = `
      <div class="sim-row" style="border-bottom:1px solid rgba(212,168,79,0.35); padding-bottom:12px;">
        <div>
          <h2 style="margin:0; color:#f4c965;">삼국 왕조 연대기 (전쟁·보급·계승 심화)</h2>
          <div style="font-size:13px; color:#d7c197;">${state.year}년 ${seasonLabel} (${state.turn}턴) · 세력: <strong>${r.name}</strong></div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <select id="sel-realm" style="padding:6px; border-radius:6px; background:#1b1109; color:#f5e7c9; border:1px solid #c2923c;">
            ${Object.values(state.realms)
              .map((x) => `<option value="${x.id}" ${x.id === r.id ? "selected" : ""}>${x.name}</option>`)
              .join("")}
          </select>
          <button class="sim-btn" id="btn-turn">다음 계절 진행</button>
          <button class="sim-btn alt" id="btn-reset">초기화</button>
        </div>
      </div>

      <div class="sim-kpis">
        <div class="sim-kpi"><span>국고(금)</span><strong>${r.gold}</strong></div>
        <div class="sim-kpi"><span>식량</span><strong>${r.food}</strong></div>
        <div class="sim-kpi"><span>병력</span><strong>${r.manpower}</strong></div>
        <div class="sim-kpi"><span>보급률</span><strong>${r.supply}%</strong></div>
        <div class="sim-kpi"><span>왕권</span><strong>${r.crownAuthority}</strong></div>
        <div class="sim-kpi"><span>안정도</span><strong>${r.stability}</strong></div>
      </div>

      ${eventBlock}

      <div class="sim-tabs">
        <button class="sim-btn ${state.activeTab === "war" ? "" : "alt"}" data-tab="war">전쟁·보급</button>
        <button class="sim-btn ${state.activeTab === "dynasty" ? "" : "alt"}" data-tab="dynasty">가문·계승·혼인</button>
        <button class="sim-btn ${state.activeTab === "characters" ? "" : "alt"}" data-tab="characters">인물·장수</button>
        <button class="sim-btn ${state.activeTab === "chronicle" ? "" : "alt"}" data-tab="chronicle">연대기</button>
      </div>

      ${bodyHtml}
    `;

    root.querySelector("#sel-realm")?.addEventListener("change", (e) => {
      state.selectedRealmId = e.target.value;
      saveState();
      render();
    });
    root.querySelector("#btn-turn")?.addEventListener("click", nextTurn);
    root.querySelector("#btn-reset")?.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      state = clone(INITIAL_STATE);
      render();
    });
    root.querySelector("#btn-supply")?.addEventListener("click", reinforceSupply);
    root.querySelectorAll("[data-tab]").forEach((b) =>
      b.addEventListener("click", () => {
        state.activeTab = b.getAttribute("data-tab");
        render();
      })
    );
    root.querySelectorAll("[data-war]").forEach((b) =>
      b.addEventListener("click", () => launchCampaign(b.getAttribute("data-war"), r.heirId))
    );
    root.querySelectorAll("[data-heir]").forEach((b) =>
      b.addEventListener("click", () => appointHeir(b.getAttribute("data-heir")))
    );
    root.querySelectorAll("[data-marry]").forEach((b) => {
      const [cid, tid] = b.getAttribute("data-marry").split("|");
      b.addEventListener("click", () => arrangeMarriage(cid, tid));
    });
    root.querySelectorAll("[data-ev]").forEach((b) =>
      b.addEventListener("click", () => resolveEvent(Number(b.getAttribute("data-ev"))))
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
