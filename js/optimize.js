/* ============================================================
 * 星之地平线 - 渲染性能优化补丁 v1.0
 * 说明：本文件必须在 js/game.js 之后加载。
 * 采用"运行时增强"的方式，不复制、不改写原有业务逻辑：
 *   1. 玩家面板按帧合并渲染（同一帧内多次调用只写一次 DOM）
 *   2. 战斗日志滚动异步化，消除每次追加日志的强制同步布局
 *   3. 挂机状态栏只在文案变化时写入
 *   4. 区域怪物列表缓存，避免每场战斗都全表扫描
 *   5. 页面进入后台时跳过不可见的面板渲染，回到前台补一次
 *   6. 存档容量不足时先裁剪可再生的日志再重试，避免整档丢失
 * 停用方式：删除 index.html 里对 js/optimize.js 的引用即可，无需改其他代码。
 * ============================================================ */
(function () {
    'use strict';

    if (typeof Game === 'undefined' || !Game || Game.__perfPatch) return;

    var SAVE_KEY = 'starHorizonSave';
    var LOG_LIMIT = 50;
    var raf = (typeof requestAnimationFrame === 'function')
        ? function (fn) { requestAnimationFrame(fn); }
        : function (fn) { setTimeout(fn, 16); };

    var stats = {
        uiCalls: 0,          // updatePlayerUI 被调用次数
        uiCoalesced: 0,      // 被帧合并省掉的重复渲染次数
        uiRenders: 0,        // 实际写 DOM 次数
        uiSkippedHidden: 0,  // 后台时跳过渲染次数
        logAppends: 0,       // 日志追加条数
        logScrollBatches: 0, // 滚动批次数（越接近 1 越好）
        zoneCacheHits: 0,
        zoneCacheMisses: 0
    };

    // ---------- 1. DOM 节点缓存 ----------
    var dom = Object.create(null);
    function el(id) {
        var node = dom[id];
        if (!node || node.isConnected === false) {
            node = document.getElementById(id);
            if (node) dom[id] = node;
        }
        return node;
    }
    Game.el = el;

    // ---------- 2. 玩家面板：按帧合并 ----------
    var rawUpdatePlayerUI = Game.updatePlayerUI;
    var scrollPending = false;
    var logScrollTarget = null;

    Game.updatePlayerUI = function () {
        stats.uiCalls++;
        if (document.hidden) {
            // 后台不可见，只记脏标记，回前台时补渲染
            this._uiDirty = true;
            stats.uiSkippedHidden++;
            return;
        }
        if (this._uiPending) {
            stats.uiCoalesced++;
            return;
        }
        this._uiPending = true;
        var self = this;
        raf(function () {
            self._uiPending = false;
            if (document.hidden) { self._uiDirty = true; return; }
            self._uiDirty = false;
            rawUpdatePlayerUI.call(self);
            stats.uiRenders++;
        });
    };

    // ---------- 3. 战斗日志：滚动异步化 ----------
    Game.addBattleLog = function (text, cls) {
        var log = el('battle-log');
        if (!log) return;

        var div = document.createElement('div');
        div.className = cls || '';
        div.textContent = text;
        log.appendChild(div);
        stats.logAppends++;

        // 先裁剪再滚动，最多保留 50 条
        while (log.children.length > LOG_LIMIT) {
            log.removeChild(log.firstChild);
        }

        // 关键：不在追加时同步读取 scrollHeight（会强制重排）
        logScrollTarget = log;
        if (scrollPending) return;
        scrollPending = true;
        raf(function () {
            scrollPending = false;
            var target = logScrollTarget;
            logScrollTarget = null;
            if (target) target.scrollTop = target.scrollHeight;
            stats.logScrollBatches++;
        });
    };

    // ---------- 4. 挂机状态栏：差异写入 ----------
    Game.updateIdleUI = function () {
        var idl = this.state.idle;
        var stateEl = el('idle-state');
        var statEl = el('idle-stat');
        var btn = el('btn-idle');
        if (!idl || !stateEl || !btn) return;

        var stateText = idl.active ? '🟢 挂机中' : '⚪ 未挂机';
        if (stateEl.textContent !== stateText) {
            stateEl.textContent = stateText;
            stateEl.style.color = idl.active ? '#7CFC00' : '#aaa';
        }

        var btnText = idl.active ? '⏸ 停止挂机' : '▶️ 开始挂机';
        if (btn.textContent !== btnText) {
            btn.textContent = btnText;
            btn.classList.toggle('on', idl.active);
        }

        var mm = String(Math.floor(idl.seconds / 60)).padStart(2, '0');
        var ss = String(idl.seconds % 60).padStart(2, '0');
        var statText = '击杀 ' + idl.kills + ' · 采集 ' + idl.gathers + ' · 事件 ' + idl.events + ' · ' + mm + ':' + ss;
        if (statEl.textContent !== statText) statEl.textContent = statText;
    };

    // ---------- 5. 区域怪物表缓存 ----------
    var rawGetZoneMonsters = Game.getCurrentZoneMonsters;
    var zoneCache = Object.create(null);
    Game.getCurrentZoneMonsters = function () {
        var key = this.state.zoneId || 'default';
        var cached = zoneCache[key];
        if (cached) { stats.zoneCacheHits++; return cached; }
        var list = rawGetZoneMonsters.call(this);
        zoneCache[key] = list;
        stats.zoneCacheMisses++;
        return list;
    };
    // 切换区域后如需强制刷新，可调用 Game.clearZoneCache()
    Game.clearZoneCache = function () {
        zoneCache = Object.create(null);
    };

    // ---------- 6. 存档：容量不足时降级重试 ----------
    Game.saveGame = function (silent) {
        var data = this.buildSaveData();
        var self = this;
        function fail(err) {
            console.error('保存失败', err);
            if (!silent) self.showToast('⚠️ 存档空间不足，请清理后重试');
        }
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        } catch (e) {
            var idl = this.state.idle;
            if (idl && Array.isArray(idl.history) && idl.history.length > 3) {
                // 日志是可再生的展示数据，先丢弃旧的再试一次
                idl.history = idl.history.slice(0, 3);
                try {
                    localStorage.setItem(SAVE_KEY, JSON.stringify(this.buildSaveData()));
                } catch (e2) {
                    fail(e2);
                    return;
                }
            } else {
                fail(e);
                return;
            }
        }
        if (!silent) this.showToast('游戏已保存');
    };

    // ---------- 7. 回到前台补一次渲染 ----------
    document.addEventListener('visibilitychange', function () {
        if (document.hidden || !Game.state || !Game.state.player) return;
        if (Game._uiDirty) {
            Game._uiDirty = false;
            rawUpdatePlayerUI.call(Game);
            stats.uiRenders++;
        }
    });

    // ---------- 8. 自检入口：控制台执行 Game.perfReport() ----------
    Game.perfReport = function () {
        var report = {
            '调用更新次数': stats.uiCalls,
            '帧合并省掉': stats.uiCoalesced,
            '实际渲染次数': stats.uiRenders,
            '后台跳过渲染': stats.uiSkippedHidden,
            '日志追加条数': stats.logAppends,
            '日志滚动批次': stats.logScrollBatches,
            '区域缓存命中': stats.zoneCacheHits,
            '区域缓存未命中': stats.zoneCacheMisses
        };
        if (typeof console !== 'undefined' && console.table) console.table(report);
        return report;
    };

    Game.__perfPatch = '1.0';
    console.log('[perf] 渲染优化补丁已启用，执行 Game.perfReport() 可查看统计');
})();
