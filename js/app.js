/* =============================================
   Slot Scorer — app.js  (全機能統合版)
   ============================================= */

const App = (() => {

  /* ---------- デフォルト設定 ---------- */
  const DEFAULT_SECTIONS = [
    {
      id: 'machine',
      label: '機種',
      visible: true,
      weight: 1.0,
      rows: [
        { id: 'machine1', label: '機種1', score: 0 },
        { id: 'machine2', label: '機種2', score: 0 },
        { id: 'machine3', label: '機種3', score: 0 },
      ]
    },
    {
      id: 'table',
      label: '台番号',
      visible: true,
      weight: 1.0,
      rows: [
        { id: 'table1', label: '台番号1', score: 0 },
        { id: 'table2', label: '台番号2', score: 0 },
        { id: 'table3', label: '台番号3', score: 0 },
        { id: 'table4', label: '台番号4', score: 0 },
      ]
    },
    {
      id: 'custom',
      label: '自由項目',
      visible: true,
      weight: 1.0,
      rows: [
        { id: 'customA', label: '自由入力A', score: 0 },
        { id: 'customB', label: '自由入力B', score: 0 },
      ]
    }
  ];

  /* ---------- 状態 ---------- */
  let selectedCard = 'A';
  let cardScores = { A: 0, B: 0 };
  let sections = [];
  let presets = [];
  let history = [];
  let settings = { theme: 'dark-red' };
  let barChart = null;
  let radarChart = null;

  /* ---------- 初期化 ---------- */
  function init() {
    loadStorage();
    renderSections();
    renderPresetBtns();
    renderWeightSettings();
    renderVisibilitySettings();
    renderHistory();
    applyTheme(settings.theme);
    updateScoreDisplay();
  }

  /* ---------- ストレージ ---------- */
  function loadStorage() {
    try {
      sections  = JSON.parse(localStorage.getItem('ss_sections'))  || deepClone(DEFAULT_SECTIONS);
      presets   = JSON.parse(localStorage.getItem('ss_presets'))   || [];
      history   = JSON.parse(localStorage.getItem('ss_history'))   || [];
      settings  = JSON.parse(localStorage.getItem('ss_settings'))  || { theme: 'dark-red' };
      cardScores = JSON.parse(localStorage.getItem('ss_scores'))   || { A: 0, B: 0 };
    } catch(e) {
      sections  = deepClone(DEFAULT_SECTIONS);
      presets   = [];
      history   = [];
      settings  = { theme: 'dark-red' };
      cardScores = { A: 0, B: 0 };
    }
  }

  function save() {
    localStorage.setItem('ss_sections', JSON.stringify(sections));
    localStorage.setItem('ss_presets',  JSON.stringify(presets));
    localStorage.setItem('ss_history',  JSON.stringify(history));
    localStorage.setItem('ss_settings', JSON.stringify(settings));
    localStorage.setItem('ss_scores',   JSON.stringify(cardScores));
  }

  function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }

  /* ---------- タブ切替 ---------- */
  function openTab(name) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    document.getElementById('tab-' + name).classList.add('active');
    document.querySelector(`.tab-btn[data-tab="${name}"]`).classList.add('active');
    if (name === 'chart') renderCharts();
  }

  /* ---------- カード選択 ---------- */
  function selectCard(side) {
    selectedCard = side;
    document.getElementById('cardA').classList.toggle('active', side === 'A');
    document.getElementById('cardB').classList.toggle('active', side === 'B');
  }

  /* ---------- スコア更新 ---------- */
  function updateScoreDisplay() {
    const maxPossible = calcMaxPossible();
    ['A','B'].forEach(side => {
      const el = document.getElementById('score' + side);
      if (el) el.textContent = cardScores[side];
      const bar = document.getElementById('bar' + side);
      if (bar) {
        const pct = maxPossible > 0 ? Math.min(100, (cardScores[side] / maxPossible) * 100) : 0;
        bar.style.width = pct + '%';
      }
    });
    // カードの光り具合
    ['A','B'].forEach(side => {
      const card = document.getElementById('card' + side);
      if (!card) return;
      const other = side === 'A' ? 'B' : 'A';
      card.classList.toggle('winning', cardScores[side] > cardScores[other]);
    });
    save();
  }

  function calcMaxPossible() {
    let max = 0;
    sections.forEach(sec => {
      if (!sec.visible) return;
      sec.rows.forEach(row => { max += row.score * (sec.weight || 1.0); });
    });
    return max || 1;
  }

  /* ---------- ＋／－ ボタン ---------- */
  function applyScore(sectionId, rowId, sign) {
    const sec = sections.find(s => s.id === sectionId);
    if (!sec) return;
    const row = sec.rows.find(r => r.id === rowId);
    if (!row) return;
    const pts = Math.round(row.score * (sec.weight || 1.0));
    cardScores[selectedCard] = Math.max(0, cardScores[selectedCard] + sign * pts);
    updateScoreDisplay();
  }

  /* ---------- セクション描画 ---------- */
  function renderSections() {
    const container = document.getElementById('sectionsContainer');
    container.innerHTML = '';
    sections.forEach(sec => {
      if (!sec.visible) return;
      const block = document.createElement('div');
      block.className = 'section-block';
      block.id = 'sec-' + sec.id;
      block.innerHTML = `<h2>${sec.label} <span class="weight-badge">×${(sec.weight||1).toFixed(1)}</span></h2>`;
      sec.rows.forEach(row => {
        const rowEl = document.createElement('div');
        rowEl.className = 'input-row';
        rowEl.innerHTML = `
          <input type="text" value="${row.label}" placeholder="項目名"
                 oninput="App.updateRowLabel('${sec.id}','${row.id}',this.value)">
          <input type="number" value="${row.score||''}" placeholder="点数" min="0" max="999"
                 oninput="App.updateRowScore('${sec.id}','${row.id}',this.value)">
          <button class="btn-plus"  onclick="App.applyScore('${sec.id}','${row.id}', 1)">＋</button>
          <button class="btn-minus" onclick="App.applyScore('${sec.id}','${row.id}',-1)">－</button>
        `;
        block.appendChild(rowEl);
      });
      container.appendChild(block);
    });
  }

  function updateRowLabel(sectionId, rowId, val) {
    const sec = sections.find(s => s.id === sectionId);
    if (!sec) return;
    const row = sec.rows.find(r => r.id === rowId);
    if (row) row.label = val;
    save();
  }

  function updateRowScore(sectionId, rowId, val) {
    const sec = sections.find(s => s.id === sectionId);
    if (!sec) return;
    const row = sec.rows.find(r => r.id === rowId);
    if (row) row.score = parseFloat(val) || 0;
    renderWeightBadges();
    save();
  }

  function renderWeightBadges() {
    sections.forEach(sec => {
      const badge = document.querySelector(`#sec-${sec.id} .weight-badge`);
      if (badge) badge.textContent = `×${(sec.weight||1).toFixed(1)}`;
    });
  }

  /* ---------- プリセット ---------- */
  function renderPresetBtns() {
    const container = document.getElementById('presetBtns');
    container.innerHTML = '';
    presets.forEach((p, i) => {
      const btn = document.createElement('button');
      btn.className = 'preset-btn';
      btn.textContent = p.name;
      btn.onclick = () => loadPreset(i);
      // 長押しで削除
      btn.addEventListener('contextmenu', e => { e.preventDefault(); deletePreset(i); });
      container.appendChild(btn);
    });
  }

  function savePreset() {
    document.getElementById('presetModal').style.display = 'flex';
    document.getElementById('presetNameInput').value = '';
    setTimeout(() => document.getElementById('presetNameInput').focus(), 100);
  }

  function confirmSavePreset() {
    const name = document.getElementById('presetNameInput').value.trim();
    if (!name) return;
    presets.push({ name, sections: deepClone(sections) });
    save();
    renderPresetBtns();
    closeModal('presetModal');
  }

  function loadPreset(index) {
    if (!presets[index]) return;
    sections = deepClone(presets[index].sections);
    save();
    renderSections();
    renderWeightSettings();
    renderVisibilitySettings();
  }

  function deletePreset(index) {
    if (!confirm(`「${presets[index].name}」を削除しますか？`)) return;
    presets.splice(index, 1);
    save();
    renderPresetBtns();
  }

  function clearPresets() {
    if (!confirm('プリセットをすべて削除しますか？')) return;
    presets = [];
    save();
    renderPresetBtns();
  }

  /* ---------- 設定：重み付け ---------- */
  function renderWeightSettings() {
    const container = document.getElementById('weightSettings');
    container.innerHTML = '';
    sections.forEach(sec => {
      const row = document.createElement('div');
      row.className = 'weight-row';
      row.innerHTML = `
        <span class="weight-label">${sec.label}</span>
        <div class="weight-controls">
          <button onclick="App.changeWeight('${sec.id}',-0.1)">－</button>
          <span class="weight-val" id="wv-${sec.id}">×${(sec.weight||1).toFixed(1)}</span>
          <button onclick="App.changeWeight('${sec.id}', 0.1)">＋</button>
        </div>
      `;
      container.appendChild(row);
    });
  }

  function changeWeight(sectionId, delta) {
    const sec = sections.find(s => s.id === sectionId);
    if (!sec) return;
    sec.weight = Math.round(Math.max(0.5, Math.min(3.0, (sec.weight||1) + delta)) * 10) / 10;
    const el = document.getElementById('wv-' + sectionId);
    if (el) el.textContent = `×${sec.weight.toFixed(1)}`;
    renderWeightBadges();
    save();
  }

  /* ---------- 設定：表示/非表示 ---------- */
  function renderVisibilitySettings() {
    const container = document.getElementById('visibilitySettings');
    container.innerHTML = '';
    sections.forEach(sec => {
      const row = document.createElement('div');
      row.className = 'visibility-row';
      row.innerHTML = `
        <span>${sec.label}</span>
        <label class="toggle-switch">
          <input type="checkbox" ${sec.visible ? 'checked' : ''}
                 onchange="App.toggleVisibility('${sec.id}',this.checked)">
          <span class="toggle-slider"></span>
        </label>
      `;
      container.appendChild(row);
    });
  }

  function toggleVisibility(sectionId, visible) {
    const sec = sections.find(s => s.id === sectionId);
    if (sec) sec.visible = visible;
    save();
    renderSections();
  }

  /* ---------- テーマ ---------- */
  function setTheme(theme) {
    settings.theme = theme;
    applyTheme(theme);
    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === theme);
    });
    save();
  }

  function applyTheme(theme) {
    document.body.dataset.theme = theme;
    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.theme === theme);
    });
  }

  /* ---------- グラフ ---------- */
  function renderCharts() {
    renderBarChart();
    renderRadarChart();
  }

  function renderBarChart() {
    const ctx = document.getElementById('barChartCanvas').getContext('2d');
    if (barChart) barChart.destroy();
    const accent = getAccentColor();
    barChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['台 A', '台 B'],
        datasets: [{
          data: [cardScores.A, cardScores.B],
          backgroundColor: [accent + 'cc', '#444c'],
          borderColor: [accent, '#666'],
          borderWidth: 2,
          borderRadius: 8,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { color: '#aaa' },
            grid: { color: '#333' }
          },
          x: { ticks: { color: '#aaa' }, grid: { display: false } }
        }
      }
    });
  }

  function renderRadarChart() {
    const ctx = document.getElementById('radarChartCanvas').getContext('2d');
    if (radarChart) radarChart.destroy();
    const accent = getAccentColor();

    // セクションごとの最大点数（設定値の合計 × weight）を比較
    const labels = sections.filter(s => s.visible).map(s => s.label);
    const maxPerSec = sections.filter(s => s.visible).map(sec =>
      sec.rows.reduce((sum, r) => sum + r.score, 0) * (sec.weight || 1)
    );

    radarChart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels,
        datasets: [
          {
            label: '台 A',
            data: maxPerSec,
            backgroundColor: accent + '33',
            borderColor: accent,
            borderWidth: 2,
            pointBackgroundColor: accent,
          },
          {
            label: '台 B',
            data: maxPerSec.map(v => v * 0.7), // デモ：台Bは仮表示
            backgroundColor: '#4488ff33',
            borderColor: '#4488ff',
            borderWidth: 2,
            pointBackgroundColor: '#4488ff',
          }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: '#ccc' } } },
        scales: {
          r: {
            ticks: { color: '#888', backdropColor: 'transparent' },
            grid: { color: '#333' },
            pointLabels: { color: '#ccc', font: { size: 13 } }
          }
        }
      }
    });
  }

  function getAccentColor() {
    const theme = settings.theme || 'dark-red';
    const map = {
      'dark-red':   '#ff4444',
      'dark-gold':  '#ffaa00',
      'light-blue': '#2266ff',
      'dark-cyan':  '#00cccc',
    };
    return map[theme] || '#ff4444';
  }

  /* ---------- 履歴 ---------- */
  function saveHistory() {
    const store   = prompt('店舗名を入力（省略可）') || '';
    const note    = prompt('メモを入力（省略可）') || '';
    const entry = {
      id:      Date.now(),
      date:    new Date().toLocaleDateString('ja-JP'),
      store,
      note,
      scoreA:  cardScores.A,
      scoreB:  cardScores.B,
      sections: deepClone(sections),
    };
    history.unshift(entry);
    save();
    renderHistory();
    openTab('history');
  }

  function renderHistory() {
    const list = document.getElementById('historyList');
    const storeFilter   = (document.getElementById('filterStore')?.value   || '').toLowerCase();
    const machineFilter = (document.getElementById('filterMachine')?.value || '').toLowerCase();

    const filtered = history.filter(h => {
      const storeOk   = !storeFilter   || (h.store||'').toLowerCase().includes(storeFilter);
      const machineOk = !machineFilter || JSON.stringify(h.sections||'').toLowerCase().includes(machineFilter);
      return storeOk && machineOk;
    });

    if (!filtered.length) {
      list.innerHTML = '<div class="empty-msg">履歴がありません</div>';
      return;
    }

    list.innerHTML = filtered.map(h => `
      <div class="history-card" onclick="App.openHistoryDetail(${h.id})">
        <div class="hc-date">${h.date} ${h.store ? '🏪 ' + h.store : ''}</div>
        <div class="hc-scores">
          <span class="hc-score ${h.scoreA > h.scoreB ? 'hc-win' : ''}">A: ${h.scoreA}pt</span>
          <span class="hc-vs">vs</span>
          <span class="hc-score ${h.scoreB > h.scoreA ? 'hc-win' : ''}">B: ${h.scoreB}pt</span>
        </div>
        ${h.note ? `<div class="hc-note">${h.note}</div>` : ''}
        <button class="hc-delete" onclick="event.stopPropagation();App.deleteHistory(${h.id})">✕</button>
      </div>
    `).join('');
  }

  function openHistoryDetail(id) {
    const h = history.find(e => e.id === id);
    if (!h) return;
    const modal = document.getElementById('historyModalContent');
    modal.innerHTML = `
      <h3>${h.date} ${h.store ? '— ' + h.store : ''}</h3>
      <div style="display:flex;gap:16px;margin:12px 0;">
        <div style="flex:1;text-align:center;">
          <div style="font-size:12px;color:#aaa;">台 A</div>
          <div style="font-size:36px;font-weight:700;">${h.scoreA}</div>
        </div>
        <div style="flex:1;text-align:center;">
          <div style="font-size:12px;color:#aaa;">台 B</div>
          <div style="font-size:36px;font-weight:700;">${h.scoreB}</div>
        </div>
      </div>
      ${h.note ? `<p style="color:#aaa;font-size:13px;">📝 ${h.note}</p>` : ''}
      <button class="btn-primary" onclick="App.closeModal('historyModal')" style="width:100%;margin-top:12px;">閉じる</button>
    `;
    document.getElementById('historyModal').style.display = 'flex';
  }

  function deleteHistory(id) {
    if (!confirm('この履歴を削除しますか？')) return;
    history = history.filter(h => h.id !== id);
    save();
    renderHistory();
  }

  function clearHistory() {
    if (!confirm('履歴をすべて削除しますか？')) return;
    history = [];
    save();
    renderHistory();
  }

  /* ---------- 共有（Canvas → 画像） ---------- */
  function shareScore() {
    // スナップショット要素を更新
    document.getElementById('snapScoreA').textContent = cardScores.A;
    document.getElementById('snapScoreB').textContent = cardScores.B;
    const snap = document.getElementById('snapItems');
    snap.innerHTML = sections.filter(s=>s.visible).map(sec =>
      `<div style="margin-bottom:8px;"><strong>${sec.label}</strong> ×${(sec.weight||1).toFixed(1)}<br>` +
      sec.rows.map(r => `${r.label}：${r.score}pt`).join(' / ') + '</div>'
    ).join('');

    const el = document.getElementById('shareSnapshot');
    el.style.left = '-9999px';

    if (typeof html2canvas !== 'undefined') {
      html2canvas(el, { backgroundColor: '#111', scale: 2 }).then(canvas => {
        canvas.toBlob(blob => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'slot-score.png';
          a.click();
          URL.revokeObjectURL(url);
        });
      });
    } else {
      // html2canvasなければテキストコピー
      const text = `【Slot Scorer】\n台A: ${cardScores.A}pt / 台B: ${cardScores.B}pt`;
      navigator.clipboard?.writeText(text).then(() => alert('スコアをクリップボードにコピーしました！'));
    }
  }

  /* ---------- モーダル ---------- */
  function closeModal(id, event) {
    if (event && event.target !== document.getElementById(id)) return;
    document.getElementById(id).style.display = 'none';
  }

  /* ---------- 公開API ---------- */
  window.addEventListener('DOMContentLoaded', init);

  return {
    openTab, selectCard, applyScore,
    updateRowLabel, updateRowScore,
    savePreset, confirmSavePreset, loadPreset, deletePreset, clearPresets,
    renderHistory, openHistoryDetail, deleteHistory, clearHistory,
    saveHistory, shareScore,
    setTheme, changeWeight, toggleVisibility,
    closeModal,
  };

})();
