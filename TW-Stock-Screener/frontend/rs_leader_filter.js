/**
 * 抗跌領漲三態 × 一年新高（RS Leader 3-State Filter，2026-12-18）
 * - 與 LINE「🚀 飆股雷達」共用同一套 rs_leader_indicator.py 量化引擎：
 *   🔥 剛轉強（突破前高＋5/10/20MA三線翻揚＋KD中低檔轉多）
 *   🚀 漲勢延續（三線多頭發散＋KD>=80高檔鈍化）
 *   📌 強勢整理（前4日曾長紅突破＋量縮回測守穩上揚5MA）
 *   🏆 破一年高（連續3日收盤站穩前一年高點）
 * - 支援上方一鍵快捷按鈕（#qf-rs-leader）與細分位階膠囊按鈕篩選
 */
(function () {
    const META = {
        '剛轉強':   { icon: '🔥', label: '剛轉強起漲', bg: 'rgba(239,68,68,0.22)',   border: '#f87171', color: '#fca5a5', rank: 40 },
        '破一年高': { icon: '🏆', label: '破一年高',   bg: 'rgba(245,158,11,0.22)',  border: '#fbbf24', color: '#fde68a', rank: 30 },
        '漲勢延續': { icon: '🚀', label: '漲勢延續',   bg: 'rgba(168,85,247,0.22)',  border: '#c084fc', color: '#e9d5ff', rank: 20 },
        '強勢整理': { icon: '📌', label: '守5MA整理',  bg: 'rgba(20,184,166,0.22)',  border: '#2dd4bf', color: '#99f6e4', rank: 10 },
    };

    const OPTIONS = [
        { value: 'all',      label: '全部' },
        { value: 'any',      label: '⚡ 全部領漲三態' },
        { value: '剛轉強',   label: '🔥 剛轉強起漲' },
        { value: '漲勢延續', label: '🚀 漲勢延續' },
        { value: '強勢整理', label: '📌 守5MA整理' },
        { value: '破一年高', label: '🏆 破一年高' },
    ];

    const st = { mode: 'all' };
    window.RS_LEADER_FILTER = st;

    function getStates(rs) {
        if (!rs) return [];
        if (Array.isArray(rs.states) && rs.states.length) return rs.states;
        if (rs.state && rs.state !== '無') return [rs.state];
        return [];
    }

    function esc(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    window.rsLeaderPass = function (rs) {
        if (st.mode === 'all') return true;
        const states = getStates(rs);
        if (!states.length) return false;
        if (st.mode === 'any') return true;
        return states.includes(st.mode);
    };

    window.rsLeaderRank = function (rs) {
        if (!rs || !rs.state || rs.state === '無') return 0;
        const m = META[rs.state];
        const base = m ? m.rank * 100 : 0;
        return base + (Number(rs.score) || 0);
    };

    window.setRsLeaderMode = function (mode) {
        st.mode = mode || 'all';
        syncUI();
    };

    window.renderRsLeaderBadge = function (rs) {
        const states = getStates(rs);
        if (!states.length) {
            return '<span style="opacity:.38">--</span>';
        }
        const primary = states[0];
        const m = META[primary] || { icon: '⚡', label: primary, bg: 'rgba(148,163,184,0.2)', border: '#94a3b8', color: '#e2e8f0' };
        const extra = states.length > 1 ? ' +破年高' : '';
        const tip = rs.structure_note ? esc(rs.structure_note) : esc(states.join('、'));
        return `<span title="${tip}" style="display:inline-block;padding:2px 8px;border-radius:99px;font-size:11px;font-weight:700;white-space:nowrap;background:${m.bg};border:1px solid ${m.border};color:${m.color}">${m.icon} ${esc(m.label)}${extra}</span>`;
    };

    window.renderRsLeaderDetail = function (rs) {
        if (!rs || !rs.state || rs.state === '無') return '';
        const states = getStates(rs);
        const stText = states.map(s => `${(META[s] && META[s].icon) || ''} ${(META[s] && META[s].label) || s}`).join(' ／ ');
        const sig = rs.signal_strength || '中';
        const sigBadge = sig === '強' ? '🟢 強' : (sig === '中' ? '🟡 中' : '⚪ 弱');
        const rsText = (rs.rs_5d != null && rs.rs_10d != null)
            ? `5日 ${rs.rs_5d >= 0 ? '+' : ''}${Number(rs.rs_5d).toFixed(1)}% ／ 10日 ${rs.rs_10d >= 0 ? '+' : ''}${Number(rs.rs_10d).toFixed(1)}%`
            : '--';
        const kdText = (rs.k != null && rs.d != null) ? `K ${Number(rs.k).toFixed(1)} ／ D ${Number(rs.d).toFixed(1)}` : '--';
        const maText = (rs.ma5 != null && rs.ma10 != null && rs.ma20 != null)
            ? `${Number(rs.ma5).toFixed(2)} / ${Number(rs.ma10).toFixed(2)} / ${Number(rs.ma20).toFixed(2)}`
            : '--';
        const supText = (rs.support_low != null && rs.support_high != null)
            ? `${Number(rs.support_low).toFixed(2)} ~ ${Number(rs.support_high).toFixed(2)}`
            : '--';
        const defText = rs.defense_ref != null ? `${Number(rs.defense_ref).toFixed(2)}` : '--';
        const volText = rs.vol_lots != null ? `${Number(rs.vol_lots).toLocaleString()} 張 (${Number(rs.vol_ratio || 0).toFixed(1)}x)` : '--';
        const noteRow = rs.structure_note
            ? `<div style="margin-top:6px;padding:6px 8px;border-radius:6px;background:rgba(168,85,247,0.12);border:1px solid rgba(168,85,247,0.32);color:#e9d5ff;font-size:11px;line-height:1.45">${esc(rs.structure_note)}</div>`
            : '';
        return `
            <div class="detail-group">
                <h4>⚡ 抗跌領漲三態結構</h4>
                <div class="detail-item"><span class="lbl">位階狀態</span><span class="val">${esc(stText)}</span></div>
                <div class="detail-item"><span class="lbl">訊號強度</span><span class="val">${esc(sigBadge)}</span></div>
                <div class="detail-item"><span class="lbl">相對大盤超額RS</span><span class="val pos">${esc(rsText)}</span></div>
                <div class="detail-item"><span class="lbl">5 / 10 / 20MA</span><span class="val">${esc(maText)}</span></div>
                <div class="detail-item"><span class="lbl">KD (9,3,3)</span><span class="val">${esc(kdText)}</span></div>
                <div class="detail-item"><span class="lbl">日成交量(量比)</span><span class="val">${esc(volText)}</span></div>
                <div class="detail-item"><span class="lbl">近期支撐區(5~10MA)</span><span class="val pos">${esc(supText)}</span></div>
                <div class="detail-item"><span class="lbl">支撐失守參考(20MA)</span><span class="val neg">${esc(defText)}</span></div>
                ${noteRow}
            </div>`;
    };

    window.updateRsLeaderCounts = function (items) {
        if (!Array.isArray(items)) return;
        const counts = { all: items.length, any: 0, '剛轉強': 0, '漲勢延續': 0, '強勢整理': 0, '破一年高': 0 };
        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            const rs = it && it.technical_daily && it.technical_daily.rs_leader;
            const states = getStates(rs);
            if (!states.length) continue;
            counts.any++;
            for (let j = 0; j < states.length; j++) {
                if (counts[states[j]] != null) counts[states[j]]++;
            }
        }
        document.querySelectorAll('.rs3-pill').forEach(btn => {
            const val = btn.dataset.val;
            const base = btn.dataset.label;
            const cnt = counts[val];
            btn.textContent = val === 'all' ? base : `${base} (${cnt || 0})`;
        });
    };

    function rerun() {
        if (typeof window.applyFilters === 'function') window.applyFilters();
    }

    function syncUI() {
        const valEl = document.getElementById('val-rs-leader');
        if (valEl) {
            const found = OPTIONS.find(o => o.value === st.mode);
            valEl.textContent = found ? found.label : '全部';
        }
        document.querySelectorAll('.rs3-pill').forEach(btn => {
            const val = btn.dataset.val;
            const on = val === st.mode;
            const m = META[val];
            if (on) {
                btn.style.background = m ? m.bg : 'rgba(168,85,247,0.26)';
                btn.style.borderColor = m ? m.border : '#c084fc';
                btn.style.color = m ? m.color : '#f3e8ff';
                btn.style.fontWeight = '700';
            } else {
                btn.style.background = 'transparent';
                btn.style.borderColor = 'rgba(255,255,255,0.18)';
                btn.style.color = 'inherit';
                btn.style.fontWeight = '400';
            }
        });
    }

    function build() {
        const grid = document.querySelector('.filter-grid');
        if (!grid || document.getElementById('rs-leader-filter-group')) return;
        const box = document.createElement('div');
        box.id = 'rs-leader-filter-group';
        box.className = 'filter-group rs3-filter-group';
        box.style.gridColumn = '1 / -1';
        box.innerHTML = `
            <label>⚡ 抗跌領漲三態（同步飆股雷達）：<span id="val-rs-leader" style="color:#c084fc;font-weight:700">全部</span>
                <span style="opacity:.65;font-size:11px">（日線 5/10/20MA 三線翻揚 × RS 相對大盤強勢 × KD 位階分態）</span></label>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
                ${OPTIONS.map(o => `<button type="button" class="rs3-pill" data-val="${o.value}" data-label="${o.label}"
                    style="font-size:12px;padding:5px 11px;border-radius:99px;border:1px solid rgba(255,255,255,0.18);background:transparent;color:inherit;cursor:pointer;transition:all .15s">${o.label}</button>`).join('')}
            </div>`;
        grid.appendChild(box);

        box.querySelectorAll('.rs3-pill').forEach(btn => btn.addEventListener('click', () => {
            const val = btn.dataset.val;
            st.mode = (st.mode === val && val !== 'all') ? 'all' : val;
            if (st.mode !== 'all' && window.appState && window.appState.filters) {
                window.appState.filters.timeframe = 'daily';
                const sel = document.getElementById('filter-timeframe');
                if (sel) sel.value = 'daily';
            }
            syncUI();
            rerun();
        }));
        syncUI();
    }

    // 點擊其他快速篩選或全部重置時，重設為「全部」（但點擊 #qf-rs-leader 本身則切換為 'any'）
    document.addEventListener('click', (e) => {
        const t = e.target.closest && e.target.closest('[id^="qf-"]');
        if (!t) return;
        if (t.id === 'qf-rs-leader') {
            st.mode = 'any';
        } else {
            st.mode = 'all';
        }
        syncUI();
    }, true);

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
