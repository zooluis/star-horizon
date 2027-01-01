// ============================================================
// 星之地平线 - 游戏核心逻辑
// 世界观取材自《记录的地平线》（幻境神话 Elder Tale）
// ============================================================

const Game = {
    // 游戏状态
    state: {
        started: false,
        battleClass: null,
        lifeClass: null,
        player: null,
        currentEnemy: null,
        inBattle: false,
        gathering: false,
        selectedBattleClass: null,
        selectedLifeClass: null,
        currentBagFilter: 'all',
        selectedItem: null,
        buffs: [],
        enemyBuffs: [],
        idle: null,
        zoneId: 'herb_garden',
        guild: null,
        auction: null,
        partners: [],        // v2.5.0：可追求多位伴侣/迎娶多位妻子
        partnerFocus: null,  // 当前查看的伴侣 id
        children: [],        // v2.5.0：可生育多个孩子
        pregnancies: [],     // v3.5.0：多位妻子可同时怀孕（数组）
        pregnancy: null,     // v2.5.0 旧版单孕期（迁移用）
        childPregnancies: [], // v3.5.0：多位成年女儿可同时孕育孙辈（数组）
        childPregnancy: null, // v3.1.0：成年女儿的孕期（孙辈，旧版单条迁移用）
        worldBoss: null,     // v3.4.0：世界BOSS
        lastSeen: Date.now()
    },

    // 初始化
    init: function() {
        this.bindEvents();
        this.checkSaveData();
        console.log('游戏初始化完成');
    },

    // 绑定事件
    bindEvents: function() {
        const self = this;

        // 启动画面
        document.getElementById('btn-new-game').addEventListener('click', () => self.newGame());
        document.getElementById('btn-continue').addEventListener('click', () => self.continueGame());

        // 职业选择
        document.getElementById('btn-confirm-class').addEventListener('click', () => self.confirmClass());

        // 模式切换
        document.querySelectorAll('.mode-tab').forEach(tab => {
            tab.addEventListener('click', () => self.switchMode(tab.dataset.mode));
        });

        // 战斗按钮
        document.getElementById('btn-attack').addEventListener('click', () => self.playerAttack());
        document.getElementById('btn-flee').addEventListener('click', () => self.flee());
        document.getElementById('btn-next-enemy').addEventListener('click', () => self.spawnEnemy());

        // 生活按钮
        document.getElementById('btn-gather').addEventListener('click', () => self.startGathering());
        document.getElementById('btn-craft').addEventListener('click', () => self.openCraftMenu());

        // 背包标签
        document.querySelectorAll('.bag-tab').forEach(tab => {
            tab.addEventListener('click', () => self.switchBagFilter(tab.dataset.bag));
        });

        // 菜单项
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', () => self.openMenu(item.dataset.menu));
        });

        // 弹窗关闭
        document.getElementById('modal-close').addEventListener('click', () => self.closeModal());
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target.id === 'modal-overlay') self.closeModal();
        });

        // 挂机按钮
        const idleBtn = document.getElementById('btn-idle');
        if (idleBtn) idleBtn.addEventListener('click', () => self.toggleIdle());

        // 页面隐藏/恢复：记录时间，回来时结算离线收益
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                self.state.lastSeen = Date.now();
                self.saveGame(false);
            } else {
                self.resolveOffline();
                self.updateIdleUI();
            }
        });

        // v3.6.1：存档三重保险——定时自动保存 + 退出前保存 + 异常兜底
        clearInterval(self._autoSaveIv);
        self._autoSaveIv = setInterval(() => {
            if (self.state && self.state.player) self.saveGame(true);
        }, 30000);
        window.addEventListener('beforeunload', () => {
            if (self.state && self.state.player) {
                self.state.lastSeen = Date.now();
                try { localStorage.setItem('starHorizonSave', JSON.stringify(self.buildSaveData())); } catch (e) {}
            }
        });
    },

    // 检查存档
    checkSaveData: function() {
        const save = localStorage.getItem('starHorizonSave');
        const btn = document.getElementById('btn-continue');
        if (save) {
            btn.disabled = false;
            btn.style.opacity = '1';
        } else {
            btn.disabled = true;
            btn.style.opacity = '0.5';
        }
    },

    // 新游戏
    newGame: function() {
        this.state.selectedBattleClass = null;
        this.state.selectedLifeClass = null;
        this.showScreen('class-select-screen');
        this.renderClassSelection();
    },

    // 继续游戏
    continueGame: function() {
        const save = localStorage.getItem('starHorizonSave');
        if (!save) {
            this.showToast('没有找到存档');
            return;
        }
        try {
            const data = JSON.parse(save);
            this.state.player = data.player;
            // v3.4.1：旧存档四维属性防御迁移
            const p = this.state.player;
            p.attrs = p.attrs || { atk: 0, def: 0, agi: 0, luk: 0 };
            p.attrPoints = p.attrPoints || 0;
            // v3.6.0：旧档迁移——元素攻击/永久强化/饰品槽
            p.equipment = p.equipment || { weapon: null, armor: null, accessory: null };
            if (!p.equipment.accessory) p.equipment.accessory = null;
            p.elemPower = p.elemPower || { fire: 0, water: 0, grass: 0, light: 0, dark: 0 };
            p.permaBuffs = p.permaBuffs || { atk: 0, def: 0, hp: 0, gold: 0 };
            this.state.battleClass = data.battleClass;
            this.state.lifeClass = data.lifeClass;
            this.state.zoneId = data.zoneId || 'herb_garden';
            this.state.guild = data.guild || null;
            // v2.5.0：旧存档兼容——单伴侣/单孩子迁移为数组，数组格式直接取
            this.state.partners = data.partners || (Array.isArray(data.partner) ? data.partner : (data.partner ? [data.partner] : []));
            this.state.partnerFocus = data.partnerFocus || null;
            this.state.children = data.children || (Array.isArray(data.child) ? data.child : (data.child ? [data.child] : []));
            this.state.pregnancy = data.pregnancy || null;
            // v3.5.0：旧存档迁移——单孕期转多孕期数组
            if (this.state.pregnancy) {
                this.state.pregnancies = [this.state.pregnancy];
                this.state.pregnancy = null;
            } else {
                this.state.pregnancies = data.pregnancies || [];
            }
            this.state.childPregnancy = data.childPregnancy || null;
            // v3.5.0：孙辈孕期迁移——旧单条转数组
            if (this.state.childPregnancy) {
                this.state.childPregnancies = [this.state.childPregnancy];
                this.state.childPregnancy = null;
            } else {
                this.state.childPregnancies = data.childPregnancies || [];
            }
            // v3.5.0：旧档家人自动分配默认开启
            (this.state.partners || []).forEach(pt => { if (pt.autoAssign === undefined) pt.autoAssign = true; if (!pt.lifeClass) pt.lifeClass = 'tracker'; });
            (this.state.children || []).forEach(ch => { if (ch.autoAssign === undefined) ch.autoAssign = true; if (!ch.lifeClass) ch.lifeClass = GameData.childLifeClassKeys[Math.floor(Math.random() * GameData.childLifeClassKeys.length)]; });
            // v3.4.0：世界BOSS
            this.state.worldBoss = data.worldBoss || null;
            this.initWorldBoss();
            this.state.lastSeen = data.lastSeen || Date.now();
            this.state.started = true;
            this.enterGame();
            this.showToast('游戏已加载');
        } catch (e) {
            this.showToast('存档损坏');
        }
    },

    // 渲染职业选择
    renderClassSelection: function() {
        const self = this;
        const battleGrid = document.getElementById('battle-class-grid');
        const lifeGrid = document.getElementById('life-class-grid');

        battleGrid.innerHTML = '';
        lifeGrid.innerHTML = '';

        // 战斗职业
        Object.values(GameData.battleClasses).forEach(cls => {
            const card = document.createElement('div');
            card.className = 'class-card';
            card.innerHTML = `
                <div class="class-icon">${cls.icon}</div>
                <div class="class-name">${cls.name}</div>
                <div class="class-desc">${cls.desc}</div>
            `;
            card.addEventListener('click', () => {
                self.state.selectedBattleClass = cls.id;
                self.updateClassSelectionUI();
            });
            battleGrid.appendChild(card);
        });

        // 生活职业
        Object.values(GameData.lifeClasses).forEach(cls => {
            const card = document.createElement('div');
            card.className = 'class-card';
            card.innerHTML = `
                <div class="class-icon">${cls.icon}</div>
                <div class="class-name">${cls.name}</div>
                <div class="class-desc">${cls.desc}</div>
            `;
            card.addEventListener('click', () => {
                self.state.selectedLifeClass = cls.id;
                self.updateClassSelectionUI();
            });
            lifeGrid.appendChild(card);
        });
    },

    // 更新职业选择UI
    updateClassSelectionUI: function() {
        const battleCards = document.querySelectorAll('#battle-class-grid .class-card');
        const lifeCards = document.querySelectorAll('#life-class-grid .class-card');
        const battleIds = Object.keys(GameData.battleClasses);
        const lifeIds = Object.keys(GameData.lifeClasses);

        battleCards.forEach((card, i) => {
            card.classList.toggle('selected', battleIds[i] === this.state.selectedBattleClass);
        });
        lifeCards.forEach((card, i) => {
            card.classList.toggle('selected', lifeIds[i] === this.state.selectedLifeClass);
        });

        const btn = document.getElementById('btn-confirm-class');
        btn.disabled = !(this.state.selectedBattleClass && this.state.selectedLifeClass);
    },

    // 确认职业选择
    confirmClass: function() {
        if (!this.state.selectedBattleClass || !this.state.selectedLifeClass) return;

        this.state.battleClass = this.state.selectedBattleClass;
        this.state.lifeClass = this.state.selectedLifeClass;

        const bClass = GameData.battleClasses[this.state.battleClass];

        // 初始化玩家
        this.state.player = {
            name: '冒险者',
            battleClass: this.state.battleClass,
            lifeClass: this.state.lifeClass,
            battleLevel: 1,
            battleExp: 0,
            lifeLevel: 1,
            lifeExp: 0,
            maxHp: bClass.baseStats.hp,
            hp: bClass.baseStats.hp,
            maxMp: bClass.baseStats.mp,
            mp: bClass.baseStats.mp,
            baseAtk: bClass.baseStats.atk,
            baseDef: bClass.baseStats.def,
            baseSpd: bClass.baseStats.spd,
            gold: 50,
            inventory: {},
            equipment: { weapon: null, armor: null, accessory: null },
            critRate: 0.1,
            skillPoints: 0,
            // v3.0.0 四维属性（升级获得属性点自由分配）
            attrs: { atk: 0, def: 0, agi: 0, luk: 0 },
            attrPoints: 0,
            // v3.6.0 元素属性攻击 + 金币永久强化（可叠加）
            elemPower: { fire: 0, water: 0, grass: 0, light: 0, dark: 0 },
            permaBuffs: { atk: 0, def: 0, hp: 0, gold: 0 }
        };

        // 初始物品
        this.addItem('hp_potion', 3);
        this.addItem('mp_potion', 2);

        this.state.started = true;
        this.enterGame();
    },

    // 进入游戏
    enterGame: function() {
        if (typeof Sfx !== 'undefined') Sfx.init();
        this.applyZoneBackground(this.state.zoneId || 'herb_garden');
        this.showScreen('game-screen');
        this.updatePlayerUI();
        this.renderSkillBar();
        this.renderLifeSkills();
        this.renderZoneSelect();
        this.spawnEnemy();
        this.initWorldBoss();
        this.updateLifeScene();
        this.initIdle();
        this.resolveOffline();
    },

    // 切换屏幕
    showScreen: function(id) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(id).classList.add('active');
    },

    // 切换模式
    switchMode: function(mode) {
        document.querySelectorAll('.mode-tab').forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
        document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
        document.getElementById(mode + '-panel').classList.add('active');

        if (mode === 'bag') this.renderBag();
        if (mode === 'menu') this.openMenu('stats');
        if (mode === 'guild') {
            const el = document.getElementById('guild-content');
            if (el) el.innerHTML = this.renderGuildPanelHtml();
        }
        if (mode === 'mall') {
            const el = document.getElementById('mall-content');
            if (el) el.innerHTML = this.renderMallPanelHtml();
        }
        if (mode === 'partner') {
            // v3.0.0：窗口视窗模式——伴侣面板以可关闭窗口呈现
            this.openWindow('💑 伴侶', this.renderPartnerPanelHtml());
        }
        if (mode === 'child') {
            // v3.0.0：育儿以可关闭窗口呈现
            this.openWindow('👶 育兒', this.renderChildPanelHtml());
        }
        if (mode === 'family') {
            // v3.7.1：制作人系统——家人生活职业开工生产装备与道具（独立窗口）
            this.openWindow('🔨 製作人', this.renderFamilyCraftHtml());
        }
        if (mode === 'boss') {
            // v3.4.0：世界BOSS
            this.openWindow('🌍 世界BOSS', this.renderBossPanelHtml());
        }
    },

    // ==================== 玩家属性计算 ====================
    // 公会加成（buff.type: gold/atk/exp/def，等级越高效果越强）
    getGuildBuff: function(type) {
        const g = this.state.guild;
        if (!g) return 0;
        const gd = GameData.guilds.find(x => x.id === g.id);
        if (!gd || gd.buff.type !== type) return 0;
        return gd.buff.value * g.level;
    },
    // v3.4.0：公会贡献兑换的永久加成（extraBuffs: {atk/def/gold: 小数}）
    getGuildExtraBuff: function(type) {
        const g = this.state.guild;
        if (!g || !g.extraBuffs) return 0;
        return g.extraBuffs[type] || 0;
    },
    getGoldBonus: function() {
        return 1 + this.getGuildBuff('gold') + this.getGuildExtraBuff('gold') + this.getPartnerBuff('gold') + ((this.state.player.permaBuffs && this.state.player.permaBuffs.gold) || 0);
    },

    getPlayerAtk: function() {
        let atk = this.state.player.baseAtk;
        const eq = this.state.player.equipment;
        ['weapon', 'accessory'].forEach(slot => {
            const w = eq[slot];
            if (w && GameData.items[w]?.stats?.atk) atk += GameData.items[w].stats.atk;
        });
        // v3.6.0：金币永久强化
        atk += (this.state.player.permaBuffs && this.state.player.permaBuffs.atk) || 0;
        // v3.0.0 四维：攻击属性加成
        if (this.state.player.attrs) atk += (this.state.player.attrs.atk || 0) * GameData.attrs.atk.perPoint;
        // 增益效果
        this.state.buffs.forEach(b => {
            if (b.type === 'atk') atk *= (1 + b.value);
        });
        // 公会加成
        const gb = this.getGuildBuff('atk');
        if (gb) atk *= (1 + gb);
        // v3.4.0：公会贡献兑换加成
        const geb = this.getGuildExtraBuff('atk');
        if (geb) atk *= (1 + geb);
        // 伴侣加成
        const pb = this.getPartnerBuff('atk');
        if (pb) atk *= (1 + pb);
        return Math.floor(atk);
    },

    getPlayerDef: function() {
        let def = this.state.player.baseDef;
        const eq = this.state.player.equipment;
        ['armor', 'accessory'].forEach(slot => {
            const a = eq[slot];
            if (a && GameData.items[a]?.stats?.def) def += GameData.items[a].stats.def;
        });
        // v3.6.0：金币永久强化
        def += (this.state.player.permaBuffs && this.state.player.permaBuffs.def) || 0;
        // v3.0.0 四维：防御属性加成
        if (this.state.player.attrs) def += (this.state.player.attrs.def || 0) * GameData.attrs.def.perPoint;
        // 临时增益效果
        this.state.buffs.forEach(b => {
            if (b.type === 'def') def *= (1 + b.value);
        });
        // 公会加成
        const gb = this.getGuildBuff('def');
        if (gb) def *= (1 + gb);
        // v3.4.0：公会贡献兑换加成
        const geb = this.getGuildExtraBuff('def');
        if (geb) def *= (1 + geb);
        // 伴侣加成
        const pb = this.getPartnerBuff('def');
        if (pb) def *= (1 + pb);
        return Math.floor(def);
    },

    // v3.0.0 四维：闪避率（敏捷）
    getDodgeChance: function() {
        let d = (this.state.player.attrs && this.state.player.attrs.agi || 0) * GameData.attrs.agi.perPoint;
        const db = this.state.buffs.find(b => b.type === 'dodge');
        if (db) d += db.value;
        return Math.min(GameData.agiDodgeCap, d);
    },

    // v3.0.0 四维：暴击率（幸运）
    getCritChance: function() {
        return Math.min(GameData.lukCritCap, this.state.player.critRate + (this.state.player.attrs && this.state.player.attrs.luk || 0) * GameData.attrs.luk.perPoint);
    },

    // v3.0.0 四维：掉落率加成（幸运）
    getDropRateBonus: function() {
        return (this.state.player.attrs && this.state.player.attrs.luk || 0) * GameData.attrs.luk.dropRate;
    },

    getPlayerMaxHp: function() {
        let hp = this.state.player.maxHp;
        const eq = this.state.player.equipment;
        ['armor', 'accessory'].forEach(slot => {
            const a = eq[slot];
            if (a && GameData.items[a]?.stats?.hp) hp += GameData.items[a].stats.hp;
        });
        // v3.6.0：金币永久强化
        hp += (this.state.player.permaBuffs && this.state.player.permaBuffs.hp) || 0;
        // v3.6.0：公会属性建设加成
        const ghp = this.getGuildExtraBuff('hp');
        if (ghp) hp *= (1 + ghp);
        return Math.floor(hp);
    },

    getPlayerMaxMp: function() {
        let mp = this.state.player.maxMp;
        const eq = this.state.player.equipment;
        ['weapon', 'accessory'].forEach(slot => {
            const w = eq[slot];
            if (w && GameData.items[w]?.stats?.mp) mp += GameData.items[w].stats.mp;
        });
        return Math.floor(mp);
    },

    // ==================== v3.6.0 元素属性攻击（水火草光暗） ====================
    // 主角某元素的攻击力 = 金币强化 + 装备元素词条
    getPlayerElem: function(el) {
        let v = (this.state.player.elemPower && this.state.player.elemPower[el]) || 0;
        const eq = this.state.player.equipment;
        Object.keys(eq).forEach(slot => {
            const it = eq[slot];
            if (it && GameData.items[it]?.stats?.[el]) v += GameData.items[it].stats[el];
        });
        // v3.6.0：公会属性建设元素加成（平加）
        const geb = this.getGuildExtraBuff(el);
        if (geb) v += geb;
        return Math.floor(v);
    },

    // 家人某元素攻击力（来自装备词条）
    getFamilyElem: function(t, el) {
        let v = 0;
        (t.equipment || []).forEach(eqId => {
            const it = GameData.items[eqId];
            if (it && it.stats && it.stats[el]) v += it.stats[el];
        });
        return v;
    },

    // 怪物元素弱点/抵抗（按名字推导，克制表：火克草 水克火 草克水 光暗互克）
    getMonsterElemWeak: function(m) {
        if (m.elemWeak) return m.elemWeak;
        const n = m.name;
        if (/火/.test(n)) return 'water';
        if (/冰|雪|霜|寒/.test(n)) return 'fire';
        if (/草|樹|花|植|蔓/.test(n)) return 'fire';
        if (/水|魚|海|浪/.test(n)) return 'grass';
        if (/光|聖|天使|神/.test(n)) return 'dark';
        if (/暗|黑|魔|影|鬼|死/.test(n)) return 'light';
        if (/龍/.test(n)) return 'water';
        if (/石|岩|傀儡|機械|巨人/.test(n)) return 'water';
        return null;
    },
    getMonsterElemResist: function(m) {
        if (m.elemResist) return m.elemResist;
        const n = m.name;
        if (/火/.test(n)) return 'grass';
        if (/冰|雪/.test(n)) return 'water';
        if (/光|聖/.test(n)) return 'light';
        if (/暗|黑|魔/.test(n)) return 'dark';
        return null;
    },

    // 计算一次元素攻击总伤害（遍历五种元素，克制2倍/抵抗0.5倍），返回 { total, parts }
    calcElemDamage: function(elemPowerMap) {
        const e = this.state.currentEnemy;
        if (!e) return { total: 0, parts: [] };
        const weak = this.getMonsterElemWeak(e), resist = this.getMonsterElemResist(e);
        let total = 0; const parts = [];
        GameData.elemKeys.forEach(el => {
            const pow = (elemPowerMap[el] || 0);
            if (pow <= 0) return;
            let mult = 1, tag = '';
            if (weak === el) { mult = 2; tag = '克制'; }
            else if (resist === el) { mult = 0.5; tag = '抵抗'; }
            const dmg = Math.floor(pow * mult);
            total += dmg;
            parts.push({ el, dmg, tag });
        });
        return { total, parts };
    },

    // ==================== UI更新 ====================
    updatePlayerUI: function() {
        const p = this.state.player;
        const bClass = GameData.battleClasses[p.battleClass];

        document.getElementById('player-avatar').textContent = bClass.icon;
        document.getElementById('player-name').textContent = p.name;
        document.getElementById('battle-level').textContent = p.battleLevel;
        document.getElementById('life-level').textContent = p.lifeLevel;
        document.getElementById('gold').textContent = p.gold;

        const maxHp = this.getPlayerMaxHp();
        const maxMp = this.getPlayerMaxMp();
        const expNeed = GameData.getExpForLevel(p.battleLevel);

        document.getElementById('hp-fill').style.width = (p.hp / maxHp * 100) + '%';
        document.getElementById('hp-text').textContent = `${p.hp}/${maxHp}`;
        document.getElementById('mp-fill').style.width = (p.mp / maxMp * 100) + '%';
        document.getElementById('mp-text').textContent = `${p.mp}/${maxMp}`;
        document.getElementById('exp-fill').style.width = (p.battleExp / expNeed * 100) + '%';
        document.getElementById('exp-text').textContent = `${p.battleExp}/${expNeed}`;
    },

    // 渲染技能栏
    renderSkillBar: function() {
        const bClass = GameData.battleClasses[this.state.player.battleClass];
        const skillBar = document.getElementById('skill-bar');
        skillBar.innerHTML = '';

        bClass.skills.forEach(skill => {
            const unlocked = this.state.player.battleLevel >= skill.unlockLevel;
            const btn = document.createElement('div');
            btn.className = 'skill-btn';
            btn.innerHTML = `
                <div class="skill-icon">${skill.icon}</div>
                <div class="skill-name">${skill.name}</div>
                <div class="skill-cost">${unlocked ? 'MP' + skill.mpCost : 'Lv.' + skill.unlockLevel + '解锁'}</div>
            `;
            if (unlocked) {
                btn.addEventListener('click', () => this.useSkill(skill));
            } else {
                btn.style.opacity = '0.4';
            }
            skillBar.appendChild(btn);
        });
    },

    // 渲染生活技能
    renderLifeSkills: function() {
        const lClass = GameData.lifeClasses[this.state.player.lifeClass];
        const container = document.getElementById('life-skills');
        container.innerHTML = '';

        const item = document.createElement('div');
        item.className = 'life-skill-item';
        item.innerHTML = `
            <div class="life-skill-icon">${lClass.icon}</div>
            <div class="life-skill-name">${lClass.name}</div>
            <div class="life-skill-level">Lv.${this.state.player.lifeLevel}</div>
        `;
        container.appendChild(item);
    },

    // 更新生活场景
    updateLifeScene: function() {
        const lClass = GameData.lifeClasses[this.state.player.lifeClass];
        document.getElementById('life-scene-icon').textContent = lClass.sceneIcon;
        document.getElementById('life-scene-name').textContent = lClass.scene;

        const gatherBtn = document.getElementById('btn-gather');
        if (lClass.drops.length === 0) {
            gatherBtn.style.display = 'none';
        } else {
            gatherBtn.style.display = 'block';
        }
    },

    // ==================== 区域探索系统（v3.3.0：全部区域开放，无需等级门槛） ====================
    renderZoneSelect: function() {
        const container = document.getElementById('zone-select');
        if (!container) return;
        container.innerHTML = '';
        GameData.zones.forEach(zone => {
            const current = this.state.zoneId === zone.id;
            const btn = document.createElement('div');
            btn.className = 'zone-chip' + (current ? ' current' : '');
            btn.innerHTML = `${zone.icon} ${zone.name} <span style="font-size:10px;opacity:0.7;">Lv.${zone.minLevel}+</span>`;
            btn.addEventListener('click', () => this.switchZone(zone.id));
            container.appendChild(btn);
        });
    },

    switchZone: function(zoneId) {
        const zone = GameData.zones.find(z => z.id === zoneId);
        if (!zone) return;
        if (this.state.zoneId === zoneId) return;
        this.state.zoneId = zoneId;
        this.applyZoneBackground(zoneId);
        this.renderZoneSelect();
        this.addBattleLog(`你来到了 ${zone.icon} ${zone.name}`, 'log-system');
        this.showToast(`进入 ${zone.name}`);
        if (!this.state.inBattle) this.spawnEnemy();
    },

    // v1.0.5：切换区域背景图
    applyZoneBackground: function(zoneId) {
        const panel = document.getElementById('battle-panel');
        if (!panel) return;
        panel.style.backgroundImage = `linear-gradient(rgba(8,10,18,0.45), rgba(8,10,18,0.7)), url('img/zones/${zoneId}.png')`;
        panel.style.backgroundSize = 'cover';
        panel.style.backgroundPosition = 'center';
    },

    getCurrentZoneMonsters: function() {
        const zone = GameData.zones.find(z => z.id === this.state.zoneId) || GameData.zones[0];
        const list = zone.monsters.map(id => GameData.monsters.find(m => m.id === id)).filter(Boolean);
        return list.length ? list : GameData.monsters;
    },

    // ==================== 战斗系统 ====================
    spawnEnemy: function() {
        const playerLevel = this.state.player.battleLevel;
        // 在当前区域中选择合适的怪物（类GBA区域出怪）
        const zonePool = this.getCurrentZoneMonsters();
        const available = zonePool.filter(m => m.level <= playerLevel + 3);
        const monster = (available.length ? available : zonePool)[Math.floor(Math.random() * (available.length ? available.length : zonePool.length))];

        this.state.currentEnemy = {
            ...monster,
            maxHp: monster.hp,
            hp: monster.hp,
            buffs: []
        };
        this.state.inBattle = true;
        this.state.enemyBuffs = [];

        document.getElementById('enemy-sprite').textContent = monster.icon;
        document.getElementById('enemy-name').textContent = monster.name;
        document.getElementById('enemy-level').textContent = 'Lv.' + monster.level;
        this.updateEnemyHP();

        this.addBattleLog(`遭遇了 ${monster.name}！`, 'log-system');
    },

    updateEnemyHP: function() {
        const e = this.state.currentEnemy;
        document.getElementById('enemy-hp-fill').style.width = (e.hp / e.maxHp * 100) + '%';
    },

    playerAttack: function() {
        if (!this.state.inBattle) return;
        this.doDamage(this.getPlayerAtk(), false);
        // v3.6.0：元素属性攻击（水火草光暗，克制2倍/抵抗0.5倍）
        this.applyElemDamage('player');
        // v3.6.0：全员一起战斗（删除辅助概率，家人每回合必参战）
        if (this.state.inBattle) this.familyTeamAttack();
        if (this.state.inBattle) this.enemyTurn();
    },

    useSkill: function(skill) {
        if (!this.state.inBattle) return;
        const p = this.state.player;

        if (p.mp < skill.mpCost) {
            this.showToast('法力不足');
            return;
        }

        p.mp -= skill.mpCost;

        if (skill.heal) {
            // 治疗技能
            const healAmount = Math.floor(this.getPlayerMaxHp() * skill.heal);
            p.hp = Math.min(p.hp + healAmount, this.getPlayerMaxHp());
            this.addBattleLog(`使用 ${skill.name}，恢复 ${healAmount} 点生命！`, 'log-heal');
        } else if (skill.effect === 'buff_atk') {
            this.state.buffs.push({ type: 'atk', value: 0.5, duration: skill.duration });
            this.addBattleLog(`使用 ${skill.name}，攻击力大幅提升！`, 'log-info');
        } else if (skill.effect === 'dodge') {
            this.state.buffs.push({ type: 'dodge', value: 0.6, duration: skill.duration });
            this.addBattleLog(`使用 ${skill.name}，进入影步状态！`, 'log-info');
        } else {
            // 伤害技能
            let damage = Math.floor(this.getPlayerAtk() * skill.damage);
            const hits = skill.hits || 1;
            let totalDamage = 0;

            for (let i = 0; i < hits; i++) {
                let dmg = damage;
                // 暴击（v3.0.0：幸运属性加成）
                let critChance = Math.min(GameData.lukCritCap, this.getCritChance() + (skill.critBonus || 0));
                if (Math.random() < critChance) {
                    dmg = Math.floor(dmg * 1.5);
                    this.addBattleLog(`暴击！`, 'log-damage');
                }
                totalDamage += dmg;
            }

            this.doDamage(totalDamage, true, skill.name);
            // v3.6.0：技能同样附带元素伤害
            if (this.state.inBattle) this.applyElemDamage('player', skill.damage);
            // v3.6.0：全员一起战斗
            if (this.state.inBattle) this.familyTeamAttack();

            // 附加效果
            if (skill.effect === 'stun' && Math.random() < 0.4) {
                this.state.enemyBuffs.push({ type: 'stun', duration: 1 });
                this.addBattleLog(`${this.state.currentEnemy.name} 被眩晕了！`, 'log-info');
            }
            if (skill.effect === 'poison') {
                this.state.enemyBuffs.push({ type: 'poison', damage: Math.floor(this.getPlayerAtk() * 0.3), duration: skill.duration });
                this.addBattleLog(`${this.state.currentEnemy.name} 中毒了！`, 'log-info');
            }
            if (skill.effect === 'slow') {
                this.state.enemyBuffs.push({ type: 'slow', duration: 2 });
                this.addBattleLog(`${this.state.currentEnemy.name} 被减速了！`, 'log-info');
            }
        }

        this.updatePlayerUI();

        if (this.state.currentEnemy.hp > 0) {
            setTimeout(() => this.enemyTurn(), 500);
        }
    },

    doDamage: function(baseDamage, isSkill, skillName) {
        if (typeof Sfx !== 'undefined') Sfx.attack();
        const e = this.state.currentEnemy;
        let damage = Math.max(1, baseDamage - Math.floor(e.def * 0.5));
        // v3.0.0 四维：幸运暴击（1.5倍伤害）
        const crit = Math.random() < this.getCritChance();
        if (crit) damage = Math.floor(damage * 1.5);
        e.hp = Math.max(0, e.hp - damage);

        const name = isSkill ? skillName : '普通攻击';
        this.addBattleLog(`你使用 ${name}，对 ${e.name} 造成 ${damage} 点伤害！${crit ? '（暴擊！）' : ''}`, 'log-damage');
        this.updateEnemyHP();

        if (e.hp <= 0) {
            this.enemyDefeated();
        }
    },

    // v3.6.0：元素属性攻击——对当前敌人造成元素伤害（克制2倍/抵抗0.5倍）
    applyElemDamage: function(who, skillMult) {
        const e = this.state.currentEnemy;
        if (!e || e.hp <= 0) return;
        const map = who === 'player' ? this.playerElemMap() : this.familyElemMap(who);
        const r = this.calcElemDamage(map);
        if (r.total <= 0) return;
        const mult = skillMult || 1;
        let total = Math.floor(r.total * mult);
        e.hp = Math.max(0, e.hp - total);
        this.updateEnemyHP();
        const tag = r.parts.filter(p => p.dmg > 0).map(p => `${GameData.elems[p.el].icon}${GameData.elems[p.el].name}${p.tag ? '(' + p.tag + ')' : ''}${p.dmg}`).join(' ');
        const name = who === 'player' ? '你' : (who.name || '家人');
        this.addBattleLog(`✨ ${name} 的元素攻擊：${tag}，共造成 ${total} 點傷害！`, 'log-info');
        if (e.hp <= 0) {
            this.enemyDefeated();
        }
    },
    // 主角元素攻击力映射（金币强化+装备）
    playerElemMap: function() {
        const map = {};
        GameData.elemKeys.forEach(el => { map[el] = this.getPlayerElem(el); });
        return map;
    },
    // 家人元素攻击力映射（装备词条）
    familyElemMap: function(t) {
        const map = {};
        GameData.elemKeys.forEach(el => { map[el] = this.getFamilyElem(t, el); });
        return map;
    },

    // ==================== v3.6.0 全家一起战斗（删除辅助概率，成员独立作战） ====================
    familyTeamAttack: function() {
        if (!this.state.inBattle || !this.state.currentEnemy) return;
        const e = this.state.currentEnemy;
        // 每位参战妻子各自独立攻击（100% 参战）
        (this.state.partners || []).forEach((pt, i) => {
            if (e.hp <= 0) return;
            if (!pt.married || pt.hp <= 0) return;
            if (this.familyEnabled('partner', i) === false) return;
            const pd = GameData.partners.find(x => x.id === pt.id);
            const atkBonus = (pt.attrs && pt.attrs.atk || 0) * GameData.attrs.atk.perPoint;
            const eqAtk = this.familyEquipStats(pt).atk;
            const power = GameData.partnerSkillPower(pt.level);
            const dmg = Math.max(1, Math.floor((this.getPlayerAtk() + atkBonus + eqAtk) * pd.atkRate * power));
            e.hp = Math.max(0, e.hp - dmg);
            this.updateEnemyHP();
            this.addBattleLog(`💕 ${pd.name} 使用「${pd.skillName}」×${power.toFixed(1)}，對 ${e.name} 造成 ${dmg} 點傷害！`, 'log-heal');
            this.applyElemDamage(pt);
            if (e.hp <= 0) this.enemyDefeated();
        });
        // 每位参战儿童各自独立攻击
        (this.state.children || []).forEach((ch, i) => {
            if (e.hp <= 0) return;
            if (ch.stage !== 'child' || ch.hp <= 0) return;
            if (this.familyEnabled('child', i) === false) return;
            let rate = GameData.childAtkRate(ch.level);
            let skillIcon = '';
            if (ch.level >= 10 && Math.random() < 0.4) { rate = GameData.childAtkRate(ch.level) * 2.5; skillIcon = '【星光術】'; }
            else if (ch.level >= 1 && Math.random() < 0.3) { rate = GameData.childAtkRate(ch.level) * 2; skillIcon = '【小小劍氣】'; }
            const atkBonus = (ch.attrs && ch.attrs.atk || 0) * GameData.attrs.atk.perPoint;
            const eqAtk = this.familyEquipStats(ch).atk;
            const dmg = Math.max(1, Math.floor((this.getPlayerAtk() + atkBonus + eqAtk) * rate));
            e.hp = Math.max(0, e.hp - dmg);
            this.updateEnemyHP();
            this.addBattleLog(`👧 ${ch.name} ${skillIcon} 對 ${e.name} 造成 ${dmg} 點傷害！`, 'log-info');
            this.applyElemDamage(ch);
            if (e.hp <= 0) this.enemyDefeated();
        });
    },

    enemyTurn: function() {
        if (!this.state.inBattle || this.state.currentEnemy.hp <= 0) return;

        const e = this.state.currentEnemy;

        // 检查敌人状态
        const stunned = this.state.enemyBuffs.find(b => b.type === 'stun');
        if (stunned) {
            this.addBattleLog(`${e.name} 被眩晕，无法行动！`, 'log-info');
            this.tickEnemyBuffs();
            this.tickPlayerBuffs();
            return;
        }

        // 毒伤害
        const poison = this.state.enemyBuffs.find(b => b.type === 'poison');
        if (poison) {
            e.hp = Math.max(0, e.hp - poison.damage);
            this.addBattleLog(`${e.name} 受到 ${poison.damage} 点毒伤害！`, 'log-damage');
            this.updateEnemyHP();
            if (e.hp <= 0) {
                this.enemyDefeated();
                return;
            }
        }

        // 敌人攻击
        // v3.0.0 四维：敏捷闪避（先判定玩家闪避）
        let dodge = this.state.buffs.find(b => b.type === 'dodge');
        const dodgeChance = Math.min(0.6, this.getDodgeChance() + (dodge ? dodge.value : 0));
        if (Math.random() < dodgeChance) {
            this.addBattleLog(`你闪避了 ${e.name} 的攻击！`, 'log-info');
        } else {
            let damage = Math.max(1, e.atk - Math.floor(this.getPlayerDef() * 0.5));
            // v3.0.0：怪物攻击有30%概率打中家人（妻子/儿女），家人受伤
            const famHit = Math.random() < 0.3 && this.familyTakeHit(damage);
            if (!famHit) {
                this.state.player.hp = Math.max(0, this.state.player.hp - damage);
                this.addBattleLog(`${e.name} 攻击你，造成 ${damage} 点伤害！`, 'log-damage');
            }
        }

        this.updatePlayerUI();
        this.tickEnemyBuffs();
        this.tickPlayerBuffs();

        if (this.state.player.hp <= 0) {
            this.playerDefeated();
        }
    },

    // v3.0.0 家族：怪物攻击打中家人（妻子/儿女有HP，受伤后暂停战斗休息）
    familyTakeHit: function(damage) {
        const members = [];
        (this.state.partners || []).forEach((pt, i) => {
            if (pt.married && pt.hp > 0) members.push({ type: 'partner', idx: i, name: GameData.partners.find(x => x.id === pt.id).name, icon: GameData.partners.find(x => x.id === pt.id).icon });
        });
        (this.state.children || []).forEach((ch, i) => {
            if (ch.stage === 'child' && ch.hp > 0) members.push({ type: 'child', idx: i, name: ch.name, icon: '👧' });
        });
        if (members.length === 0) return false;
        const m = members[Math.floor(Math.random() * members.length)];
        // v3.4.0：家人装备防御减伤
        const target = m.type === 'partner' ? this.state.partners[m.idx] : this.state.children[m.idx];
        const eqDef = this.familyEquipStats(target).def;
        const finalDmg = Math.max(1, damage - Math.floor(eqDef * 0.3));
        if (m.type === 'partner') {
            const pt = this.state.partners[m.idx];
            pt.hp = Math.max(0, pt.hp - finalDmg);
            this.addBattleLog(`${m.icon} ${m.name} 為你擋下攻擊，受傷 ${finalDmg} 點（HP ${pt.hp}/${pt.maxHp}）！`, 'log-info');
            if (pt.hp <= 0) this.addBattleLog(`😵 ${m.name} 昏倒了，需要休息才能繼續作戰`, 'log-system');
        } else {
            const ch = this.state.children[m.idx];
            ch.hp = Math.max(0, ch.hp - finalDmg);
            this.addBattleLog(`${m.icon} ${m.name} 被擊中，受傷 ${finalDmg} 點（HP ${ch.hp}/${ch.maxHp}）！`, 'log-info');
            if (ch.hp <= 0) this.addBattleLog(`😵 ${m.name} 受傷退場，需要休息恢復`, 'log-system');
        }
        return true;
    },

    tickEnemyBuffs: function() {
        this.state.enemyBuffs = this.state.enemyBuffs.filter(b => {
            b.duration--;
            return b.duration > 0;
        });
    },

    tickPlayerBuffs: function() {
        this.state.buffs = this.state.buffs.filter(b => {
            b.duration--;
            return b.duration > 0;
        });
    },

    enemyDefeated: function() {
        const e = this.state.currentEnemy;
        this.state.inBattle = false;
        if (typeof Sfx !== 'undefined') { Sfx.enemyDie(); Sfx.gold(); }

        this.addBattleLog(`${e.name} 被击败了！`, 'log-system');
        this.addBattleLog(`获得 ${e.exp} 点经验，${e.gold} 金币！`, 'log-gold');

        this.state.player.gold += Math.floor(e.gold * this.getGoldBonus());
        this.gainBattleExp(e.exp);
        // v3.0.0：妻子与儿女一同成长（战斗等级提升）
        const wifeNames = (this.state.partners || []).filter(x => x.married).map(x => GameData.partners.find(p => p.id === x.id).name);
        if (wifeNames.length > 0) {
            this.gainPartnerExp(Math.max(5, Math.floor(e.exp * 0.4)));
        }
        // 女儿们与父母一同成长（儿童期获得经验）
        const childNames = (this.state.children || []).filter(c => c.stage === 'child').map(c => c.name);
        if (childNames.length > 0) {
            this.gainChildExp(Math.max(5, Math.floor(e.exp * 0.5)));
            this.addBattleLog(`👧 ${childNames.join('、')} 與你一同擊敗敵人，獲得了冒險經驗！`, 'log-info');
        }
        // v3.0.0：战斗胜利后家人恢复10%HP（治癒之光效果）
        this.recoverFamily(0.1);

        // 掉落（v3.0.0：幸运提高掉落率）
        e.drops.forEach(drop => {
            if (Math.random() < drop.chance + this.getDropRateBonus()) {
                const item = GameData.items[drop.itemId];
                this.addItem(drop.itemId, 1);
                this.addBattleLog(`获得了 ${item.icon} ${item.name}！`, 'log-info');
            }
        });

        this.updatePlayerUI();

        setTimeout(() => {
            if (this.state.player.hp > 0) {
                this.spawnEnemy();
            }
        }, 1500);
    },

    playerDefeated: function() {
        this.state.inBattle = false;
        this.addBattleLog('你被击败了...', 'log-system');

        // 恢复一半生命
        this.state.player.hp = Math.floor(this.getPlayerMaxHp() * 0.5);
        this.state.player.mp = Math.floor(this.getPlayerMaxMp() * 0.5);
        this.state.player.gold = Math.floor(this.state.player.gold * 0.9);

        this.showModal('战败', '<p>你被击败了，失去了10%的金币。</p><p>已自动恢复一半生命和法力。</p>', [
            { text: '继续', class: 'btn-primary', action: () => { this.closeModal(); this.spawnEnemy(); this.updatePlayerUI(); } }
        ]);
    },

    flee: function() {
        if (!this.state.inBattle) return;
        if (Math.random() < 0.6) {
            this.addBattleLog('逃跑成功！', 'log-system');
            this.state.inBattle = false;
            setTimeout(() => this.spawnEnemy(), 800);
        } else {
            this.addBattleLog('逃跑失败！', 'log-system');
            this.enemyTurn();
        }
    },

    gainBattleExp: function(exp) {
        const p = this.state.player;
        // v3.1.0：等级上限 80
        const LEVEL_CAP = 150;
        if (p.battleLevel >= LEVEL_CAP) { p.battleExp = 0; return; }
        // 公会经验加成
        const gb = this.getGuildBuff('exp');
        if (gb) exp = Math.floor(exp * (1 + gb));
        // 伴侣经验加成
        const pb = this.getPartnerBuff('exp');
        if (pb) exp = Math.floor(exp * (1 + pb));
        p.battleExp += exp;

        while (p.battleExp >= GameData.getExpForLevel(p.battleLevel) && p.battleLevel < LEVEL_CAP) {
            p.battleExp -= GameData.getExpForLevel(p.battleLevel);
            p.battleLevel++;
            const bClass = GameData.battleClasses[p.battleClass];
            p.maxHp += bClass.growthStats.hp;
            p.maxMp += bClass.growthStats.mp;
            p.baseAtk += bClass.growthStats.atk;
            p.baseDef += bClass.growthStats.def;
            p.baseSpd += bClass.growthStats.spd;
            p.hp = this.getPlayerMaxHp();
            p.mp = this.getPlayerMaxMp();
            if (typeof Sfx !== 'undefined') Sfx.levelup();

            this.addBattleLog(`🎉 升级了！当前等级 Lv.${p.battleLevel}`, 'log-gold');
            this.showToast(`升级！Lv.${p.battleLevel}`);
            // v3.0.0：每升1级获得属性点（自由分配）
            p.attrPoints = (p.attrPoints || 0) + GameData.attrPointsPerLevel;
            this.addBattleLog(`📊 獲得 ${GameData.attrPointsPerLevel} 點屬性點，可在「家族→我的角色」自由分配`, 'log-info');
            this.renderSkillBar();
        }
        // v3.3.0：玩家自动分配
        if (p.autoAssign && p.attrPoints > 0) this.autoAllocFamily('player', 0);
        if (p.battleLevel >= LEVEL_CAP) p.battleExp = 0;
    },

    addBattleLog: function(text, cls) {
        const log = document.getElementById('battle-log');
        const div = document.createElement('div');
        div.className = cls || '';
        div.textContent = text;
        log.appendChild(div);
        log.scrollTop = log.scrollHeight;

        // 限制日志数量
        while (log.children.length > 50) {
            log.removeChild(log.firstChild);
        }
    },

    // ==================== 生活技能系统 ====================
    startGathering: function() {
        if (this.state.gathering) return;

        const lClass = GameData.lifeClasses[this.state.player.lifeClass];
        if (lClass.drops.length === 0) {
            this.showToast('该职业无法采集');
            return;
        }

        this.state.gathering = true;
        const btn = document.getElementById('btn-gather');
        btn.disabled = true;
        btn.textContent = '采集中...';

        document.getElementById('life-status').textContent = '正在采集...';

        const progressFill = document.getElementById('life-progress-fill');
        let progress = 0;
        const interval = setInterval(() => {
            progress += 5;
            progressFill.style.width = progress + '%';
            if (progress >= 100) {
                clearInterval(interval);
                this.finishGathering();
            }
        }, lClass.gatherTime / 20);
    },

    finishGathering: function() {
        const lClass = GameData.lifeClasses[this.state.player.lifeClass];
        const p = this.state.player;

        // 随机掉落
        const roll = Math.random();
        let cumulative = 0;
        let dropped = null;

        for (const drop of lClass.drops) {
            cumulative += drop.chance;
            if (roll < cumulative) {
                dropped = drop;
                break;
            }
        }

        if (!dropped) {
            dropped = lClass.drops[0];
        }

        // 生活等级加成（更高等级有几率获得更好物品）
        if (p.lifeLevel >= 5 && Math.random() < 0.2) {
            const betterDrops = lClass.drops.filter(d => d.exp > dropped.exp);
            if (betterDrops.length > 0) {
                dropped = betterDrops[Math.floor(Math.random() * betterDrops.length)];
            }
        }

        this.addItem(dropped.itemId, 1);
        const item = GameData.items[dropped.itemId];
        this.addLifeLog(`采集到 ${item.icon} ${item.name}！`, 'log-gather');
        if (typeof Sfx !== 'undefined') Sfx.gather();

        // 获得生活经验
        this.gainLifeExp(dropped.exp);

        // 重置
        this.state.gathering = false;
        const btn = document.getElementById('btn-gather');
        btn.disabled = false;
        btn.textContent = '开始采集';
        document.getElementById('life-status').textContent = '准备就绪';
        document.getElementById('life-progress-fill').style.width = '0%';
    },

    gainLifeExp: function(exp) {
        const p = this.state.player;
        p.lifeExp += exp;
        this.addLifeLog(`获得 ${exp} 点生活经验`, 'log-exp');

        while (p.lifeExp >= GameData.getLifeExpForLevel(p.lifeLevel)) {
            p.lifeExp -= GameData.getLifeExpForLevel(p.lifeLevel);
            p.lifeLevel++;
            if (typeof Sfx !== 'undefined') Sfx.levelup();
            this.addLifeLog(`🌟 生活等级提升！Lv.${p.lifeLevel}`, 'log-exp');
            this.showToast(`生活等级提升！Lv.${p.lifeLevel}`);
            this.renderLifeSkills();
        }

        this.updatePlayerUI();
    },

    addLifeLog: function(text, cls) {
        const log = document.getElementById('life-log');
        const div = document.createElement('div');
        div.className = cls || '';
        div.textContent = text;
        log.appendChild(div);
        log.scrollTop = log.scrollHeight;

        while (log.children.length > 50) {
            log.removeChild(log.firstChild);
        }
    },

    // ==================== 制造系统 ====================
    openCraftMenu: function() {
        const lClass = GameData.lifeClasses[this.state.player.lifeClass];
        const recipes = lClass.recipes;

        let html = '<div style="margin-bottom:15px;">当前职业：' + lClass.icon + ' ' + lClass.name + '</div>';

        recipes.forEach(recipe => {
            const canCraft = this.checkRecipeMaterials(recipe) && (!recipe.requireLevel || this.state.player.lifeLevel >= recipe.requireLevel);
            const locked = recipe.requireLevel && this.state.player.lifeLevel < recipe.requireLevel;

            html += `
                <div class="skill-list-item" style="opacity:${canCraft ? 1 : 0.5};">
                    <div class="skill-list-name">${recipe.icon} ${recipe.name} ${locked ? '(需要生活Lv.' + recipe.requireLevel + ')' : ''}</div>
                    <div class="skill-list-desc">
                        需要：${recipe.materials.map(m => {
                            const item = GameData.items[m.itemId];
                            const have = this.state.player.inventory[m.itemId] || 0;
                            return `${item.icon}${item.name} x${m.count} (有${have})`;
                        }).join('，')}
                    </div>
                    <button class="btn btn-action" style="margin-top:8px;width:100%;" ${canCraft ? '' : 'disabled'} onclick="Game.craftItem('${recipe.id}')">
                        ${canCraft ? '制造' : (locked ? '等级不足' : '材料不足')}
                    </button>
                </div>
            `;
        });

        this.showModal('制造工坊', html, [{ text: '关闭', class: 'btn-secondary', action: () => this.closeModal() }]);
    },

    checkRecipeMaterials: function(recipe) {
        return recipe.materials.every(m => (this.state.player.inventory[m.itemId] || 0) >= m.count);
    },

    craftItem: function(recipeId) {
        const lClass = GameData.lifeClasses[this.state.player.lifeClass];
        const recipe = lClass.recipes.find(r => r.id === recipeId);
        if (!recipe || !this.checkRecipeMaterials(recipe)) return;

        // 扣除材料
        recipe.materials.forEach(m => {
            this.removeItem(m.itemId, m.count);
        });

        // 添加产物
        this.addItem(recipe.result.itemId, recipe.result.count);
        const item = GameData.items[recipe.result.itemId];
        this.addLifeLog(`制造了 ${item.icon} ${item.name}！`, 'log-craft');

        // 获得经验
        this.gainLifeExp(recipe.exp);

        // 刷新制造界面
        this.closeModal();
        setTimeout(() => this.openCraftMenu(), 300);
    },

    // ==================== 背包系统 ====================
    addItem: function(itemId, count) {
        if (!this.state.player.inventory[itemId]) {
            this.state.player.inventory[itemId] = 0;
        }
        this.state.player.inventory[itemId] += count;
    },

    removeItem: function(itemId, count) {
        if (this.state.player.inventory[itemId]) {
            this.state.player.inventory[itemId] -= count;
            if (this.state.player.inventory[itemId] <= 0) {
                delete this.state.player.inventory[itemId];
            }
        }
    },

    switchBagFilter: function(filter) {
        this.state.currentBagFilter = filter;
        document.querySelectorAll('.bag-tab').forEach(t => t.classList.toggle('active', t.dataset.bag === filter));
        this.renderBag();
    },

    renderBag: function() {
        const grid = document.getElementById('bag-grid');
        grid.innerHTML = '';

        const items = Object.entries(this.state.player.inventory);
        const filtered = items.filter(([id]) => {
            if (this.state.currentBagFilter === 'all') return true;
            return GameData.items[id]?.type === this.state.currentBagFilter;
        });

        // 显示24个格子
        const totalSlots = 24;
        for (let i = 0; i < totalSlots; i++) {
            const slot = document.createElement('div');
            slot.className = 'bag-slot';

            if (i < filtered.length) {
                const [itemId, count] = filtered[i];
                const item = GameData.items[itemId];
                slot.innerHTML = `
                    <div class="bag-item-icon">${item.icon}</div>
                    <div class="bag-item-count">${count}</div>
                `;
                slot.addEventListener('click', () => this.showItemDetail(itemId));
            } else {
                slot.classList.add('empty');
            }

            grid.appendChild(slot);
        }
    },

    showItemDetail: function(itemId) {
        this.state.selectedItem = itemId;
        const item = GameData.items[itemId];
        const count = this.state.player.inventory[itemId];
        const detail = document.getElementById('bag-detail');

        let actionsHtml = '';
        if (item.type === 'consumable') {
            actionsHtml = `<button class="btn btn-success" onclick="Game.useItem('${itemId}')">使用</button>`;
        } else if (item.type === 'equipment') {
            const equipped = this.state.player.equipment[item.slot] === itemId;
            actionsHtml = `<button class="btn ${equipped ? 'btn-danger' : 'btn-primary'}" onclick="Game.equipItem('${itemId}')">${equipped ? '卸下' : '装备'}</button>`;
        }
        actionsHtml += `<button class="btn btn-secondary" onclick="Game.sellItem('${itemId}')">出售(${item.value}金)</button>`;

        detail.innerHTML = `
            <div class="item-detail-name">${item.icon} ${item.name} x${count}</div>
            <div class="item-detail-type">${this.getItemTypeName(item.type)} ${item.slot ? '· ' + item.slot : ''}</div>
            <div class="item-detail-desc">${item.desc}</div>
            <div class="item-detail-actions">${actionsHtml}</div>
        `;
    },

    getItemTypeName: function(type) {
        const names = { material: '材料', consumable: '消耗品', equipment: '装备' };
        return names[type] || type;
    },

    useItem: function(itemId) {
        const item = GameData.items[itemId];
        const effect = item.effect;
        const p = this.state.player;

        if (effect.type === 'heal_hp') {
            p.hp = Math.min(p.hp + effect.value, this.getPlayerMaxHp());
            this.showToast(`恢复 ${effect.value} 点生命`);
        } else if (effect.type === 'heal_mp') {
            p.mp = Math.min(p.mp + effect.value, this.getPlayerMaxMp());
            this.showToast(`恢复 ${effect.value} 点法力`);
        } else if (effect.type === 'heal_both') {
            p.hp = Math.min(p.hp + effect.hp, this.getPlayerMaxHp());
            p.mp = Math.min(p.mp + effect.mp, this.getPlayerMaxMp());
            this.showToast(`恢复 ${effect.hp} 生命，${effect.mp} 法力`);
        } else if (effect.type === 'full_restore') {
            p.hp = this.getPlayerMaxHp();
            p.mp = this.getPlayerMaxMp();
            this.showToast('完全恢复！');
        } else if (effect.type === 'buff_atk') {
            this.state.buffs.push({ type: 'atk', value: effect.value, duration: effect.duration });
            this.showToast(`攻击力+${effect.value * 100}%，持续${effect.duration}回合`);
        } else if (effect.type === 'heal_buff') {
            p.hp = Math.min(p.hp + effect.hp, this.getPlayerMaxHp());
            this.state.buffs.push({ type: 'atk', value: effect.atkBuff, duration: effect.duration });
            this.showToast(`恢复${effect.hp}生命，攻击+${effect.atkBuff * 100}%`);
        } else if (effect.type === 'mp_buff') {
            p.mp = Math.min(p.mp + effect.mp, this.getPlayerMaxMp());
            this.showToast(`恢复${effect.mp}法力`);
        } else if (effect.type === 'hero_buff') {
            p.hp = this.getPlayerMaxHp();
            p.mp = this.getPlayerMaxMp();
            this.state.buffs.push({ type: 'atk', value: 0.15, duration: effect.duration });
            this.showToast('全属性提升！');
        } else if (effect.type === 'heal_hp_crit') {
            p.hp = Math.min(p.hp + effect.hp, this.getPlayerMaxHp());
            this.showToast(`恢复${effect.hp}生命`);
        }

        this.removeItem(itemId, 1);
        this.updatePlayerUI();
        this.renderBag();

        if (this.state.player.inventory[itemId]) {
            this.showItemDetail(itemId);
        } else {
            document.getElementById('bag-detail').innerHTML = '<p class="empty-hint">点击物品查看详情</p>';
        }
    },

    equipItem: function(itemId) {
        const item = GameData.items[itemId];
        const slot = item.slot;
        const current = this.state.player.equipment[slot];

        if (current === itemId) {
            this.state.player.equipment[slot] = null;
            this.showToast('已卸下');
        } else {
            this.state.player.equipment[slot] = itemId;
            this.showToast(`已装备 ${item.name}`);
        }

        this.updatePlayerUI();
        this.renderBag();
        this.showItemDetail(itemId);
    },

    sellItem: function(itemId) {
        const item = GameData.items[itemId];
        const count = this.state.player.inventory[itemId];

        this.showModal('出售确认', `<p>确定出售 ${item.icon} ${item.name} x${count}？</p><p>可获得 ${item.value * count} 金币</p>`, [
            { text: '取消', class: 'btn-secondary', action: () => this.closeModal() },
            { text: '确定出售', class: 'btn-danger', action: () => {
                this.state.player.gold += item.value * count;
                delete this.state.player.inventory[itemId];
                this.updatePlayerUI();
                this.renderBag();
                document.getElementById('bag-detail').innerHTML = '<p class="empty-hint">点击物品查看详情</p>';
                this.closeModal();
                this.showToast(`获得 ${item.value * count} 金币`);
            }}
        ]);
    },

    // ==================== 菜单系统 ====================
    openMenu: function(type) {
        const p = this.state.player;
        const bClass = GameData.battleClasses[p.battleClass];
        const lClass = GameData.lifeClasses[p.lifeClass];
        // v3.2.0：菜单内容全部以可关闭浮动窗口呈现
        const showWin = (title, html) => {
            this.switchMode('battle');
            this.openWindow(title, html);
        };

        // v3.0.0：家族系统独立视窗（可开可关）
        if (type === 'family') {
            this.closeWindow();
            this.showScreen('game-screen');
            this.switchMode('battle');
            this.openFamilyWindow();
            return;
        }

        if (type === 'stats') {
            // v3.4.1：旧存档四维防御
            p.attrs = p.attrs || { atk: 0, def: 0, agi: 0, luk: 0 };
            p.attrPoints = p.attrPoints || 0;
            showWin('⚔️ 角色屬性', `
                <div class="stats-row"><span class="stats-label">战斗职业</span><span class="stats-value">${bClass.icon} ${bClass.name}</span></div>
                <div class="stats-row"><span class="stats-label">生活职业</span><span class="stats-value">${lClass.icon} ${lClass.name}</span></div>
                <div class="stats-row"><span class="stats-label">战斗等级</span><span class="stats-value">Lv.${p.battleLevel}</span></div>
                <div class="stats-row"><span class="stats-label">生活等级</span><span class="stats-value">Lv.${p.lifeLevel}</span></div>
                <div class="stats-row"><span class="stats-label">生命值</span><span class="stats-value">${p.hp}/${this.getPlayerMaxHp()}</span></div>
                <div class="stats-row"><span class="stats-label">法力值</span><span class="stats-value">${p.mp}/${this.getPlayerMaxMp()}</span></div>
                <div class="stats-row"><span class="stats-label">攻击力</span><span class="stats-value">${this.getPlayerAtk()}</span></div>
                <div class="stats-row"><span class="stats-label">防御力</span><span class="stats-value">${this.getPlayerDef()}</span></div>
                <div class="stats-row"><span class="stats-label">速度</span><span class="stats-value">${p.baseSpd}</span></div>
                <div class="stats-row"><span class="stats-label">暴击率</span><span class="stats-value">${Math.floor(this.getCritChance() * 100)}%</span></div>
                <div class="stats-row"><span class="stats-label">闪避率</span><span class="stats-value">${Math.floor(this.getDodgeChance() * 100)}%</span></div>
                <div class="stats-row"><span class="stats-label">四维属性</span><span class="stats-value">⚔️${p.attrs.atk} 🛡️${p.attrs.def} 💨${p.attrs.agi} 🍀${p.attrs.luk}${p.attrPoints > 0 ? `<span style="color:var(--warning);">（${p.attrPoints}點可分配）</span>` : ''}</span></div>
                <div class="stats-row"><span class="stats-label">元素攻擊</span><span class="stats-value">${GameData.elemKeys.map(el => `${GameData.elems[el].icon}${GameData.elems[el].name}${this.getPlayerElem(el)}`).join(' ')}</span></div>
                <div class="stats-row"><span class="stats-label">当前装备</span><span class="stats-value">${this.renderEquipShort()}</span></div>
                <div class="stats-row"><span class="stats-label">金币</span><span class="stats-value">💰 ${p.gold}</span></div>
                ${this.renderAttrAllocHtml('player', 0)}
                <button class="btn btn-action" style="width:100%;margin-top:10px;" onclick="Game.openMenu('equip')">🛡️ 装备管理（武器/防具/饰品）</button>
                <button class="btn btn-action" style="width:100%;margin-top:8px;" onclick="Game.openMenu('goldUpgrade')">💪 属性强化（金币购买永久加成）</button>
            `);
        } else if (type === 'skills') {
            let html = '<h4 style="margin-bottom:10px;color:var(--warning);">战斗技能</h4>';
            bClass.skills.forEach(skill => {
                const unlocked = p.battleLevel >= skill.unlockLevel;
                html += `
                    <div class="skill-list-item" style="opacity:${unlocked ? 1 : 0.4};">
                        <div class="skill-list-name">${skill.icon} ${skill.name} ${unlocked ? '' : '(Lv.' + skill.unlockLevel + '解锁)'}</div>
                        <div class="skill-list-desc">${skill.desc} | 消耗MP: ${skill.mpCost}</div>
                    </div>
                `;
            });
            html += '<h4 style="margin:15px 0 10px;color:var(--life);">生活配方</h4>';
            lClass.recipes.forEach(recipe => {
                const unlocked = !recipe.requireLevel || p.lifeLevel >= recipe.requireLevel;
                html += `
                    <div class="skill-list-item" style="opacity:${unlocked ? 1 : 0.4};border-left-color:var(--life);">
                        <div class="skill-list-name">${recipe.icon} ${recipe.name} ${unlocked ? '' : '(生活Lv.' + recipe.requireLevel + '解锁)'}</div>
                        <div class="skill-list-desc">${recipe.materials.map(m => GameData.items[m.itemId].name + 'x' + m.count).join(' + ')}</div>
                    </div>
                `;
            });
            showWin('📚 技能與配方', html);
        } else if (type === 'class') {
            showWin('🎓 職業詳情', `
                <div class="skill-list-item">
                    <div class="skill-list-name">${bClass.icon} ${bClass.name}</div>
                    <div class="skill-list-desc">${bClass.desc}</div>
                    <div class="skill-list-desc" style="margin-top:8px;">
                        基础属性: HP${bClass.baseStats.hp} MP${bClass.baseStats.mp} 攻${bClass.baseStats.atk} 防${bClass.baseStats.def}
                    </div>
                </div>
                <div class="skill-list-item" style="border-left-color:var(--life);margin-top:10px;">
                    <div class="skill-list-name">${lClass.icon} ${lClass.name}</div>
                    <div class="skill-list-desc">${lClass.desc}</div>
                    <div class="skill-list-desc" style="margin-top:8px;">
                        采集场景: ${lClass.scene} | 配方数量: ${lClass.recipes.length}
                    </div>
                </div>
                <p style="margin-top:15px;font-size:12px;color:var(--text-dim);">提示：职业一经选择不可更改，请谨慎选择！</p>
            `);
        } else if (type === 'save') {
            this.saveGame();
            showWin('💾 保存遊戲', `
                <div style="text-align:center;padding:30px;">
                    <div style="font-size:48px;margin-bottom:15px;">💾</div>
                    <p style="font-size:16px;margin-bottom:10px;">游戏已保存！</p>
                    <p style="font-size:12px;color:var(--text-dim);">保存时间: ${new Date().toLocaleString()}</p>
                </div>
            `);
        } else if (type === 'about') {
            showWin('📖 關於', `
                <div style="text-align:center;padding:20px;">
                    <h3 style="margin-bottom:15px;color:var(--warning);">星之地平线</h3>
                    <p style="font-size:13px;line-height:1.8;margin-bottom:15px;">
                        大灾难降临，你被困在《幻境神话》的世界里。<br>
                        作为冒险者，在秋叶原集结，探索幻境神话大陆。<br>
                        战斗职业 + 生活职业，挂机也能持续冒险！
                    </p>
                    <p style="font-size:12px;color:var(--text-dim);">版本 3.7.1</p>
                    <p style="font-size:12px;color:var(--text-dim);">战斗职业: 4种 | 生活职业: 4种 | 探索区域: 20个 | 公会·商店·商城·拍卖行·家族·世界BOSS·制作人工坊</p>
                    <p style="font-size:12px;color:var(--text-dim);">v3.7.1：快速挂机移除 · 家人战斗改為制作人工坊（家人自动生产装备与道具）</p>
                    <p style="font-size:12px;color:var(--text-dim);">取材自《记录的地平线》世界观</p>
                    <p style="font-size:12px;margin-top:10px;"><a href="https://github.com/zooluis/zoo123" target="_blank" style="color:var(--accent);">⭐ GitHub 开源地址：github.com/zooluis/zoo123</a></p>
                </div>
            `);
        } else if (type === 'guild') {
            showWin('🏰 公會', this.renderGuildPanelHtml());
        } else if (type === 'shop') {
            showWin('🏪 商人商店', this.renderShopPanelHtml());
        } else if (type === 'mall') {
            showWin('🎁 商城', this.renderMallPanelHtml());
        } else if (type === 'equip') {
            showWin('🛡️ 装备管理', this.renderEquipPanelHtml());
        } else if (type === 'goldUpgrade') {
            showWin('💪 属性强化', this.renderGoldUpgradeHtml());
        } else if (type === 'auction') {
            showWin('🏛️ 拍賣行', this.renderAuctionPanelHtml());
        } else if (type === 'sound') {
            if (typeof Sfx !== 'undefined') Sfx.init();
            showWin('🔊 音效設置', `
                <div style="text-align:center;padding:20px;">
                    <h3 style="margin-bottom:15px;color:var(--warning);">🔊 音效设置</h3>
                    <button class="btn btn-primary" style="width:100%;margin-bottom:10px;" onclick="Game.toggleSound()">
                        ${(typeof Sfx !== 'undefined' && Sfx.enabled) ? '✅ 音效：开' : '❌ 音效：关'}
                    </button>
                    <button class="btn btn-action" style="width:100%;margin-bottom:10px;" onclick="Game.toggleBgm()">
                        ${(typeof Sfx !== 'undefined' && Sfx.bgmOn) ? '🎵 背景音乐：开' : '🚫 背景音乐：关'}
                    </button>
                    <p style="font-size:12px;color:var(--text-dim);">音效与背景音乐均为本地合成，无需联网。</p>
                </div>
            `);
        } else if (type === 'partner') {
            showWin('💑 伴侶', this.renderPartnerPanelHtml());
        }
    },

    // ==================== v3.4.0 家庭战斗系统（独立面板） ====================
    // 家人参战开关（默认开启）
    familyEnabled: function(type, idx) {
        const t = type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        return !t || t.familyEnabled !== false;
    },
    toggleFamilyEnabled: function(type, idx) {
        const t = type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!t) return;
        t.familyEnabled = t.familyEnabled === false;
        this.showToast(t.familyEnabled ? '已開工生產' : '已停工休息（不再生產）');
        this.openFamilyCraft();
    },
    // 治疗家人（20金/人 全恢复）
    healFamily: function() {
        const members = [];
        (this.state.partners || []).forEach((pt, i) => { if (pt.married) members.push({ type: 'partner', t: pt, i }); });
        (this.state.children || []).forEach((ch, i) => { if (ch.stage === 'child') members.push({ type: 'child', t: ch, i }); });
        if (members.length === 0) { this.showToast('沒有可治療的家人'); return; }
        const cost = members.length * 20;
        if (this.state.player.gold < cost) { this.showToast(`治療需要 ${cost} 金幣`); return; }
        this.state.player.gold -= cost;
        members.forEach(m => { m.t.hp = m.t.maxHp; m.t.mp = m.t.maxMp; });
        this.addBattleLog(`💊 花費 ${cost} 金治療全家，家人狀態完全恢復！`, 'log-heal');
        if (typeof Sfx !== 'undefined') Sfx.heal();
        this.updatePlayerUI();
        this.openFamilyCraft();
    },
    openFamilyCraft: function() {
        this.openWindow('🔨 製作人', this.renderFamilyCraftHtml());
    },
    renderFamilyCraftHtml: function() {
        const p = this.state.player;
        let html = '<p style="font-size:13px;margin-bottom:10px;">家人組成「製作工坊」：用你背包裡的素材，自動打造裝備與道具！</p>';
        const members = [];
        (this.state.partners || []).forEach((pt, i) => { if (pt.married) members.push({ type: 'partner', i }); });
        (this.state.children || []).forEach((ch, i) => { if (ch.stage === 'child') members.push({ type: 'child', i }); });
        if (members.length === 0) {
            html += '<div class="skill-list-item" style="margin-bottom:10px;"><div class="skill-list-desc">尚無家人開工——先到「💑 伴侶」迎娶妻子，再到「👶 育兒」生兒育女，即可組建製作工坊！</div></div>';
        }
        members.forEach(m => {
            const t = m.type === 'partner' ? this.state.partners[m.i] : this.state.children[m.i];
            const pd = m.type === 'partner' ? (GameData.partners.find(x => x.id === t.id) || {}) : null;
            const name = m.type === 'partner' ? pd.name : t.name;
            const icon = m.type === 'partner' ? pd.icon : '👧';
            const lv = m.type === 'partner' ? (t.battleLevel || 1) : t.level;
            const on = this.familyEnabled(m.type, m.i);
            const lifeCls = GameData.lifeClasses[t.lifeClass || 'tracker'];
            const recipes = (lifeCls && lifeCls.recipes) || [];
            html += `
                <div class="skill-list-item" style="margin-bottom:10px;${on ? 'border-left-color:var(--success);' : 'opacity:0.6;border-left-color:var(--border);'}">
                    <div class="skill-list-name">${icon} ${name} <span style="color:var(--text-dim);font-size:11px;">Lv.${lv}</span> ${on ? '⚙️ 生產中' : '🛑 停工'}</div>
                    <div class="skill-list-desc">❤️ HP ${t.hp != null ? t.hp + '/' + t.maxHp : '—'} · 💙 MP ${t.mp != null ? t.mp + '/' + t.maxMp : '—'}</div>
                    <div class="skill-list-desc" style="color:var(--text-dim);">🔧 生活職業：${lifeCls.icon} ${lifeCls.name}（可生產 ${recipes.length} 種配方）</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.toggleFamilyEnabled('${m.type}', ${m.i})">${on ? '🛑 停工休息' : '⚙️ 開工生產'}</button>
                </div>
            `;
        });
        if (members.length > 0) {
            html += `<button class="btn btn-primary" style="width:100%;" onclick="Game.healFamily()">💊 治療全家（${members.length * 20}金）</button>`;
            html += '<p style="margin-top:8px;font-size:12px;color:var(--text-dim);">開工後家人每 30 秒自動生產一次：素材從你背包自動扣除；<br>產出「裝備」會直接放入家人裝備欄，其餘道具放入你的背包。</p>';
        }
        return html;
    },

    // ==================== v3.4.0 世界BOSS ====================
    initWorldBoss: function() {
        if (this.state.worldBoss && this.state.worldBoss.id) return;
        this.spawnWorldBoss(0);
    },
    spawnWorldBoss: function(idx) {
        const wb = GameData.worldBosses[idx];
        this.state.worldBoss = { id: wb.id, idx, hp: wb.hp, maxHp: wb.hp, respawnAt: 0, damage: 0 };
    },
    checkWorldBoss: function() {
        const wb = this.state.worldBoss;
        if (!wb) { this.initWorldBoss(); return; }
        if (wb.respawnAt && Date.now() >= wb.respawnAt) {
            const n = Math.floor(Math.random() * GameData.worldBosses.length);
            this.spawnWorldBoss(n);
            this.addBattleLog(`🌍 新的世界BOSS「${GameData.worldBosses[n].name}」降臨了！`, 'log-gold');
        }
    },
    getBossInfo: function() {
        this.checkWorldBoss();
        return GameData.worldBosses[this.state.worldBoss.idx];
    },
    renderBossPanelHtml: function() {
        const wb = this.state.worldBoss;
        this.checkWorldBoss();
        const wbd = GameData.worldBosses[this.state.worldBoss.idx];
        const remain = Math.max(0, wb.respawnAt - Date.now());
        const min = Math.floor(remain / 60000), sec = Math.floor(remain % 60000 / 1000);
        const pct = Math.min(100, Math.floor((1 - wb.hp / wb.maxHp) * 100));
        let html = '';
        if (wb.respawnAt && remain > 0) {
            html = `
                <div style="text-align:center;padding:20px;">
                    <div style="font-size:52px;margin-bottom:10px;">🌙</div>
                    <h3 style="margin-bottom:10px;color:var(--warning);">世界BOSS已被擊敗</h3>
                    <p style="font-size:13px;margin-bottom:8px;">新的BOSS將於 <b>${min}分${sec}秒</b> 後降臨</p>
                    <button class="btn btn-primary" style="width:100%;" onclick="Game.switchMode('battle')">先去探索冒險</button>
                </div>
            `;
            return html;
        }
        html = `
            <p style="font-size:13px;margin-bottom:8px;">${wbd.icon} <b>${wbd.name}</b> <span style="font-size:11px;color:var(--text-dim);">（Lv.${wbd.atk} 級威脅）</span></p>
            <p style="font-size:12px;color:var(--text-dim);margin-bottom:10px;">${wbd.desc}</p>
            <div class="stats-row"><span class="stats-label">剩余生命</span><span class="stats-value">${wb.hp.toLocaleString()} / ${wb.maxHp.toLocaleString()}</span></div>
            <div class="bar-container" style="margin:8px 0;"><div class="bar hp-bar"><div class="bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#ff8a5c,#ffd0a0);"></div></div></div>
            <div style="font-size:11px;color:var(--text-dim);margin-bottom:12px;">已造成傷害：${wb.damage.toLocaleString()}</div>
            <button class="btn btn-primary" style="width:100%;margin-bottom:8px;" onclick="Game.bossAttack()">⚔️ 攻擊世界BOSS（普通攻擊）</button>
            <button class="btn btn-action" style="width:100%;" onclick="Game.bossSkillAttack()">🌟 釋放最強技能</button>
            <div class="skill-list-item" style="margin-top:12px;">
                <div class="skill-list-name">🏆 擊敗獎勵</div>
                <div class="skill-list-desc">${GameData.items[wbd.reward.itemId].icon} ${GameData.items[wbd.reward.itemId].name} ×${wbd.reward.count} · 💰 ${wbd.reward.gold.toLocaleString()}金 · 經驗 ${wbd.reward.exp.toLocaleString()}</div>
            </div>
            <p style="margin-top:8px;font-size:12px;color:var(--text-dim);">掛機時遠征隊也會持續攻擊世界BOSS，累積傷害！</p>
        `;
        return html;
    },
    bossDamage: function(dmg) {
        const wb = this.state.worldBoss;
        const wbd = GameData.worldBosses[wb.idx];
        wb.hp = Math.max(0, wb.hp - dmg);
        wb.damage += dmg;
        if (wb.hp <= 0) {
            // 击杀奖励
            const r = wbd.reward;
            this.addItem(r.itemId, r.count);
            this.state.player.gold += r.gold;
            this.gainBattleExp(r.exp);
            this.addBattleLog(`🌍 世界BOSS「${wbd.name}」被擊敗！獲得 ${GameData.items[r.itemId].icon}${GameData.items[r.itemId].name}×${r.count}、${r.gold}金、${r.exp}經驗！`, 'log-gold');
            if (typeof Sfx !== 'undefined') Sfx.levelup();
            wb.respawnAt = Date.now() + wbd.respawnSec * 1000;
            this.openBossWindow();
            this.showModal('🏆 世界BOSS擊敗！', `
                <div style="text-align:center;padding:15px;">
                    <div style="font-size:48px;margin-bottom:10px;">👑</div>
                    <p><b>${wbd.name}</b> 已被擊敗！</p>
                    <p style="margin:10px 0;color:var(--warning);font-weight:700;">獲得 ${GameData.items[r.itemId].icon} ${GameData.items[r.itemId].name}×${r.count}</p>
                    <p style="font-size:12px;color:var(--text-dim);">下一隻BOSS將在 ${Math.floor(wbd.respawnSec / 60)} 分鐘後降臨</p>
                </div>
            `, [{ text: '太棒了！', class: 'btn-primary', action: () => this.closeModal() }]);
        }
    },
    bossAttack: function() {
        this.initWorldBoss();
        const wb = this.state.worldBoss;
        if (wb.respawnAt && Date.now() < wb.respawnAt) { this.showToast('BOSS尚未降臨'); return; }
        const dmg = this.getPlayerAtk();
        const crit = Math.random() < this.getCritChance();
        const final = crit ? Math.floor(dmg * 1.5) : dmg;
        this.bossDamage(final);
        this.addBattleLog(`⚔️ 你攻擊世界BOSS，造成 ${final} 點傷害${crit ? '（暴擊！）' : ''}！`, 'log-info');
        this.updatePlayerUI();
        this.openBossWindow();
    },
    bossSkillAttack: function() {
        this.initWorldBoss();
        const wb = this.state.worldBoss;
        if (wb.respawnAt && Date.now() < wb.respawnAt) { this.showToast('BOSS尚未降臨'); return; }
        const bClass = GameData.battleClasses[this.state.player.battleClass];
        const maxSkill = bClass.skills.filter(s => this.state.player.battleLevel >= s.unlockLevel).reduce((a, b) => (a.damage || 0) >= (b.damage || 0) ? a : b, bClass.skills[0]);
        const dmg = Math.floor(this.getPlayerAtk() * (maxSkill.damage || 2));
        this.bossDamage(dmg);
        this.addBattleLog(`🌟 你釋放「${maxSkill.name}」，對世界BOSS造成 ${dmg} 點傷害！`, 'log-gold');
        this.updatePlayerUI();
        this.openBossWindow();
    },
    openBossWindow: function() {
        if (document.getElementById('float-window') && document.getElementById('float-window').style.display !== 'none') {
            document.getElementById('float-window-body').innerHTML = this.renderBossPanelHtml();
        }
    },

    // ==================== v3.4.0 家人装备系统（容量无上限） ====================
    familyEquipStats: function(t) {
        let atk = 0, def = 0, hp = 0, mp = 0;
        ((t && t.equipment) || []).forEach(eq => {
            const it = GameData.items[eq];
            if (!it || !it.stats) return;
            atk += it.stats.atk || 0; def += it.stats.def || 0;
            hp += it.stats.hp || 0; mp += it.stats.mp || 0;
        });
        return { atk, def, hp, mp };
    },
    // 用背包材料为家人生产装备（存入家人装备栏，无上限）
    craftFamilyEquipment: function(type, idx) {
        const t = type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!t) return;
        const name = type === 'partner' ? ((GameData.partners.find(x => x.id === t.id) || {}).name) : t.name;
        const recipes = GameData.lifeClasses[type === 'partner' ? (t.lifeClass || 'tracker') : 'tracker'].recipes || [];
        let html = `<p style="margin-bottom:10px;font-size:13px;">為 ${name} 生產裝備（消耗背包材料，存入TA的裝備欄，容量無上限）：</p>`;
        recipes.forEach(r => {
            const can = r.materials.every(m => (this.state.player.inventory[m.itemId] || 0) >= m.count);
            const mats = r.materials.map(m => `${GameData.items[m.itemId].icon}${GameData.items[m.itemId].name}×${m.count}`).join('、');
            html += `
                <div class="skill-list-item" style="margin-bottom:8px;${can ? 'border-left-color:var(--success);' : ''}">
                    <div class="skill-list-name">${r.icon} ${r.name}</div>
                    <div class="skill-list-desc">材料：${mats}</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.doCraftFamilyEquipment('${type}', ${idx}, '${r.id}')" ${can ? '' : 'disabled'}>生產並交給 ${name}</button>
                </div>
            `;
        });
        this.showModal(`🛠️ 生產裝備（${name}）`, html, [{ text: '關閉', class: 'btn-secondary', action: () => this.closeModal() }]);
    },
    doCraftFamilyEquipment: function(type, idx, recipeId) {
        const t = type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!t) return;
        const recipes = GameData.lifeClasses[type === 'partner' ? (t.lifeClass || 'tracker') : 'tracker'].recipes || [];
        const r = recipes.find(x => x.id === recipeId);
        if (!r) return;
        if (!r.materials.every(m => (this.state.player.inventory[m.itemId] || 0) >= m.count)) { this.showToast('材料不足'); return; }
        r.materials.forEach(m => this.removeItem(m.itemId, m.count));
        t.equipment = t.equipment || [];
        t.equipment.push(r.result.itemId);
        const name = type === 'partner' ? ((GameData.partners.find(x => x.id === t.id) || {}).name) : t.name;
        this.addBattleLog(`🛠️ ${name} 的裝備欄獲得了 ${GameData.items[r.result.itemId].icon}${GameData.items[r.result.itemId].name}（共 ${t.equipment.length} 件，無上限）！`, 'log-gold');
        if (typeof Sfx !== 'undefined') Sfx.craft();
        this.showToast(`已交給 ${name}`);
        this.closeModal();
        this.openFamilyMember(type, idx);
    },
    // 家人装备管理（穿戴/卸下）
    manageFamilyEquipment: function(type, idx) {
        const t = type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!t) return;
        t.equipment = t.equipment || [];
        const name = type === 'partner' ? ((GameData.partners.find(x => x.id === t.id) || {}).name) : t.name;
        let html = `<p style="margin-bottom:10px;font-size:13px;">${name} 的裝備欄（${t.equipment.length} 件，容量無上限）：</p>`;
        if (t.equipment.length === 0) html += '<div class="skill-list-desc" style="margin-bottom:8px;">還沒有裝備——用背包材料為TA生產吧！</div>';
        t.equipment.forEach((eqId, i) => {
            const it = GameData.items[eqId];
            const eq = t.equipped || {};
            const wearing = eq.weapon === i || eq.armor === i;
            html += `
                <div class="skill-list-item" style="margin-bottom:8px;${wearing ? 'border-left-color:var(--success);' : ''}">
                    <div class="skill-list-name">${it.icon} ${it.name} ${wearing ? '✅ 已穿戴' : ''}</div>
                    <div class="skill-list-desc">${it.desc}</div>
                    <div style="display:flex;gap:6px;margin-top:6px;">
                        ${it.slot === 'weapon' ? `<button class="btn btn-action" style="flex:1;font-size:11px;" onclick="Game.equipFamilyItem('${type}', ${idx}, ${i}, 'weapon')">⚔️ 裝備</button>` : ''}
                        ${it.slot === 'armor' ? `<button class="btn btn-action" style="flex:1;font-size:11px;" onclick="Game.equipFamilyItem('${type}', ${idx}, ${i}, 'armor')">🛡️ 裝備</button>` : ''}
                        ${wearing ? `<button class="btn btn-secondary" style="flex:1;font-size:11px;" onclick="Game.unequipFamilyItem('${type}', ${idx}, '${it.slot}')">卸下</button>` : ''}
                    </div>
                </div>
            `;
        });
        this.showModal(`👕 裝備管理（${name}）`, html, [{ text: '關閉', class: 'btn-secondary', action: () => this.closeModal() }]);
    },
    equipFamilyItem: function(type, idx, eqIdx, slot) {
        const t = type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!t) return;
        t.equipped = t.equipped || {};
        // 同槽位换下（不删除，回到装备栏）
        t.equipped[slot] = eqIdx;
        const name = type === 'partner' ? ((GameData.partners.find(x => x.id === t.id) || {}).name) : t.name;
        this.showToast(`${name} 已穿戴 ${GameData.items[t.equipment[eqIdx]].name}`);
        this.closeModal();
        this.manageFamilyEquipment(type, idx);
    },
    unequipFamilyItem: function(type, idx, slot) {
        const t = type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!t) return;
        if (t.equipped) delete t.equipped[slot];
        this.showToast('已卸下裝備');
        this.closeModal();
        this.manageFamilyEquipment(type, idx);
    },

    // ==================== v3.4.0 家人用金币学习生活技能 ====================
    learnFamilyLifeSkill: function(type, idx) {
        const t = type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!t) return;
        const name = type === 'partner' ? ((GameData.partners.find(x => x.id === t.id) || {}).name) : t.name;
        // 可学的技能池：妻子=其他生活职业；儿女=childLifeSkills
        const pool = type === 'partner'
            ? Object.keys(GameData.lifeClasses).filter(k => k !== (t.lifeClass || 'tracker'))
            : GameData.childLifeSkills.map((s, i) => i).filter(i => !(t.lifeSkills || []).includes(i) && i !== 0);
        const learned = t.lifeSkills || (type === 'partner' ? [t.lifeClass] : [0]);
        let html = `<p style="margin-bottom:10px;font-size:13px;">${name} 目前生活技能：${type === 'partner' ? GameData.lifeClasses[t.lifeClass || 'tracker'].name : (t.lifeSkills || [0]).map(i => GameData.childLifeSkills[i].name).join('、')}</p>`;
        if (type === 'partner') {
            Object.keys(GameData.lifeClasses).forEach(k => {
                if (k === (t.lifeClass || 'tracker')) return;
                const lc = GameData.lifeClasses[k];
                const cost = GameData.familyLifeLearnCost((t.extraLifeClasses || []).length);
                const has = (t.extraLifeClasses || []).includes(k);
                html += `
                    <div class="skill-list-item" style="margin-bottom:8px;${has ? 'border-left-color:var(--success);' : ''}">
                        <div class="skill-list-name">${lc.icon} ${lc.name} ${has ? '✅ 已學會' : ''}</div>
                        <div class="skill-list-desc">${lc.desc}</div>
                        ${has ? '' : `<button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.doLearnFamilyLifeSkill('${type}', ${idx}, '${k}')">📚 學習（${cost}金）</button>`}
                    </div>
                `;
            });
        } else {
            GameData.childLifeSkills.forEach((s, i) => {
                if (i === 0 || (t.lifeSkills || []).includes(i)) return;
                const cost = GameData.familyLifeLearnCost((t.lifeSkills || []).length - 1);
                html += `
                    <div class="skill-list-item" style="margin-bottom:8px;">
                        <div class="skill-list-name">${s.icon} ${s.name}</div>
                        <div class="skill-list-desc">${s.desc}</div>
                        <button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.doLearnFamilyLifeSkill('${type}', ${idx}, ${i})">📚 學習（${cost}金）</button>
                    </div>
                `;
            });
        }
        this.showModal(`📚 生活技能學習（${name}）`, html, [{ text: '關閉', class: 'btn-secondary', action: () => this.closeModal() }]);
    },
    doLearnFamilyLifeSkill: function(type, idx, skillKey) {
        const t = type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!t) return;
        const learnedCount = type === 'partner' ? (t.extraLifeClasses || []).length : Math.max(0, (t.lifeSkills || []).length - 1);
        const cost = GameData.familyLifeLearnCost(learnedCount);
        if (this.state.player.gold < cost) { this.showToast(`學習需要 ${cost} 金幣`); return; }
        this.state.player.gold -= cost;
        if (type === 'partner') {
            t.extraLifeClasses = t.extraLifeClasses || [];
            t.extraLifeClasses.push(skillKey);
            const lc = GameData.lifeClasses[skillKey];
            this.addBattleLog(`📚 ${GameData.partners.find(x => x.id === t.id).name} 學會了生活技能「${lc.name}」！`, 'log-gold');
        } else {
            t.lifeSkills = t.lifeSkills || [0];
            t.lifeSkills.push(skillKey);
            const s = GameData.childLifeSkills[skillKey];
            this.addBattleLog(`📚 ${t.name} 學會了生活技能「${s.name}」！`, 'log-gold');
        }
        if (typeof Sfx !== 'undefined') Sfx.levelup();
        this.showToast('學習成功！');
        this.closeModal();
        this.openFamilyMember(type, idx);
    },

    // ==================== 伴侣系统（v2.5.0 多妻版） ====================
    renderPartnerPanelHtml: function() {
        const focus = this.state.partnerFocus;
        if (focus) return this.renderPartnerDetailHtml(focus);
        let html = '<p style="margin-bottom:12px;font-size:13px;">在秋叶原邂逅心动之人，送禮物或約會提升好感度：</p>';
        // 已追求的伴侣
        if (this.state.partners.length > 0) {
            html += '<div style="font-size:12px;color:var(--primary);margin:8px 0 6px;">💑 你的伴侶們（' + this.state.partners.length + ' 位）</div>';
            this.state.partners.forEach(pt => {
                const pd = GameData.partners.find(x => x.id === pt.id);
                const lvName = GameData.partnerLevelName(pt.level);
                const pct = Math.min(100, Math.floor(pt.affection / GameData.partnerLevelNeed(pt.level) * 100));
                html += `
                    <div class="skill-list-item" style="margin-bottom:10px;${pt.married ? 'border-left-color:#ffd700;' : ''}">
                        <div class="skill-list-name">${pd.icon} ${pd.name} ${pt.married ? '💍' : ''} <span style="color:${pd.color};font-size:11px;">Lv.${pt.level} · ${lvName}</span></div>
                        <div class="bar-container" style="margin:6px 0;"><div class="bar hp-bar"><div class="bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#e85a8a,#ff9ac0);"></div></div></div>
                        <div class="skill-list-desc">好感度 ${pt.affection}/${GameData.partnerLevelNeed(pt.level)}${pt.married ? ' · 💍 已結婚（並肩作戰）' : ''}</div>
                        <button class="btn btn-action" style="margin-top:8px;width:100%;" onclick="Game.openPartnerDetail('${pd.id}')">查看詳情</button>
                    </div>
                `;
            });
        }
        // 未追求的
        GameData.partners.forEach(pd => {
            const has = this.state.partners.some(x => x.id === pd.id);
            if (has) return;
            html += `
                <div class="skill-list-item" style="margin-bottom:10px;">
                    <div class="skill-list-name">${pd.icon} ${pd.name} <span style="color:${pd.color};font-size:11px;">${pd.desc.slice(0, 8)}</span></div>
                    <div class="skill-list-desc">${pd.desc}</div>
                    <div class="skill-list-desc" style="margin-top:4px;color:var(--text-dim);">喜歡：${pd.likes.map(l => GameData.items[l] ? GameData.items[l].icon + GameData.items[l].name : l).join('、')}</div>
                    <button class="btn btn-action" style="margin-top:8px;width:100%;" onclick="Game.choosePartner('${pd.id}')">💘 追求 ${pd.name}</button>
                </div>
            `;
        });
        if (this.state.partners.length === 0 && GameData.partners.every(p => false)) { }
        return html;
    },

    renderPartnerDetailHtml: function(pid) {
        const pt = this.state.partners.find(x => x.id === pid);
        if (!pt) { this.state.partnerFocus = null; return this.renderPartnerPanelHtml(); }
        const pd = GameData.partners.find(x => x.id === pid);
        const lvName = GameData.partnerLevelName(pt.level);
        const need = GameData.partnerLevelNeed(pt.level);
        const dateCost = GameData.partnerDateCost(pt.level);
        const buff = GameData.partnerBuffAt(pt.level);
        const names = { gold: '金币收益', atk: '攻击力', exp: '经验获取', def: '防御力' };
        const buffText = Object.keys(buff).map(k => `${names[k]} +${Math.floor(buff[k] * 100)}%`).join('、') || '無';
        const assist = Math.floor(GameData.partnerAssistChance(pt.level) * 100);
        const imgId = this.partnerPortrait(pt.id);
        const married = pt.married;
        return `
            <button class="btn btn-secondary" style="margin-bottom:10px;font-size:12px;" onclick="Game.closePartnerDetail()">◀ 返回伴侶列表</button>
            <div style="text-align:center;margin-bottom:12px;">
                <img src="${imgId}" alt="${pd.name}" style="width:150px;height:210px;border-radius:14px;border:2px solid ${pd.color};object-fit:cover;background:rgba(0,0,0,0.3);" onerror="this.style.display='none'">
                <div class="skill-list-name" style="margin-top:8px;">${pd.icon} ${pd.name} ${married ? '💍' : ''} <span style="color:${pd.color};font-size:11px;">${lvName}</span></div>
            </div>
            <div class="stats-row"><span class="stats-label">好感度等级</span><span class="stats-value">Lv.${pt.level} · ${lvName}${married ? '（已結婚）' : ''}</span></div>
            <div class="bar-container" style="margin:8px 0;">
                <div class="bar hp-bar"><div class="bar-fill" id="partner-aff-fill" style="width:${Math.min(100, Math.floor(pt.affection / need * 100))}%;background:linear-gradient(90deg,#e85a8a,#ff9ac0);"></div></div>
                <div style="font-size:11px;color:var(--text-dim);margin-top:4px;">好感度 ${pt.affection}/${need}</div>
            </div>
            <div class="stats-row"><span class="stats-label">被動加成</span><span class="stats-value" style="color:var(--warning);">${buffText}</span></div>
            <div class="stats-row"><span class="stats-label">戰鬥協助</span><span class="stats-value">${assist > 0 ? '每回合 ' + assist + '% 機率追加攻擊「' + pd.skillName + '」' : '好感度 Lv.3 起加入戰鬥'}</span></div>
            <div class="stats-row"><span class="stats-label">技能效果</span><span class="stats-value" style="color:var(--primary);">${GameData.partnerSkillPower(pt.level).toFixed(1)} 倍傷害（好感度越高越強）</span></div>
            <div style="display:flex;gap:8px;margin-top:12px;">
                <button class="btn btn-primary" style="flex:1;" onclick="Game.giveGift()">🎁 送禮物</button>
                <button class="btn btn-action" style="flex:1;" onclick="Game.goDate()">💕 約會（${dateCost}金）</button>
            </div>
            ${(!married && pt.level >= 5) ? `<button class="btn btn-primary" style="width:100%;margin-top:8px;background:linear-gradient(90deg,#e85a8a,#ff9ac0);" onclick="Game.marryPartner()">💍 舉辦婚禮（1000金）</button>` : ''}
            ${married ? `<button class="btn btn-primary" style="width:100%;margin-top:8px;background:linear-gradient(90deg,#ff8ac0,#ffb0d8);" onclick="Game.switchMode('child')">👶 前往育兒</button>` : ''}
            <p style="margin-top:8px;font-size:12px;color:var(--text-dim);">送喜歡的禮物好感度+12，其他+3；約會+15。好感度滿即可升級，Lv.5 可結婚。</p>
        `;
    },

    openPartnerDetail: function(pid) {
        this.state.partnerFocus = pid;
        this.refreshPartnerPanel();
    },

    closePartnerDetail: function() {
        this.state.partnerFocus = null;
        this.refreshPartnerPanel();
    },

    refreshPartnerPanel: function() {
        const w = document.getElementById('float-window');
        if (w && w.style.display !== 'none') {
            document.getElementById('float-window-body').innerHTML = this.renderPartnerPanelHtml();
            return;
        }
        const el = document.getElementById('partner-content');
        if (el) el.innerHTML = this.renderPartnerPanelHtml();
    },

    refreshChildPanel: function() {
        const w = document.getElementById('float-window');
        if (w && w.style.display !== 'none') {
            document.getElementById('float-window-body').innerHTML = this.renderChildPanelHtml();
            return;
        }
        const el = document.getElementById('child-content');
        if (el) el.innerHTML = this.renderChildPanelHtml();
    },

    partnerPortrait: function(pid) {
        return `img/partners/${pid}.png`;
    },

    choosePartner: function(pid) {
        if (!GameData.partners.find(x => x.id === pid)) return;
        if (this.state.partners.some(x => x.id === pid)) { this.openPartnerDetail(pid); return; }
        this.state.partners.push({ id: pid, affection: 0, level: 1, married: false });
        this.state.partnerFocus = pid;
        const pd = GameData.partners.find(x => x.id === pid);
        this.addBattleLog(`💘 你開始追求 ${pd.icon} ${pd.name}！`, 'log-info');
        if (typeof Sfx !== 'undefined') Sfx.levelup();
        this.showToast(`開始追求 ${pd.name}`);
        this.refreshPartnerPanel();
    },

    getFocusPartner: function() {
        const fid = this.state.partnerFocus;
        if (!fid) return null;
        return this.state.partners.find(x => x.id === fid) || null;
    },

    giveGift: function() {
        const pt = this.getFocusPartner();
        if (!pt) { this.showToast('請先選擇追求的對象'); return; }
        const pd = GameData.partners.find(x => x.id === pt.id);
        // 可赠送物品（材料/食物，非装备）
        const giftable = Object.keys(this.state.player.inventory).filter(id => {
            const it = GameData.items[id];
            return it && it.type !== 'equipment';
        });
        if (giftable.length === 0) { this.showToast('背包中沒有可贈送的物品'); return; }
        let html = '<p style="margin-bottom:12px;font-size:13px;">選擇禮物送給 ' + pd.name + '：</p>';
        giftable.forEach(id => {
            const it = GameData.items[id];
            const like = pd.likes.includes(id);
            const count = this.state.player.inventory[id];
            html += `
                <div class="skill-list-item" style="margin-bottom:8px;${like ? 'border-left-color:var(--success);' : ''}">
                    <div class="skill-list-name">${it.icon} ${it.name} x${count} ${like ? '<span style="color:var(--success);font-size:11px;">❤️喜歡</span>' : ''}</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.doSendGift('${id}')">送出（好感度 ${like ? '+12' : '+3'}）</button>
                </div>
            `;
        });
        this.showModal('送禮物', html, [{ text: '關閉', class: 'btn-secondary', action: () => this.closeModal() }]);
    },

    doSendGift: function(itemId) {
        const pt = this.getFocusPartner();
        if (!pt) return;
        const it = GameData.items[itemId];
        if (!it || !this.state.player.inventory[itemId]) return;
        const pd = GameData.partners.find(x => x.id === pt.id);
        const like = pd.likes.includes(itemId);
        const gain = like ? 12 : 3;
        this.removeItem(itemId, 1);
        this.addAffection(gain);
        this.addBattleLog(`🎁 送給 ${pd.name} ${it.icon}${it.name}，好感度 +${gain}！`, 'log-gold');
        if (typeof Sfx !== 'undefined') Sfx.gold();
        this.showToast(`好感度 +${gain}`);
        this.closeModal();
        this.refreshPartnerPanel();
    },

    goDate: function() {
        const pt = this.getFocusPartner();
        if (!pt) { this.showToast('請先選擇追求的對象'); return; }
        const cost = GameData.partnerDateCost(pt.level);
        if (this.state.player.gold < cost) { this.showToast(`約會需要 ${cost} 金幣`); return; }
        this.state.player.gold -= cost;
        this.addAffection(15);
        const pd = GameData.partners.find(x => x.id === pt.id);
        this.addBattleLog(`💕 與 ${pd.name} 約會（花費 ${cost} 金），好感度 +15！`, 'log-gold');
        if (typeof Sfx !== 'undefined') Sfx.heal();
        this.showToast('約會愉快，好感度 +15');
        this.updatePlayerUI();
        this.refreshPartnerPanel();
    },

    addAffection: function(gain) {
        const pt = this.getFocusPartner();
        if (!pt) return;
        pt.affection += gain;
        while (pt.affection >= GameData.partnerLevelNeed(pt.level)) {
            pt.affection -= GameData.partnerLevelNeed(pt.level);
            pt.level++;
            if (typeof Sfx !== 'undefined') Sfx.levelup();
            this.addBattleLog(`💕 好感度提升！${GameData.partners.find(x => x.id === pt.id).name} 現在是「${GameData.partnerLevelName(pt.level)}」！`, 'log-gold');
        }
        this.updatePlayerUI();
        this.refreshPartnerPanel();
    },

    marryPartner: function() {
        const pt = this.getFocusPartner();
        if (!pt || pt.married) return;
        if (pt.level < 5) { this.showToast('需要好感度 Lv.5（伴侶）才能結婚'); return; }
        if (this.state.player.gold < 1000) { this.showToast('婚禮需要 1000 金幣'); return; }
        this.state.player.gold -= 1000;
        pt.married = true;
        // v3.0.0：妻子拥有HP/MP、战斗等级、四维属性与生活职业
        const fg = GameData.familyGrowth;
        pt.maxHp = fg.partnerBaseHp + pt.level * fg.partnerHpPerLv;
        pt.hp = pt.maxHp;
        pt.maxMp = fg.partnerBaseMp + pt.level * fg.partnerMpPerLv;
        pt.mp = pt.maxMp;
        pt.battleLevel = 1;
        pt.battleExp = 0;
        pt.attrs = { atk: 0, def: 0, agi: 0, luk: 0 };
        pt.attrPoints = 0;
        pt.autoAssign = true;   // v3.5.0：除主角外自动分配默认开启
        pt.equipment = [];      // v3.4.0：家人装备栏（容量无上限）
        pt.equipped = {};
        pt.lifeClass = GameData.partnerLifeClasses[pt.id] || 'tracker';
        const pd = GameData.partners.find(x => x.id === pt.id);
        this.addBattleLog(`💍 你與 ${pd.name} 舉行了婚禮，結為伴侶！從此並肩作戰！`, 'log-gold');
        if (typeof Sfx !== 'undefined') Sfx.levelup();
        this.showModal('💍 新婚之喜', `<div style="text-align:center;padding:15px;"><div style="font-size:48px;margin-bottom:10px;">${pd.icon}💍</div><p>你與 <b>${pd.name}</b> 結為伴侶，<br>她將在戰鬥中與你並肩作戰！<br>快去「👶 育兒」迎接小生命吧！</p></div>`, [
            { text: '太好了！', class: 'btn-primary', action: () => this.closeModal() }
        ]);
        this.updatePlayerUI();
        this.refreshPartnerPanel();
    },

    // 伴侣被动加成（多位伴侣加成叠加）
    getPartnerBuff: function(type) {
        let sum = 0;
        (this.state.partners || []).forEach(pt => {
            const buff = GameData.partnerBuffAt(pt.level);
            sum += buff[type] || 0;
        });
        return sum;
    },

    // v3.6.0：辅助概率机制已删除——战斗改为 familyTeamAttack 全员一起战斗（每回合100%独立作战）
    // 以下两个函数保留但不再被调用（playerAttack/useSkill 已改走 familyTeamAttack）
    partnerAssist: function() {
        if (!this.state.inBattle || !this.state.currentEnemy) return;
        (this.state.partners || []).forEach(pt => {
            if (!pt.married || pt.hp <= 0) return;  // v3.0.0：妻子有HP，昏倒则休息
            if (this.familyEnabled('partner', this.state.partners.indexOf(pt)) === false) return; // v3.4.0：休息中
            const chance = GameData.partnerAssistChance(pt.level);
            if (chance <= 0 || Math.random() >= chance) return;
            const pd = GameData.partners.find(x => x.id === pt.id);
            const e = this.state.currentEnemy;
            if (e.hp <= 0) return;
            // v3.0.0 四维：妻子攻击属性加成 + 战斗等级成长
            const atkBonus = (pt.attrs && pt.attrs.atk || 0) * GameData.attrs.atk.perPoint;
            // v3.4.0 装备加成
            const eqAtk = this.familyEquipStats(pt).atk;
            // v3.3.0：好感度越高，战斗技能效果越强（伤害倍率）
            const power = GameData.partnerSkillPower(pt.level);
            const dmg = Math.max(1, Math.floor((this.getPlayerAtk() + atkBonus + eqAtk) * pd.atkRate * power));
            e.hp = Math.max(0, e.hp - dmg);
            this.updateEnemyHP();
            this.addBattleLog(`💕 ${pd.name} 使用「${pd.skillName}」（好感加成 x${power.toFixed(1)}），對 ${e.name} 造成 ${dmg} 點傷害！`, 'log-heal');
            if (typeof Sfx !== 'undefined') Sfx.crit();
            if (e.hp <= 0) {
                this.enemyDefeated();
            }
        });
    },

    // ==================== 育儿系统（v2.5.0 多子女 + 怀孕时间） ====================
    // 已婚妻子数
    wifeCount: function() {
        return (this.state.partners || []).filter(x => x.married).length;
    },

    renderChildPanelHtml: function() {
        let html = '';
        const wives = this.wifeCount();
        const pgs = this.state.pregnancies || [];
        // v3.5.0：多位妻子可同时怀孕——逐位显示孕期进度
        pgs.forEach((pg, pi) => {
            const pct = Math.min(100, Math.floor(pg.sec / pg.need * 100));
            const remainSec = Math.max(0, pg.need - pg.sec);
            html += `
                <div class="skill-list-item" style="margin-bottom:10px;border-left-color:#ff8ac0;">
                    <div class="skill-list-name">🤰 ${pg.wifeName} 懷孕中</div>
                    <div class="skill-list-desc">${pg.wifeName} 正在孕育你們的小生命……</div>
                    <div class="bar-container" style="margin:8px 0;"><div class="bar hp-bar"><div class="bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#ff8ac0,#ffb0d8);"></div></div></div>
                    <div style="font-size:11px;color:var(--text-dim);margin-top:4px;">孕期 ${Math.floor(pg.sec / 60)}分${pg.sec % 60}秒 / 需 ${Math.floor(pg.need / 60)}分（挂機/在線自動增長）</div>
                    <button class="btn btn-primary" style="margin-top:8px;width:100%;background:linear-gradient(90deg,#ff8ac0,#ffb0d8);" onclick="Game.speedBirth('${pg.wifeId}')">⚡ 立即分娩（${GameData.pregnancySpeedupCost}金）</button>
                </div>
            `;
        });
        // v3.5.0：所有已婚且未怀孕的妻子都可单独怀孕（同时多妻怀孕）
        const pregWifeIds = pgs.map(p => p.wifeId);
        const availWives = (this.state.partners || []).filter(x => x.married && !pregWifeIds.includes(x.id));
        if (availWives.length > 0 && this.state.children.length < GameData.maxChildren) {
            html += '<div style="font-size:12px;color:var(--primary);margin:10px 0 6px;">🤰 讓妻子懷孕（可同時多位懷孕）</div>';
            availWives.forEach(w => {
                const pd = GameData.partners.find(x => x.id === w.id);
                html += `<button class="btn btn-primary" style="margin-bottom:8px;width:100%;background:linear-gradient(90deg,#ff8ac0,#ffb0d8);" onclick="Game.startPregnancy('${w.id}')">🍼 讓 ${pd.name} 懷孕（500金）</button>`;
            });
        }
        // v3.1.0：成年女儿的孕期（孙辈怀孕进度，v3.5.0 可多位同时孕育）
        (this.state.childPregnancies || []).forEach((cpg, ci) => {
            const cch = this.state.children[cpg.childIdx];
            const pct = Math.min(100, Math.floor(cpg.sec / cpg.need * 100));
            html += `
                <div class="skill-list-item" style="margin-bottom:10px;border-left-color:#ffb0d8;">
                    <div class="skill-list-name">🤰 ${cch ? cch.name : '女兒'} 懷孕中</div>
                    <div class="skill-list-desc">${cpg.spouseName} 與她的小家庭將迎來新生命……</div>
                    <div class="bar-container" style="margin:8px 0;"><div class="bar hp-bar"><div class="bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#ffb0d8,#ffd0e8);"></div></div></div>
                    <div style="font-size:11px;color:var(--text-dim);margin-top:4px;">孕期 ${Math.floor(cpg.sec / 60)}分${cpg.sec % 60}秒 / 需 ${Math.floor(cpg.need / 60)}分（掛機/在線自動增長）</div>
                    <button class="btn btn-primary" style="margin-top:8px;width:100%;background:linear-gradient(90deg,#ffb0d8,#ffd0e8);" onclick="Game.childSpeedBirth(${cpg.childIdx})">⚡ 立即分娩（${GameData.childPregnancySpeedupCost}金）</button>
                </div>
            `;
        });
        // 孩子列表
        if (this.state.children.length > 0) {
            html += '<div style="font-size:12px;color:var(--primary);margin:10px 0 6px;">👨‍👩‍👧 你的孩子們（' + this.state.children.length + ' 位）</div>';
            this.state.children.forEach((ch, idx) => {
                const st = GameData.childStages.find(s => s.id === ch.stage);
                const isChild = ch.stage === 'child';
                let sub = '';
                if (!isChild) {
                    const pct = Math.min(100, Math.floor(ch.growth / st.need * 100));
                    sub = `
                        <div class="bar-container" style="margin:6px 0;"><div class="bar hp-bar"><div class="bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#ffb347,#ffd580);"></div></div></div>
                        <div style="font-size:11px;color:var(--text-dim);margin-bottom:6px;">成長 ${ch.growth}/${st.need}（陪伴成長）</div>
                        <div style="display:flex;gap:8px;">
                            <button class="btn btn-primary" style="flex:1;" onclick="Game.careChild(${idx}, 'meal')">🍚 餵養（80金）</button>
                            <button class="btn btn-action" style="flex:1;" onclick="Game.careChild(${idx}, 'play')">🎈 陪伴（40金）</button>
                        </div>
                    `;
                } else {
                    const expNeed = GameData.childExpForLevel(ch.level);
                    const atk = Math.floor(GameData.childAtkRate(ch.level) * 100);
                    const pct = Math.min(100, Math.floor(ch.exp / expNeed * 100));
                    // v3.1.0：成年结婚（Lv.10）与已婚女儿孕育后代
                    let adultBtns = '';
                    if (ch.married) {
                        adultBtns = `
                            <div style="font-size:11px;color:#ff8ac0;margin-top:6px;">💍 已成家：與 ${ch.spouseIcon} ${ch.spouseName} 結為夫妻</div>
                            <button class="btn btn-primary" style="margin-top:6px;width:100%;background:linear-gradient(90deg,#ffb0d8,#ffd0e8);" onclick="Game.childPregnancyStart(${idx})">🍼 孕育後代（${GameData.childPregnancyNeedSec} 秒孕期）</button>
                        `;
                    } else if (ch.level >= GameData.childAdultLevel) {
                        adultBtns = `
                            <button class="btn btn-primary" style="margin-top:6px;width:100%;background:linear-gradient(90deg,#d4a0ff,#e8c8ff);" onclick="Game.marryAdultChild(${idx})">💍 成年結婚（${GameData.childMarriageCost}金）</button>
                        `;
                    }
                    sub = `
                        <div class="bar-container" style="margin:6px 0;"><div class="bar hp-bar"><div class="bar-fill" style="width:${pct}%;background:linear-gradient(90deg,#7fd4ff,#b0e8ff);"></div></div></div>
                        <div style="font-size:11px;color:var(--text-dim);">冒險 Lv.${ch.level} · 攻擊 ×${atk}% · ${Math.floor(GameData.childAssistChance * 100)}% 機率作戰（與父母共升級）</div>
                        ${adultBtns}
                    `;
                }
                html += `
                    <div class="skill-list-item" style="margin-bottom:10px;border-left-color:#7fd4ff;">
                        <div class="skill-list-name">${st.icon} ${ch.name} <span style="color:#ff8ac0;font-size:11px;">${st.name}${ch.married ? ' 💍' : ''}</span></div>
                        <div class="skill-list-desc">${st.desc}</div>
                        ${sub}
                    </div>
                `;
            });
        }
        if (wives === 0 && !pg && this.state.children.length === 0) {
            html = '<p style="font-size:13px;">結婚後即可孕育屬於你們的小生命。<br>請先到「💑 伴侶」迎娶妻子（舉辦婚禮）。</p>' + html;
        }
        return html;
    },

    // 怀孕（v3.5.0：多位妻子可同时怀孕）
    startPregnancy: function(wifeId) {
        if (this.state.children.length >= GameData.maxChildren) { this.showToast(`最多可以養育 ${GameData.maxChildren} 位孩子`); return; }
        const wives = this.state.partners.filter(x => x.married);
        if (wives.length === 0) { this.showToast('需要先結婚（迎娶妻子）'); return; }
        if (this.state.player.gold < 500) { this.showToast('懷孕需要 500 金幣'); return; }
        // 指定妻子（按钮传参）；未指定则随机选一位未怀孕的妻子
        let wife = null;
        const pregWifeIds = (this.state.pregnancies || []).map(p => p.wifeId);
        if (wifeId) {
            wife = wives.find(x => x.id === wifeId && !pregWifeIds.includes(x.id)) || null;
            if (!wife) { this.showToast('該妻子正在懷孕或不存在'); return; }
        } else {
            const avail = wives.filter(x => !pregWifeIds.includes(x.id));
            if (avail.length === 0) { this.showToast('所有妻子都在懷孕中'); return; }
            wife = avail[Math.floor(Math.random() * avail.length)];
        }
        const pd = GameData.partners.find(x => x.id === wife.id);
        this.state.player.gold -= 500;
        this.state.pregnancies = this.state.pregnancies || [];
        this.state.pregnancies.push({ wifeId: wife.id, wifeName: pd.name, sec: 0, need: GameData.pregnancyNeedSec });
        this.addBattleLog(`🤰 ${pd.name} 懷孕了！你們將迎來新的小生命（孕期 ${Math.floor(GameData.pregnancyNeedSec / 60)} 分鐘）！`, 'log-gold');
        if (typeof Sfx !== 'undefined') Sfx.levelup();
        this.showModal('🤰 懷孕了', `
            <div style="text-align:center;padding:15px;">
                <div style="font-size:48px;margin-bottom:10px;">🤰</div>
                <p><b>${pd.name}</b> 懷孕了！</p>
                <p style="margin:10px 0;">孕期需要 ${Math.floor(GameData.pregnancyNeedSec / 60)} 分鐘<br>（掛機/在線自動增長，也可花金幣立即分娩）</p>
                <p style="color:var(--warning);font-weight:700;">等待小生命的降臨……</p>
            </div>
        `, [
            { text: '期待！', class: 'btn-primary', action: () => this.closeModal() }
        ]);
        this.updatePlayerUI();
        this.refreshChildPanel();
    },

    // 分娩（孕期满自动调用，或金币加速）——v3.5.0 按妻子分娩
    giveBirth: function(wifeId) {
        const pgs = this.state.pregnancies || [];
        let pg = pgs.find(p => p.wifeId === wifeId);
        if (!pg && pgs.length === 1) pg = pgs[0];
        if (!pg) return;
        const wifeName = pg.wifeName;
        this.state.pregnancies = pgs.filter(p => p !== pg);
        // 取名时排除已用名字（避免重名）
        const used = this.state.children.map(c => c.name);
        const pool = GameData.childGirlNames.filter(n => !used.includes(n));
        const name = (pool.length > 0 ? pool : GameData.childGirlNames)[Math.floor(Math.random() * (pool.length > 0 ? pool.length : GameData.childGirlNames.length))];
        // v3.0.0：女儿拥有HP/MP、四维属性（儿童期战斗）；v3.5.0：自动分配+生活职业
        const fg = GameData.familyGrowth;
        this.state.children.push({
            name: name, stage: 'baby', growth: 0, level: 1, exp: 0,
            maxHp: fg.childBaseHp, hp: fg.childBaseHp,
            maxMp: fg.childBaseMp, mp: fg.childBaseMp,
            attrs: { atk: 0, def: 0, agi: 0, luk: 0 }, attrPoints: 0,
            autoAssign: true,
            lifeClass: GameData.childLifeClassKeys[Math.floor(Math.random() * GameData.childLifeClassKeys.length)]
        });
        this.addBattleLog(`🍼 新生命降臨！${wifeName} 與你迎來女兒 ${name}！`, 'log-gold');
        if (typeof Sfx !== 'undefined') Sfx.levelup();
        this.showModal('🍼 新生命降臨', `
            <div style="text-align:center;padding:15px;">
                <div style="font-size:52px;margin-bottom:10px;">👶</div>
                <p>你們迎來了一位可愛的女兒！</p>
                <p style="margin:10px 0;">她有一雙好奇的大眼睛，<br>彷彿已經準備好跟隨父母踏上冒險。</p>
                <p style="color:var(--warning);font-weight:700;">你為她取名為「${name}」</p>
            </div>
        `, [
            { text: '歡迎回家，' + name + '！', class: 'btn-primary', action: () => this.closeModal() }
        ]);
        this.updatePlayerUI();
        this.refreshChildPanel();
    },

    // 金币加速分娩（v3.5.0 指定妻子）
    speedBirth: function(wifeId) {
        const pgs = this.state.pregnancies || [];
        let pg = pgs.find(p => p.wifeId === wifeId);
        if (!pg && pgs.length === 1) pg = pgs[0];
        if (!pg) { this.showToast('沒有正在進行的懷孕'); return; }
        if (this.state.player.gold < GameData.pregnancySpeedupCost) { this.showToast(`需要 ${GameData.pregnancySpeedupCost} 金幣`); return; }
        this.state.player.gold -= GameData.pregnancySpeedupCost;
        this.addBattleLog(`⚡ 你請來大地人產婆，${pg.wifeName} 的孩子提前出生了！`, 'log-gold');
        this.giveBirth(pg.wifeId);
    },

    // 陪伴成长（多子女各自成长）
    careChild: function(idx, type) {
        const ch = this.state.children[idx];
        if (!ch || ch.stage === 'child') { this.showToast('孩子已長大，可以一起冒險了'); return; }
        const cost = type === 'meal' ? 80 : 40;
        if (this.state.player.gold < cost) { this.showToast(`需要 ${cost} 金幣`); return; }
        this.state.player.gold -= cost;
        ch.growth++;
        if (typeof Sfx !== 'undefined') Sfx.heal();
        if (type === 'meal') {
            this.addBattleLog(`🍚 你餵養 ${ch.name}，她開心地咯咯笑！`, 'log-gold');
        } else {
            this.addBattleLog(`🎈 你陪 ${ch.name} 玩耍，她搖搖晃晃地學走路！`, 'log-info');
        }
        const stIdx = GameData.childStages.findIndex(s => s.id === ch.stage);
        const st = GameData.childStages[stIdx];
        if (stIdx < 2 && ch.growth >= st.need) {
            ch.stage = GameData.childStages[stIdx + 1].id;
            ch.growth = 0;
            if (ch.stage === 'child') {
                this.addBattleLog(`🎉 ${ch.name} 長大了！她興奮地拿起小木劍，要跟你一起冒險！`, 'log-gold');
                if (typeof Sfx !== 'undefined') Sfx.levelup();
                this.showModal('🧒 女兒長大了', `
                    <div style="text-align:center;padding:15px;">
                        <div style="font-size:52px;margin-bottom:10px;">👧</div>
                        <p><b>${ch.name}</b> 長大了！</p>
                        <p style="margin:10px 0;">她揮舞著小木劍，眼神閃閃發光：<br>「爸爸！帶我去打怪獸吧！」</p>
                        <p style="color:var(--warning);font-weight:700;">從現在起，女兒將與你並肩作戰、一同升級！</p>
                    </div>
                `, [
                    { text: '好，出發吧！', class: 'btn-primary', action: () => this.closeModal() }
                ]);
            } else {
                this.addBattleLog(`🌟 ${ch.name} 學會走路了，變成活潑的幼女！`, 'log-info');
            }
        }
        this.updatePlayerUI();
        this.refreshChildPanel();
    },

    // 女儿战斗辅助（所有儿童期女儿各自并肩作战，v3.0.0：带职业技能与HP）
    childAssist: function() {
        if (!this.state.inBattle || !this.state.currentEnemy) return;
        this.state.children.forEach((ch, ci) => {
            if (ch.stage !== 'child' || ch.hp <= 0) return;
            if (this.familyEnabled('child', ci) === false) return; // v3.4.0：休息中
            const e = this.state.currentEnemy;
            if (e.hp <= 0) return;
            if (Math.random() >= GameData.childAssistChance) return;
            // v3.0.0 职业技能：星光術（Lv.10+ 40%概率2.5倍）/ 小小劍氣（30%概率2倍）
            let rate = GameData.childAtkRate(ch.level);
            let skillIcon = '';
            if (ch.level >= 10 && Math.random() < 0.4) {
                rate = GameData.childAtkRate(ch.level) * 2.5;
                skillIcon = '【星光術】';
            } else if (ch.level >= 1 && Math.random() < 0.3) {
                rate = GameData.childAtkRate(ch.level) * 2;
                skillIcon = '【小小劍氣】';
            }
            // v3.0.0 四维：女儿攻击属性加成
            const atkBonus = (ch.attrs && ch.attrs.atk || 0) * GameData.attrs.atk.perPoint;
            // v3.4.0 装备加成
            const eqAtk = this.familyEquipStats(ch).atk;
            const dmg = Math.max(1, Math.floor((this.getPlayerAtk() + atkBonus + eqAtk) * rate));
            e.hp = Math.max(0, e.hp - dmg);
            this.updateEnemyHP();
            const line = GameData.childBattleLines[Math.floor(Math.random() * GameData.childBattleLines.length)];
            this.addBattleLog(`👧 ${ch.name} ${line} ${skillIcon} 對 ${e.name} 造成 ${dmg} 點傷害！`, 'log-info');
            if (typeof Sfx !== 'undefined') Sfx.gather();
            this.gainChildExp(Math.max(2, Math.floor(dmg * 0.2)));
            if (e.hp <= 0) {
                this.enemyDefeated();
            }
        });
    },

    // v3.0.0 女儿成长：升级+属性点+HP/MP+学习职业技能（v3.3.0 支持自动分配）
    gainChildExp: function(exp) {
        this.state.children.forEach((ch, idx) => {
            if (ch.stage !== 'child') return;
            ch.exp += exp;
            while (ch.exp >= GameData.childExpForLevel(ch.level)) {
                ch.exp -= GameData.childExpForLevel(ch.level);
                ch.level++;
                // 属性点与HP/MP成长
                ch.attrPoints = (ch.attrPoints || 0) + GameData.attrPointsPerLevelFamily;
                const fg = GameData.familyGrowth;
                ch.maxHp = (ch.maxHp || fg.childBaseHp) + fg.childHpPerLv;
                ch.maxMp = (ch.maxMp || fg.childBaseMp) + fg.childMpPerLv;
                ch.hp = ch.maxHp; ch.mp = ch.maxMp;
                // 学习职业技能
                const newSkill = GameData.childJobSkills.find(s => s.unlockLevel === ch.level);
                if (newSkill) {
                    this.addBattleLog(`🌟 ${ch.name} 學會了「${newSkill.name}」！`, 'log-gold');
                }
                if (typeof Sfx !== 'undefined') Sfx.levelup();
                this.addBattleLog(`🎉 ${ch.name} 升級了！冒險等級 Lv.${ch.level}，獲得 ${GameData.attrPointsPerLevelFamily} 屬性點！`, 'log-gold');
            }
            if (ch.autoAssign) this.autoAllocFamily('child', idx);
        });
    },

    // v3.0.0 妻子战斗成长（战斗中与玩家一起升级）（v3.3.0 支持自动分配）
    gainPartnerExp: function(exp) {
        (this.state.partners || []).forEach((pt, idx) => {
            if (!pt.married || pt.battleLevel == null) return;
            pt.battleExp += exp;
            while (pt.battleExp >= GameData.getExpForLevel(pt.battleLevel)) {
                pt.battleExp -= GameData.getExpForLevel(pt.battleLevel);
                pt.battleLevel++;
                pt.attrPoints = (pt.attrPoints || 0) + GameData.attrPointsPerLevelFamily;
                const fg = GameData.familyGrowth;
                pt.maxHp = (pt.maxHp || fg.partnerBaseHp) + fg.partnerHpPerLv;
                pt.maxMp = (pt.maxMp || fg.partnerBaseMp) + fg.partnerMpPerLv;
                pt.hp = pt.maxHp; pt.mp = pt.maxMp;
                if (typeof Sfx !== 'undefined') Sfx.levelup();
                this.addBattleLog(`💕 ${GameData.partners.find(x => x.id === pt.id).name} 戰鬥等級提升至 Lv.${pt.battleLevel}，變得更強了！`, 'log-gold');
            }
            if (pt.autoAssign) this.autoAllocFamily('partner', idx);
        });
    },

    // ==================== v3.1.0 儿女成年结婚与大家庭世代繁衍 ====================
    // 女儿成年结婚（儿童Lv.10起，花费1000金）
    marryAdultChild: function(idx) {
        const ch = this.state.children[idx];
        if (!ch || ch.stage !== 'child') { this.showToast('孩子需要成長到兒童期才能成婚'); return; }
        if (ch.married) { this.showToast('她已經成家了'); return; }
        if (ch.level < GameData.childAdultLevel) { this.showToast(`需要冒險等級 Lv.${GameData.childAdultLevel} 才能成年結婚`); return; }
        if (this.state.player.gold < GameData.childMarriageCost) { this.showToast(`舉辦婚禮需要 ${GameData.childMarriageCost} 金幣`); return; }
        this.state.player.gold -= GameData.childMarriageCost;
        const spouse = GameData.childSpousePool[Math.floor(Math.random() * GameData.childSpousePool.length)];
        ch.married = true;
        ch.spouseName = spouse.name;
        ch.spouseIcon = spouse.icon;
        this.addBattleLog(`💍 ${ch.name} 與${spouse.icon} ${spouse.name} 結為夫妻，開啟了屬於自己的小家庭！`, 'log-gold');
        if (typeof Sfx !== 'undefined') Sfx.levelup();
        this.showModal('💍 女兒成婚', `
            <div style="text-align:center;padding:15px;">
                <div style="font-size:48px;margin-bottom:10px;">💒</div>
                <p><b>${ch.name}</b> 長大成人，與${spouse.icon} ${spouse.name} 舉行了婚禮！</p>
                <p style="margin:10px 0;color:var(--warning);font-weight:700;">家族繼續壯大，她將孕育屬於自己的後代</p>
            </div>
        `, [
            { text: '祝福他們！', class: 'btn-primary', action: () => this.closeModal() }
        ]);
        this.updatePlayerUI();
        this.refreshChildPanel();
    },

    // 成年女儿孕育后代（孙辈）
    childPregnancyStart: function(idx) {
        const ch = this.state.children[idx];
        if (!ch || !ch.married) { this.showToast('需要先成年結婚'); return; }
        if (this.state.player.gold < 300) { this.showToast('孕育後代需要 300 金幣'); return; }
        // v3.5.0：允许多位已婚女儿同时孕育孙辈
        const cpgs = this.state.childPregnancies || [];
        if (cpgs.some(p => p.childIdx === idx)) { this.showToast('該女兒已在孕育中'); return; }
        this.state.player.gold -= 300;
        cpgs.push({ childIdx: idx, spouseName: ch.spouseName, sec: 0, need: GameData.childPregnancyNeedSec });
        this.state.childPregnancies = cpgs;
        this.addBattleLog(`🤰 ${ch.name} 懷孕了！家族將迎來下一代（孕期 ${Math.floor(GameData.childPregnancyNeedSec / 60)} 分鐘）！`, 'log-gold');
        if (typeof Sfx !== 'undefined') Sfx.levelup();
        this.showModal('🤰 孫輩孕育中', `
            <div style="text-align:center;padding:15px;">
                <div style="font-size:48px;margin-bottom:10px;">🤰</div>
                <p><b>${ch.name}</b> 與 ${ch.spouseName} 將迎來他們的愛情結晶！</p>
                <p style="margin:10px 0;">孕期需要 ${Math.floor(GameData.childPregnancyNeedSec / 60)} 分鐘<br>（掛機/在線自動增長，也可花金幣立即分娩）</p>
            </div>
        `, [
            { text: '期待孫輩！', class: 'btn-primary', action: () => this.closeModal() }
        ]);
        this.updatePlayerUI();
        this.refreshChildPanel();
    },

    // 孙辈分娩（v3.5.0 指定女儿）
    childGiveBirth: function(childIdx) {
        const cpgs = this.state.childPregnancies || [];
        let cpg = cpgs.find(p => p.childIdx === childIdx);
        if (!cpg && cpgs.length === 1) cpg = cpgs[0];
        if (!cpg) return;
        const parent = this.state.children[cpg.childIdx];
        const parentName = parent ? parent.name : '女兒';
        this.state.childPregnancies = cpgs.filter(p => p !== cpg);
        const used = this.state.children.map(c => c.name);
        const pool = GameData.childGirlNames.filter(n => !used.includes(n));
        const name = (pool.length > 0 ? pool : GameData.childGirlNames)[Math.floor(Math.random() * (pool.length > 0 ? pool.length : GameData.childGirlNames.length))];
        const fg = GameData.familyGrowth;
        this.state.children.push({
            name: name, stage: 'baby', growth: 0, level: 1, exp: 0,
            maxHp: fg.childBaseHp, hp: fg.childBaseHp,
            maxMp: fg.childBaseMp, mp: fg.childBaseMp,
            attrs: { atk: 0, def: 0, agi: 0, luk: 0 }, attrPoints: 0,
            autoAssign: true,
            lifeClass: GameData.childLifeClassKeys[Math.floor(Math.random() * GameData.childLifeClassKeys.length)],
            parent: parentName, grandchild: true
        });
        this.addBattleLog(`🍼 孫輩降臨！${parentName} 生下了女兒 ${name}，家族更加壯大了！`, 'log-gold');
        if (typeof Sfx !== 'undefined') Sfx.levelup();
        this.showModal('🍼 孫輩降臨', `
            <div style="text-align:center;padding:15px;">
                <div style="font-size:52px;margin-bottom:10px;">👶</div>
                <p>${parentName} 迎來了她的女兒！</p>
                <p style="margin:10px 0;">你的家族迎來第三代成員，<br>她取名為「${name}」</p>
                <p style="color:var(--warning);font-weight:700;">大家庭越來越熱鬧了！</p>
            </div>
        `, [
            { text: '歡迎孫輩！', class: 'btn-primary', action: () => this.closeModal() }
        ]);
        this.updatePlayerUI();
        this.refreshChildPanel();
    },

    // 孙辈立即分娩（v3.5.0 指定女儿）
    childSpeedBirth: function(childIdx) {
        const cpgs = this.state.childPregnancies || [];
        let cpg = cpgs.find(p => p.childIdx === childIdx);
        if (!cpg && cpgs.length === 1) cpg = cpgs[0];
        if (!cpg) { this.showToast('沒有正在孕育的孫輩'); return; }
        if (this.state.player.gold < GameData.childPregnancySpeedupCost) { this.showToast(`需要 ${GameData.childPregnancySpeedupCost} 金幣`); return; }
        this.state.player.gold -= GameData.childPregnancySpeedupCost;
        this.addBattleLog('⚡ 你請來大地人產婆，孫輩提前出生了！', 'log-gold');
        this.childGiveBirth(cpg.childIdx);
    },

    // v3.0.0 战斗胜利后家人恢复HP（含儿女的治癒之光：儿童Lv.5+恢复更多）
    recoverFamily: function(rate) {
        (this.state.partners || []).forEach(pt => {
            if (!pt.married || pt.hp == null) return;
            const kidsHeal = (this.state.children || []).some(c => c.stage === 'child' && c.level >= 5);
            const r = rate + (kidsHeal ? 0.1 : 0);
            pt.hp = Math.min(pt.maxHp || 0, (pt.hp || 0) + Math.ceil((pt.maxHp || 0) * r));
        });
        (this.state.children || []).forEach(ch => {
            if (ch.hp == null) return;
            ch.hp = Math.min(ch.maxHp || 0, (ch.hp || 0) + Math.ceil((ch.maxHp || 0) * rate));
        });
    },

    // v3.0.0 属性点分配（memberType: 'player' / 'partner' / 'child'）
    assignAttr: function(memberType, idx, attr) {
        if (!GameData.attrs[attr]) return;
        const target = memberType === 'player' ? this.state.player
            : memberType === 'partner' ? this.state.partners[idx]
            : this.state.children[idx];
        if (!target) return;
        if ((target.attrPoints || 0) <= 0) { this.showToast('沒有可用屬性點'); return; }
        target.attrPoints--;
        target.attrs = target.attrs || { atk: 0, def: 0, agi: 0, luk: 0 };
        target.attrs[attr]++;
        this.showToast(`${GameData.attrs[attr].name} +1`);
        if (memberType === 'player') { this.updatePlayerUI(); this.refreshFamilyMember('player', 0); }
        else if (memberType === 'partner') this.refreshFamilyMember('partner', idx);
        else this.refreshFamilyMember('child', idx);
    },

    // ==================== v3.0.0 家族窗口（可开可关） ====================
    openWindow: function(title, html) {
        const w = document.getElementById('float-window');
        if (!w) return;
        document.getElementById('float-window-title').textContent = title;
        document.getElementById('float-window-body').innerHTML = html;
        w.style.display = 'flex';
    },

    closeWindow: function() {
        const w = document.getElementById('float-window');
        if (w) w.style.display = 'none';
        this.switchMode('battle');
    },

    // 家族总览（v3.2.0：总览/关系图双视图）
    openFamilyWindow: function() {
        this.state.familyView = this.state.familyView || 'overview';
        const view = this.state.familyView;
        const tabs = `
            <div style="display:flex;gap:8px;margin-bottom:12px;">
                <button class="btn btn-action" style="flex:1;${view === 'overview' ? 'background:var(--primary);color:#fff;' : ''}" onclick="Game.state.familyView='overview';Game.openFamilyWindow()">👨‍👩‍👧‍👦 家族總覽</button>
                <button class="btn btn-action" style="flex:1;${view === 'tree' ? 'background:var(--primary);color:#fff;' : ''}" onclick="Game.state.familyView='tree';Game.openFamilyWindow()">🌳 家族關係圖</button>
            </div>
        `;
        this.openWindow('🏠 家族', tabs + (view === 'tree' ? this.renderFamilyTreeHtml() : this.renderFamilyHtml()));
    },

    // v3.2.0 家族关系图：冒险者→妻子→儿女→孙辈 树状结构，点击节点开新视窗看详情
    renderFamilyTreeHtml: function() {
        const p = this.state.player;
        const wives = (this.state.partners || []).filter(x => x.married);
        const kids = (this.state.children || []).filter(c => c.stage === 'child');
        const grand = kids.filter(c => c.grandchild);
        let html = '<div class="family-tree">';
        // 根：冒险者
        html += `
            <div class="ft-node ft-root" onclick="Game.openFamilyMember('player', 0)">
                <div class="ft-icon">${GameData.battleClasses[p.battleClass].icon}</div>
                <div class="ft-name">${p.name}</div>
                <div class="ft-lv">Lv.${p.battleLevel} · 家主</div>
            </div>
        `;
        // 妻子
        if (wives.length) {
            html += '<div class="ft-link"></div><div class="ft-tag">💑 妻子們</div><div class="ft-row">';
            wives.forEach((pt, i) => {
                const origIdx = (this.state.partners || []).indexOf(pt);
                const pd = GameData.partners.find(x => x.id === pt.id);
                html += `
                    <div class="ft-node ft-wife" onclick="Game.openFamilyMember('partner', ${origIdx})">
                        <div class="ft-icon">${pd.icon}</div>
                        <div class="ft-name">${pd.name}</div>
                        <div class="ft-lv">戰鬥Lv.${pt.battleLevel || 1}</div>
                    </div>
                `;
            });
            html += '</div>';
        }
        // 儿女（含已婚，不含孙辈）
        const ownKids = kids.filter(c => !c.grandchild);
        if (ownKids.length) {
            html += '<div class="ft-link"></div><div class="ft-tag">👧 兒女們</div><div class="ft-row">';
            ownKids.forEach((ch, i) => {
                const origIdx = (this.state.children || []).indexOf(ch);
                html += `
                    <div class="ft-node ft-child" onclick="Game.openFamilyMember('child', ${origIdx})">
                        <div class="ft-icon">👧</div>
                        <div class="ft-name">${ch.name}${ch.married ? ' 💍' : ''}</div>
                        <div class="ft-lv">冒險Lv.${ch.level}</div>
                    </div>
                `;
            });
            html += '</div>';
        }
        // 孙辈
        if (grand.length) {
            html += '<div class="ft-link"></div><div class="ft-tag">👶 孫輩們</div><div class="ft-row">';
            grand.forEach((ch, i) => {
                const origIdx = (this.state.children || []).indexOf(ch);
                html += `
                    <div class="ft-node ft-grand" onclick="Game.openFamilyMember('child', ${origIdx})">
                        <div class="ft-icon">👶</div>
                        <div class="ft-name">${ch.name}</div>
                        <div class="ft-lv">${ch.parent ? ch.parent + ' 之女' : '孫輩'} · Lv.${ch.level}</div>
                    </div>
                `;
            });
            html += '</div>';
        }
        if (wives.length === 0 && kids.length === 0) {
            html += '<p style="margin-top:16px;font-size:13px;color:var(--text-dim);text-align:center;">家族尚無成員——先到「💑 伴侶」迎娶妻子，再在「👶 育兒」生兒育女吧！</p>';
        }
        html += '</div>';
        return html;
    },

    renderFamilyHtml: function() {
        let html = '<div style="padding:4px 2px;">';
        html += this.renderFamilyMemberCard('player', 0, '冒險者', this.state.player.battleLevel, this.state.player.attrs, this.state.player.attrPoints, GameData.battleClasses[this.state.player.battleClass].icon);
        (this.state.partners || []).forEach((pt, i) => {
            if (!pt.married) return;
            const pd = GameData.partners.find(x => x.id === pt.id);
            html += this.renderFamilyMemberCard('partner', i, pd.name, pt.battleLevel || 1, pt.attrs, pt.attrPoints, pd.icon);
        });
        (this.state.children || []).forEach((ch, i) => {
            if (ch.stage !== 'child') return;
            html += this.renderFamilyMemberCard('child', i, ch.name + (ch.married ? ' 💍' : ''), ch.level, ch.attrs, ch.attrPoints, '👧');
        });
        html += '</div>';
        return html;
    },

    renderFamilyMemberCard: function(type, idx, name, level, attrs, points, icon) {
        attrs = attrs || { atk: 0, def: 0, agi: 0, luk: 0 };
        const hp = type === 'player' ? `${this.state.player.hp}/${this.getPlayerMaxHp()}` : this.familyMemberHp(type, idx);
        const mp = type === 'player' ? `${this.state.player.mp}/${this.getPlayerMaxMp()}` : this.familyMemberMp(type, idx);
        let lifeTxt = '';
        if (type === 'partner') {
            const pt = this.state.partners[idx];
            const lc = GameData.lifeClasses[pt.lifeClass || 'tracker'];
            lifeTxt = `<div class="skill-list-desc" style="margin-top:3px;color:var(--life);">🔧 ${lc.icon} ${lc.name}（自動生產）</div>`;
        } else if (type === 'child') {
            const ch = this.state.children[idx];
            const lc = GameData.lifeClasses[ch.lifeClass || 'tracker'];
            lifeTxt = `<div class="skill-list-desc" style="margin-top:3px;color:var(--life);">🔧 ${lc.icon} ${lc.name}（自動生產）</div>`;
        }
        return `
            <div class="skill-list-item" style="margin-bottom:10px;cursor:pointer;" onclick="Game.openFamilyMember('${type}', ${idx})">
                <div class="skill-list-name">${icon} ${name} <span style="color:var(--text-dim);font-size:11px;">Lv.${level}</span></div>
                <div class="skill-list-desc">❤️ HP ${hp} · 💙 MP ${mp}</div>
                <div class="skill-list-desc" style="margin-top:3px;color:var(--text-dim);">⚔️攻擊${attrs.atk || 0} 🛡️防禦${attrs.def || 0} 💨敏捷${attrs.agi || 0} 🍀幸運${attrs.luk || 0} ${(points || 0) > 0 ? '<span style="color:var(--warning);">· 可分配 ' + points + ' 點</span>' : ''}</div>
                ${lifeTxt}
                <div style="font-size:11px;color:var(--primary);margin-top:4px;">點擊查看詳情與分配屬性 →</div>
            </div>
        `;
    },

    familyMemberHp: function(type, idx) {
        if (type === 'partner') { const p = this.state.partners[idx]; return p && p.hp != null ? `${p.hp}/${p.maxHp}` : '—'; }
        if (type === 'child') { const c = this.state.children[idx]; return c && c.hp != null ? `${c.hp}/${c.maxHp}` : '—'; }
        return '—';
    },

    familyMemberMp: function(type, idx) {
        if (type === 'partner') { const p = this.state.partners[idx]; return p && p.mp != null ? `${p.mp}/${p.maxMp}` : '—'; }
        if (type === 'child') { const c = this.state.children[idx]; return c && c.mp != null ? `${c.mp}/${c.maxMp}` : '—'; }
        return '—';
    },

    // 家族成员详情（属性分配 + 技能 + 生活技能）
    openFamilyMember: function(type, idx) {
        if (type === 'player') {
            const p = this.state.player, bClass = GameData.battleClasses[p.battleClass];
            const skills = bClass.skills.filter(s => p.battleLevel >= s.unlockLevel).map(s => `${s.icon} ${s.name}`).join('、');
            const life = GameData.lifeClasses[p.lifeClass];
            this.openWindow('⚔️ 我的角色', `
                <button class="btn btn-secondary" style="margin-bottom:10px;font-size:12px;" onclick="Game.openFamilyWindow()">◀ 返回家族</button>
                <div class="skill-list-item" style="margin-bottom:10px;">
                    <div class="skill-list-name">${bClass.icon} ${p.name} Lv.${p.battleLevel}</div>
                    <div class="skill-list-desc">❤️ HP ${p.hp}/${this.getPlayerMaxHp()} · 💙 MP ${p.mp}/${this.getPlayerMaxMp()}</div>
                    <div class="skill-list-desc">⚔️ 職業技能：${skills}</div>
                    <div class="skill-list-desc">🔧 生活職業：${life.icon} ${life.name}</div>
                </div>
                ${this.renderAttrAllocHtml('player', 0)}
            `);
        } else if (type === 'partner') {
            const pt = this.state.partners[idx];
            if (!pt) return;
            const pd = GameData.partners.find(x => x.id === pt.id);
            const life = GameData.lifeClasses[pt.lifeClass || 'tracker'];
            this.openWindow(`${pd.icon} ${pd.name}`, `
                <button class="btn btn-secondary" style="margin-bottom:10px;font-size:12px;" onclick="Game.openFamilyWindow()">◀ 返回家族</button>
                <div class="skill-list-item" style="margin-bottom:10px;">
                    <div class="skill-list-name">${pd.icon} ${pd.name} 💍 戰鬥Lv.${pt.battleLevel || 1}</div>
                    <div class="skill-list-desc">❤️ HP ${pt.hp != null ? pt.hp + '/' + pt.maxHp : '—'} · 💙 MP ${pt.mp != null ? pt.mp + '/' + pt.maxMp : '—'}</div>
                    <div class="skill-list-desc">⚔️ 戰鬥技能：${pd.skillName}（好感度 ${GameData.partnerLevelName(pt.level)}）</div>
                    <div class="skill-list-desc">🔧 生活職業：${life.icon} ${life.name}——可為家人製作${life.name === '鍛造師' ? '武器裝備' : life.name === '廚師' ? '美食' : '藥水'}</div>
                </div>
                ${this.renderAttrAllocHtml('partner', idx)}
                <button class="btn btn-primary" style="width:100%;margin-top:10px;" onclick="Game.craftWithWife(${idx})">🔨 ${pd.name} 幫家人製作（${life.icon} ${life.name}）</button>
                <button class="btn btn-action" style="width:100%;margin-top:8px;" onclick="Game.craftFamilyEquipment('partner', ${idx})">🛠️ 生產裝備交給TA</button>
                <button class="btn btn-action" style="width:100%;margin-top:8px;" onclick="Game.manageFamilyEquipment('partner', ${idx})">👕 裝備管理（${(pt.equipment || []).length} 件）</button>
                <button class="btn btn-action" style="width:100%;margin-top:8px;" onclick="Game.learnFamilyLifeSkill('partner', ${idx})">📚 學習更多生活技能</button>
            `);
        } else {
            const ch = this.state.children[idx];
            if (!ch) return;
            const skills = GameData.childJobSkills.filter(s => ch.level >= s.unlockLevel).map(s => `${s.icon} ${s.name}`).join('、') || '尚未習得';
            const lifeSkill = GameData.childLifeSkills[0];
            const childLifeCls = GameData.lifeClasses[ch.lifeClass || 'tracker'];
            this.openWindow(`👧 ${ch.name}`, `
                <button class="btn btn-secondary" style="margin-bottom:10px;font-size:12px;" onclick="Game.openFamilyWindow()">◀ 返回家族</button>
                <div class="skill-list-item" style="margin-bottom:10px;">
                    <div class="skill-list-name">👧 ${ch.name} 冒險Lv.${ch.level}</div>
                    <div class="skill-list-desc">❤️ HP ${ch.hp != null ? ch.hp + '/' + ch.maxHp : '—'} · 💙 MP ${ch.mp != null ? ch.mp + '/' + ch.maxMp : '—'}</div>
                    <div class="skill-list-desc">⚔️ 職業技能：${skills}</div>
                    <div class="skill-list-desc">🔧 生活職業：${childLifeCls.icon} ${childLifeCls.name}——掛機自動生產（素材取自你的背包）</div>
                    <div class="skill-list-desc">🔧 生活技能：${lifeSkill.icon} ${lifeSkill.name}——掛機時幫你採集材料</div>
                </div>
                ${this.renderAttrAllocHtml('child', idx)}
                <button class="btn btn-action" style="width:100%;margin-top:8px;" onclick="Game.craftFamilyEquipment('child', ${idx})">🛠️ 生產裝備交給TA</button>
                <button class="btn btn-action" style="width:100%;margin-top:8px;" onclick="Game.manageFamilyEquipment('child', ${idx})">👕 裝備管理（${(ch.equipment || []).length} 件）</button>
                <button class="btn btn-action" style="width:100%;margin-top:8px;" onclick="Game.learnFamilyLifeSkill('child', ${idx})">📚 學習更多生活技能</button>
            `);
        }
    },

    // 属性分配面板（v3.3.0：新增自动分配开关，儿女/妻子可选）
    renderAttrAllocHtml: function(type, idx) {
        const target = type === 'player' ? this.state.player : type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!target) return '';
        const attrs = target.attrs || { atk: 0, def: 0, agi: 0, luk: 0 };
        const points = target.attrPoints || 0;
        const a = GameData.attrs;
        const auto = !!target.autoAssign;
        let html = '<div style="margin-top:6px;padding-top:10px;border-top:1px solid var(--border);">';
        html += `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <div style="font-size:13px;font-weight:700;color:var(--warning);">📊 屬性分配（剩餘 ${points} 點）</div>
            <button class="btn btn-action" style="font-size:11px;padding:4px 10px;${auto ? 'background:var(--success);color:#fff;' : ''}" onclick="Game.toggleAutoAssign('${type}', ${idx})">⚡ 自動分配：${auto ? '開' : '關'}</button>
        </div>`;
        if (auto) html += '<div style="font-size:11px;color:var(--success);margin-bottom:8px;">自動分配已開啟——升級獲得的點數將自動加點（攻/防/敏/運均衡成長）</div>';
        Object.keys(a).forEach(k => {
            html += `
                <div class="stats-row">
                    <span class="stats-label">${a[k].icon} ${a[k].name} ${attrs[k] || 0}</span>
                    <span style="font-size:11px;color:var(--text-dim);">${a[k].desc}</span>
                    <button class="btn btn-action" style="font-size:11px;padding:4px 10px;" onclick="Game.assignAttr('${type}', ${idx}, '${k}')" ${points <= 0 || auto ? 'disabled' : ''}>＋</button>
                </div>
            `;
        });
        html += '</div>';
        return html;
    },

    // v3.3.0：切换自动分配（玩家/儿女/妻子）
    toggleAutoAssign: function(type, idx) {
        const target = type === 'player' ? this.state.player : type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!target) return;
        target.autoAssign = !target.autoAssign;
        this.showToast(target.autoAssign ? '已開啟自動分配' : '已關閉自動分配');
        if (type === 'player') this.openMenu('stats'); else this.openFamilyMember(type, idx);
    },

    // v3.3.0：把剩余点数自动分配（攻40% 防30% 敏15% 運15%）
    autoAllocFamily: function(type, idx) {
        const target = type === 'player' ? this.state.player : type === 'partner' ? this.state.partners[idx] : this.state.children[idx];
        if (!target) return;
        const points = target.attrPoints || 0;
        if (points <= 0) return;
        const order = ['atk', 'def', 'agi', 'luk'];
        const ratio = [4, 3, 1.5, 1.5];
        const alloc = { atk: 0, def: 0, agi: 0, luk: 0 };
        const total = ratio.reduce((s, r) => s + r, 0);
        order.forEach((k, i) => { alloc[k] = Math.floor(points * ratio[i] / total); });
        let used = Object.values(alloc).reduce((s, v) => s + v, 0);
        while (used < points) { alloc.atk++; used++; }
        target.attrs = target.attrs || { atk: 0, def: 0, agi: 0, luk: 0 };
        Object.keys(alloc).forEach(k => { target.attrs[k] = (target.attrs[k] || 0) + alloc[k]; });
        target.attrPoints = 0;
        const name = type === 'partner' ? ((GameData.partners.find(x => x.id === target.id) || {}).name || '妻子') : type === 'player' ? this.state.player.name : target.name;
        this.addBattleLog(`⚡ ${name} 自動分配了 ${points} 屬性點（攻+${alloc.atk} 防+${alloc.def} 敏+${alloc.agi} 運+${alloc.luk}）！`, 'log-gold');
    },

    refreshFamilyMember: function(type, idx) {
        if (document.getElementById('float-window') && document.getElementById('float-window').style.display !== 'none') {
            this.openFamilyMember(type, idx);
        }
    },

    // v3.0.0 妻子的生活技能：为家人制作物品（复用制造配方）
    craftWithWife: function(idx) {
        const pt = this.state.partners[idx];
        if (!pt) return;
        const life = GameData.lifeClasses[pt.lifeClass || 'tracker'];
        const recipes = life.recipes || [];
        if (recipes.length === 0) { this.showToast('她還沒有可製作的配方'); return; }
        let html = `<p style="margin-bottom:10px;font-size:13px;">${life.icon} ${life.name} ${GameData.partners.find(x => x.id === pt.id).name} 能為家人製作：</p>`;
        recipes.forEach(r => {
            const canCraft = r.materials.every(m => (this.state.player.inventory[m.itemId] || 0) >= m.count) && (this.state.player.lifeLevel >= (r.requireLevel || 0));
            const mats = r.materials.map(m => `${GameData.items[m.itemId].icon}${GameData.items[m.itemId].name}×${m.count}`).join('、');
            html += `
                <div class="skill-list-item" style="margin-bottom:8px;${canCraft ? 'border-left-color:var(--success);' : ''}">
                    <div class="skill-list-name">${r.icon} ${r.name}</div>
                    <div class="skill-list-desc">材料：${mats}</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.doWifeCraft(${idx}, '${r.id}')" ${canCraft ? '' : 'disabled'}>製作並放入背包</button>
                </div>
            `;
        });
        this.showModal('🔨 妻子製作', html, [{ text: '關閉', class: 'btn-secondary', action: () => this.closeModal() }]);
    },

    doWifeCraft: function(idx, recipeId) {
        const pt = this.state.partners[idx];
        const life = GameData.lifeClasses[pt.lifeClass || 'tracker'];
        const r = (life.recipes || []).find(x => x.id === recipeId);
        if (!r) return;
        if (!r.materials.every(m => (this.state.player.inventory[m.itemId] || 0) >= m.count)) { this.showToast('材料不足'); return; }
        r.materials.forEach(m => this.removeItem(m.itemId, m.count));
        this.addItem(r.result.itemId, r.result.count);
        const pd = GameData.partners.find(x => x.id === pt.id);
        this.addBattleLog(`🔨 ${pd.name} 為家人製作了 ${GameData.items[r.result.itemId].icon}${GameData.items[r.result.itemId].name}！`, 'log-gold');
        if (typeof Sfx !== 'undefined') Sfx.craft();
        this.showToast(`獲得 ${GameData.items[r.result.itemId].name}`);
        this.closeModal();
        this.openFamilyMember('partner', idx);
    },


    toggleSound: function() {
        if (typeof Sfx === 'undefined') return;
        const on = Sfx.toggle();
        if (on) Sfx.playBgm();
        this.showToast(on ? '音效已开启' : '音效已关闭');
        const panel = document.getElementById('menu-content');
        if (panel) this.openMenu('sound');
    },

    toggleBgm: function() {
        if (typeof Sfx === 'undefined') return;
        const on = Sfx.toggleBgm();
        if (on && Sfx.enabled) Sfx.playBgm();
        this.showToast(on ? '背景音乐已开启' : '背景音乐已关闭');
        const panel = document.getElementById('menu-content');
        if (panel) this.openMenu('sound');
    },

    // ==================== 公会 / 商店 / 商城 渲染 ====================
    renderGuildPanelHtml: function() {
        const g = this.state.guild;
        if (!g) {
            let html = '<p style="margin-bottom:12px;font-size:13px;">选择一个公会加入（效果随公会等级增强）：</p>';
            GameData.guilds.forEach(gd => {
                const names = { gold: '金币收益', atk: '攻击力', exp: '经验获取', def: '防御力' };
                const pct = Math.floor(gd.buff.value * 100);
                html += `
                    <div class="skill-list-item" style="margin-bottom:10px;">
                        <div class="skill-list-name">${gd.icon} ${gd.name}</div>
                        <div class="skill-list-desc">${gd.desc}</div>
                        <div class="skill-list-desc" style="margin-top:4px;color:var(--warning);">效果：${names[gd.buff.type]} +${pct}%（每升1级再+${Math.floor(pct / 2)}%）</div>
                        <button class="btn btn-action" style="margin-top:8px;width:100%;" onclick="Game.joinGuild('${gd.id}')">加入公会</button>
                    </div>
                `;
            });
            return html;
        }
        const gd = GameData.guilds.find(x => x.id === g.id);
        const need = GameData.guildContributionNeed(g.level);
        const names = { gold: '金币收益', atk: '攻击力', exp: '经验获取', def: '防御力' };
        const pct = Math.floor(gd.buff.value * 100 * g.level);
        const buildCost = 300 * g.level;
        return `
            <div class="skill-list-item" style="margin-bottom:12px;">
                <div class="skill-list-name">${gd.icon} ${gd.name} <span style="color:var(--warning);">Lv.${g.level}</span></div>
                <div class="skill-list-desc">${gd.desc}</div>
                <div class="skill-list-desc" style="margin-top:4px;color:var(--warning);">当前效果：${names[gd.buff.type]} +${pct}%</div>
            </div>
            <h4 style="margin:12px 0 8px;color:var(--primary);">公会设施（随等级建设）</h4>
            <div class="skill-list-item" style="margin-bottom:8px;">
                <div class="skill-list-name">🏛️ 公会大厅 Lv.${g.level}</div>
                <div class="skill-list-desc">公会等级越高，所有设施效果越强</div>
            </div>
            <div class="skill-list-item" style="margin-bottom:8px;border-left-color:var(--primary);">
                <div class="skill-list-name">🗡️ 训练场 Lv.${g.level}</div>
                <div class="skill-list-desc">${names[gd.buff.type]}加成：+${pct}%（来自公会）</div>
            </div>
            <div class="skill-list-item" style="margin-bottom:8px;border-left-color:var(--success);">
                <div class="skill-list-name">💰 金库 Lv.${g.level}</div>
                <div class="skill-list-desc">金币收益加成：+${Math.floor(5 * g.level)}%</div>
            </div>
            <div class="stats-row"><span class="stats-label">贡献值</span><span class="stats-value">${g.contribution}/${need}</span></div>
            <button class="btn btn-primary" style="width:100%;margin-top:12px;" onclick="Game.guildBuild()">🏗️ 建设公会（${buildCost}金）</button>
            <button class="btn btn-action" style="width:100%;margin-top:8px;" onclick="Game.guildDonate()">捐赠材料（+20贡献）</button>
            <p style="margin-top:8px;font-size:12px;color:var(--text-dim);">建设或捐赠均可提升公会等级，每升1级效果增强50%。</p>
            <h4 style="margin:14px 0 8px;color:var(--primary);">🎁 贡献兑换（v3.4.0）</h4>
            ${this.renderGuildExchangeHtml()}
            <h4 style="margin:14px 0 8px;color:var(--primary);">⚡ 公会属性建设（v3.6.0·资金）</h4>
            ${this.renderGuildAttrBuildHtml()}
        `;
    },

    // v3.6.0：公会属性建设面板（大量金币购买永久加成，价格递增、可叠加）
    renderGuildAttrBuildHtml: function() {
        const g = this.state.guild;
        if (!g) return '';
        g.extraBuffs = g.extraBuffs || {};
        let html = '<div style="font-size:12px;color:var(--text-dim);margin-bottom:8px;">消耗资金为公会购买<b>永久属性</b>（全員共享，可無限疊加，價格遞增）：</div>';
        GameData.guildAttrBuffs.forEach(b => {
            const cur = g.extraBuffs[b.key] || 0;
            const count = Math.floor(cur / b.step);
            const cost = GameData.guildAttrCost(b, count);
            const can = this.state.player.gold >= cost;
            const disp = b.step >= 1 ? `+${Math.floor(cur)}` : `+${Math.floor(cur * 100)}%`;
            html += `
                <div class="skill-list-item" style="margin-bottom:8px;${can ? 'border-left-color:var(--success);' : ''}">
                    <div class="skill-list-name">${b.icon} ${b.name} <span style="color:var(--warning);font-size:11px;">${cost.toLocaleString()}金</span></div>
                    <div class="skill-list-desc">${b.desc} · 已擁有 ${disp}</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.guildAttrBuild('${b.id}')" ${can ? '' : 'disabled'}>${can ? '建設' : '金币不足'}</button>
                </div>
            `;
        });
        html += '<p style="margin-top:8px;font-size:12px;color:var(--text-dim);">每次建設價格 ×1.7，永久生效，全員共享。</p>';
        return html;
    },
    guildAttrBuild: function(attrId) {
        const g = this.state.guild;
        if (!g) { this.showToast('请先加入公会'); return; }
        g.extraBuffs = g.extraBuffs || {};
        const b = GameData.guildAttrBuffs.find(x => x.id === attrId);
        if (!b) return;
        const cur = g.extraBuffs[b.key] || 0;
        const count = Math.floor(cur / b.step);
        const cost = GameData.guildAttrCost(b, count);
        if (this.state.player.gold < cost) { this.showToast('金币不足'); return; }
        this.state.player.gold -= cost;
        g.extraBuffs[b.key] = cur + b.step;
        const disp = b.step >= 1 ? `+${b.step}` : `+${Math.floor(b.step * 100)}%`;
        this.addBattleLog(`⚡ 建設「${b.name}」${disp}（消耗 ${cost.toLocaleString()} 金，全員共享）！`, 'log-gold');
        this.showToast(`公会獲得 ${b.name} ${disp}`);
        this.updatePlayerUI();
        this.openMenu('guild');
    },

    // v3.4.0：公会贡献兑换面板
    renderGuildExchangeHtml: function() {
        const g = this.state.guild;
        if (!g) return '';
        let html = '<div style="font-size:12px;color:var(--text-dim);margin-bottom:8px;">消耗贡献值兑换稀有装备或永久属性加成：</div>';
        GameData.guildRewards.forEach(r => {
            const owned = r.type === 'buff' && g.extraBuffs && g.extraBuffs[r.buff ? Object.keys(r.buff)[0] : 'atk'];
            const can = g.contribution >= r.cost;
            html += `
                <div class="skill-list-item" style="margin-bottom:8px;${can ? 'border-left-color:var(--success);' : ''}${owned ? 'opacity:0.6;' : ''}">
                    <div class="skill-list-name">${r.icon} ${r.name} <span style="color:var(--warning);font-size:11px;">${r.cost}贡献</span> ${owned ? '<span style="color:var(--success);font-size:11px;">✅ 已擁有</span>' : ''}</div>
                    <div class="skill-list-desc">${r.desc}</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.guildExchange('${r.id}')" ${can && !owned ? '' : 'disabled'}>${owned ? '已兌換' : can ? '兌換' : '貢獻不足'}</button>
                </div>
            `;
        });
        return html;
    },
    guildExchange: function(rewardId) {
        const g = this.state.guild;
        if (!g) return;
        const r = GameData.guildRewards.find(x => x.id === rewardId);
        if (!r) return;
        if (g.contribution < r.cost) { this.showToast('贡献值不足'); return; }
        g.contribution -= r.cost;
        if (r.type === 'item') {
            this.addItem(r.itemId, 1);
            this.addLifeLog(`用贡献兑换了 ${GameData.items[r.itemId].icon}${GameData.items[r.itemId].name}！`, 'log-gold');
            this.showToast(`获得 ${GameData.items[r.itemId].name}`);
        } else {
            g.extraBuffs = g.extraBuffs || {};
            const k = Object.keys(r.buff)[0];
            g.extraBuffs[k] = (g.extraBuffs[k] || 0) + r.buff[k];
            const names = { atk: '攻击力', def: '防御力', gold: '金币收益' };
            this.addLifeLog(`公会獲得永久${names[k]} +${Math.floor(r.buff[k] * 100)}% 加成！`, 'log-gold');
            this.showToast(`永久${names[k]} +${Math.floor(r.buff[k] * 100)}%`);
        }
        this.openMenu('guild');
        this.updatePlayerUI();
    },

    renderShopPanelHtml: function() {
        let html = '<p style="margin-bottom:12px;font-size:13px;">大地人商人：用金币购买补给与装备</p>';
        GameData.shopItems.forEach(s => {
            const item = GameData.items[s.itemId];
            const canBuy = this.state.player.gold >= s.price;
            html += `
                <div class="skill-list-item" style="margin-bottom:10px;opacity:${canBuy ? 1 : 0.6};">
                    <div class="skill-list-name">${item.icon} ${item.name} <span style="color:var(--warning);">${s.price}金</span></div>
                    <div class="skill-list-desc">${item.desc}</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" ${canBuy ? '' : 'disabled'} onclick="Game.buyFromShop('${s.itemId}')">${canBuy ? '购买' : '金币不足'}</button>
                </div>
            `;
        });
        return html;
    },

    renderMallPanelHtml: function() {
        let html = '<p style="margin-bottom:12px;font-size:13px;">幻境神话商城：金币兑换各类物资</p>';
        GameData.mallItems.forEach(m => {
            const canBuy = this.state.player.gold >= m.price;
            html += `
                <div class="skill-list-item" style="margin-bottom:10px;opacity:${canBuy ? 1 : 0.6};">
                    <div class="skill-list-name">${m.icon} ${m.name} <span style="color:var(--warning);">${m.price}金</span></div>
                    <div class="skill-list-desc">${m.desc}</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" ${canBuy ? '' : 'disabled'} onclick="Game.buyMallItem('${m.id}')">${canBuy ? '兑换' : '金币不足'}</button>
                </div>
            `;
        });
        return html;
    },

    // ==================== v3.6.0 主角装备管理（武器/防具/饰品槽） ====================
    renderEquipShort: function() {
        const eq = this.state.player.equipment;
        const slotNames = { weapon: '武器', armor: '防具', accessory: '饰品' };
        return Object.keys(slotNames).map(s => {
            const id = eq[s];
            return id && GameData.items[id] ? `${GameData.items[id].icon}${GameData.items[id].name}` : `${slotNames[s]}:無`;
        }).join(' · ');
    },
    renderEquipPanelHtml: function() {
        const p = this.state.player;
        const eq = p.equipment;
        const slotNames = { weapon: '武器', armor: '防具', accessory: '饰品' };
        let html = '<p style="margin-bottom:12px;font-size:13px;">當前裝備（點擊背包中的裝備也可直接穿戴/卸下）：</p>';
        Object.keys(slotNames).forEach(s => {
            const id = eq[s];
            const it = id && GameData.items[id];
            html += `
                <div class="skill-list-item" style="margin-bottom:10px;${it ? 'border-left-color:var(--warning);' : ''}">
                    <div class="skill-list-name">${it ? it.icon + ' ' + it.name : slotNames[s] + '：空'} <span style="color:var(--text-dim);font-size:11px;">${slotNames[s]}</span></div>
                    <div class="skill-list-desc">${it ? it.desc : '尚未裝備'}</div>
                    ${it ? `<button class="btn btn-danger" style="margin-top:6px;width:100%;" onclick="Game.equipItem('${id}')">卸下 ${it.name}</button>` : ''}
                </div>
            `;
        });
        // 背包中可装备的物品列表
        const bagEquips = Object.keys(p.inventory).filter(id => GameData.items[id] && GameData.items[id].type === 'equipment' && p.inventory[id] > 0);
        if (bagEquips.length > 0) {
            html += '<h4 style="margin:14px 0 8px;color:var(--primary);">🎒 背包裝備</h4>';
            bagEquips.forEach(id => {
                const it = GameData.items[id];
                const equipped = eq[it.slot] === id;
                html += `
                    <div class="skill-list-item" style="margin-bottom:8px;${equipped ? 'opacity:0.7;' : ''}">
                        <div class="skill-list-name">${it.icon} ${it.name} <span style="color:var(--text-dim);font-size:11px;">x${p.inventory[id]}</span></div>
                        <div class="skill-list-desc">${it.desc}</div>
                        <button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.equipItem('${id}')">${equipped ? '已裝備（點擊卸下）' : '裝備'}</button>
                    </div>
                `;
            });
        } else {
            html += '<div class="skill-list-desc" style="margin-top:8px;">背包中沒有可裝備的物品——向商人購買或由鍛造師製作吧！</div>';
        }
        return html;
    },

    // ==================== v3.6.0 金币属性强化（大量金币购买永久加成，可叠加） ====================
    renderGoldUpgradeHtml: function() {
        const p = this.state.player;
        p.permaBuffs = p.permaBuffs || { atk: 0, def: 0, hp: 0, gold: 0 };
        let html = '<p style="margin-bottom:12px;font-size:13px;">用大量金币购买<b>永久属性加成</b>，可无限叠加（价格递增）：</p>';
        GameData.goldUpgrades.forEach(u => {
            const cur = p.permaBuffs[u.stat] || 0;
            const bought = Math.floor(cur / u.add);
            const cost = GameData.goldUpgradeCost(u, bought);
            const canBuy = p.gold >= cost;
            const disp = u.stat === 'gold' ? `+${Math.floor(cur * 100)}%` : `+${cur}`;
            html += `
                <div class="skill-list-item" style="margin-bottom:8px;${canBuy ? 'border-left-color:var(--success);' : ''}">
                    <div class="skill-list-name">${u.icon} ${u.name} <span style="color:var(--warning);font-size:11px;">${cost.toLocaleString()}金</span></div>
                    <div class="skill-list-desc">${u.desc} · 已擁有 ${disp}</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.buyGoldUpgrade('${u.id}')" ${canBuy ? '' : 'disabled'}>${canBuy ? '購買' : '金币不足'}</button>
                </div>
            `;
        });
        html += '<p style="margin-top:8px;font-size:12px;color:var(--text-dim);">每次購買價格 ×1.6，加成永久保留，可無限疊加。</p>';
        return html;
    },
    buyGoldUpgrade: function(upId) {
        const p = this.state.player;
        p.permaBuffs = p.permaBuffs || { atk: 0, def: 0, hp: 0, gold: 0 };
        const u = GameData.goldUpgrades.find(x => x.id === upId);
        if (!u) return;
        const cur = p.permaBuffs[u.stat] || 0;
        const bought = Math.floor(cur / u.add);
        const cost = GameData.goldUpgradeCost(u, bought);
        if (p.gold < cost) { this.showToast('金币不足'); return; }
        p.gold -= cost;
        p.permaBuffs[u.stat] = cur + u.add;
        const disp = u.stat === 'gold' ? `+${Math.floor(u.add * 100)}%` : `+${u.add}`;
        this.addBattleLog(`💪 購買了「${u.name}」${disp}（消耗 ${cost.toLocaleString()} 金）！`, 'log-gold');
        this.showToast(`獲得 ${u.name} ${disp}`);
        this.updatePlayerUI();
        this.openMenu('goldUpgrade');
    },

    // ==================== 公会 / 商店 / 商城系统 ====================
    joinGuild: function(guildId) {
        const gd = GameData.guilds.find(x => x.id === guildId);
        if (!gd || this.state.guild) return;
        this.state.guild = { id: gd.id, name: gd.name, level: 1, contribution: 0 };
        this.addBattleLog(`你加入了 ${gd.icon} ${gd.name} 公会！`, 'log-system');
        this.showToast(`已加入 ${gd.icon} ${gd.name}`);
        this.openMenu('guild');
    },

    guildDonate: function() {
        const g = this.state.guild;
        if (!g) return;
        // 取背包中前3种材料各1件捐赠
        const mats = Object.keys(this.state.player.inventory).filter(id => GameData.items[id] && GameData.items[id].type === 'material');
        if (mats.length === 0) {
            this.showToast('背包中没有材料可捐赠');
            return;
        }
        const donate = mats.slice(0, 3);
        donate.forEach(id => this.removeItem(id, 1));
        g.contribution += 20;
        const names = donate.map(id => GameData.items[id].name).join('、');
        this.addLifeLog(`向公会捐赠了 ${names}，贡献 +20`, 'log-craft');
        const need = GameData.guildContributionNeed(g.level);
        if (g.contribution >= need) {
            g.contribution -= need;
            g.level++;
            this.addLifeLog(`公会升级！Lv.${g.level}，效果增强`, 'log-gold');
            this.showToast(`公会升级！Lv.${g.level}，效果增强`);
        }
        this.openMenu('guild');
        this.updatePlayerUI();
    },

    buyFromShop: function(itemId) {
        const s = GameData.shopItems.find(x => x.itemId === itemId);
        const item = GameData.items[itemId];
        if (!s || !item) return;
        if (this.state.player.gold < s.price) {
            this.showToast('金币不足');
            return;
        }
        this.state.player.gold -= s.price;
        this.addItem(itemId, 1);
        this.addLifeLog(`从商人处购买了 ${item.icon} ${item.name}`, 'log-craft');
        this.showToast(`购买了 ${item.name}`);
        this.updatePlayerUI();
        this.openMenu('shop');
    },

    buyMallItem: function(mallId) {
        const m = GameData.mallItems.find(x => x.id === mallId);
        if (!m) return;
        if (this.state.player.gold < m.price) {
            this.showToast('金币不足');
            return;
        }
        this.state.player.gold -= m.price;
        const p = this.state.player;
        switch (mallId) {
            case 'battle_exp_scroll':
                this.gainBattleExp(50);
                this.showToast('获得 50 战斗经验');
                break;
            case 'life_exp_scroll':
                this.gainLifeExp(50);
                this.showToast('获得 50 生活经验');
                break;
            case 'gold_pouch':
                p.gold += 100;
                this.showToast('获得 100 金币');
                break;
            case 'full_pack':
                p.hp = this.getPlayerMaxHp();
                p.mp = this.getPlayerMaxMp();
                this.showToast('生命与法力已恢复');
                break;
            case 'mystery_box':
                this.openChest();
                break;
            default:
                // v3.6.0：商城直购装备
                if (m.itemId && GameData.items[m.itemId]) {
                    this.addItem(m.itemId, 1);
                    this.addLifeLog(`从商城购买了 ${GameData.items[m.itemId].icon} ${GameData.items[m.itemId].name}`, 'log-gold');
                    this.showToast(`获得 ${GameData.items[m.itemId].name}`);
                }
                break;
        }
        this.updatePlayerUI();
        this.openMenu('mall');
    },

    openChest: function() {
        // 神秘宝箱随机掉落
        const drops = GameData.mysteryBoxDrops;
        const roll = Math.random();
        let cumulative = 0, picked = null;
        for (const d of drops) {
            cumulative += d.chance;
            if (roll < cumulative) { picked = d; break; }
        }
        if (!picked) picked = drops[0];
        this.addItem(picked.itemId, 1);
        const item = GameData.items[picked.itemId];
        this.addLifeLog(`神秘宝箱开出了 ${item.icon} ${item.name}！`, 'log-gold');
        this.showModal('神秘宝箱', `<div style="text-align:center;padding:15px;"><div style="font-size:42px;margin-bottom:10px;">${item.icon}</div><p>恭喜！开出了 <b>${item.name}</b>！</p></div>`, [
            { text: '收下', class: 'btn-primary', action: () => this.closeModal() }
        ]);
    },

    // ==================== 公会建设 ====================
    guildBuild: function() {
        const g = this.state.guild;
        if (!g) { this.showToast('请先加入公会'); return; }
        const cost = 300 * g.level;
        if (this.state.player.gold < cost) {
            this.showToast(`建设需要 ${cost} 金币`);
            return;
        }
        this.state.player.gold -= cost;
        g.level++;
        this.addBattleLog(`🏗️ 公会建设完成！${GameData.guilds.find(x => x.id === g.id).name} 升到 Lv.${g.level}，效果增强！`, 'log-gold');
        this.showToast(`公会建设完成！Lv.${g.level}`);
        this.updatePlayerUI();
        const panel = document.getElementById('guild-content');
        if (panel) panel.innerHTML = this.renderGuildPanelHtml();
    },

    // ==================== 拍卖行系统 ====================
    refreshAuction: function() {
        // 从物品库随机选 5 件作为拍卖品，价格在市场价 ±波动
        const pool = Object.values(GameData.items).filter(it => it.type === 'material' || it.type === 'equipment' || it.type === 'consumable');
        const items = [];
        const shuffled = pool.slice().sort(() => Math.random() - 0.5);
        for (let i = 0; i < 5 && i < shuffled.length; i++) {
            const it = shuffled[i];
            // 价格波动：0.6 ~ 2.2 倍（偶尔出现低价捡漏）
            const rate = Math.random() < 0.25 ? 0.6 + Math.random() * 0.3 : 1.2 + Math.random() * 1.0;
            const price = Math.max(3, Math.floor(it.value * rate));
            items.push({ itemId: it.id, price: price, bargain: rate < 1 });
        }
        this.state.auction = { items: items, refreshedAt: Date.now() };
    },

    renderAuctionPanelHtml: function() {
        // 超过120秒自动刷新
        if (!this.state.auction || (Date.now() - this.state.auction.refreshedAt) > 120000) {
            this.refreshAuction();
        }
        let html = '<p style="margin-bottom:12px;font-size:13px;">秋叶原拍卖行：价格随市场波动，偶尔有低价捡漏！</p>';
        this.state.auction.items.forEach(it => {
            const item = GameData.items[it.itemId];
            const canBuy = this.state.player.gold >= it.price;
            const tag = it.bargain ? '<span style="color:var(--success);font-size:11px;">🔥捡漏价</span>' : '';
            html += `
                <div class="skill-list-item" style="margin-bottom:10px;opacity:${canBuy ? 1 : 0.6};">
                    <div class="skill-list-name">${item.icon} ${item.name} ${tag} <span style="color:var(--warning);">${it.price}金</span></div>
                    <div class="skill-list-desc">${item.desc}</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" ${canBuy ? '' : 'disabled'} onclick="Game.auctionBuy('${it.itemId}','${it.price}')">${canBuy ? '竞拍买入' : '金币不足'}</button>
                </div>
            `;
        });
        html += `
            <div style="display:flex;gap:8px;margin-top:6px;">
                <button class="btn btn-action" style="flex:1;" onclick="Game.refreshAuction()">🔄 刷新拍卖品</button>
                <button class="btn btn-primary" style="flex:1;" onclick="Game.openSellMenu()">📤 寄售我的物品</button>
            </div>
            <p style="margin-top:8px;font-size:12px;color:var(--text-dim);">寄售：将背包物品按市场价1.5倍立即卖出，赚取金币。</p>
        `;
        return html;
    },

    auctionBuy: function(itemId, price) {
        price = parseInt(price);
        const item = GameData.items[itemId];
        if (!item) return;
        if (this.state.player.gold < price) { this.showToast('金币不足'); return; }
        this.state.player.gold -= price;
        this.addItem(itemId, 1);
        this.addLifeLog(`在拍卖行买下了 ${item.icon} ${item.name}（${price}金）`, 'log-craft');
        this.showToast(`竞拍成功：${item.name}`);
        this.updatePlayerUI();
        const panel = document.getElementById('menu-content');
        if (panel) this.openMenu('auction');
    },

    openSellMenu: function() {
        const sellable = Object.keys(this.state.player.inventory).filter(id => {
            const it = GameData.items[id];
            return it && it.type !== 'consumable' ? true : false;
        }).filter(id => GameData.items[id]);
        if (sellable.length === 0) {
            this.showToast('背包中没有可寄售的物品（药水等消耗品除外）');
            return;
        }
        let html = '<p style="margin-bottom:12px;font-size:13px;">选择要寄售的物品（市场价1.5倍立即卖出）：</p>';
        sellable.forEach(id => {
            const it = GameData.items[id];
            const price = Math.max(1, Math.floor(it.value * 1.5));
            const count = this.state.player.inventory[id];
            html += `
                <div class="skill-list-item" style="margin-bottom:8px;">
                    <div class="skill-list-name">${it.icon} ${it.name} x${count} <span style="color:var(--warning);">→ ${price}金/个</span></div>
                    <div class="skill-list-desc">${it.desc}</div>
                    <button class="btn btn-action" style="margin-top:6px;width:100%;" onclick="Game.doSellItem('${id}')">寄售 1 个</button>
                </div>
            `;
        });
        this.showModal('寄售物品', html, [{ text: '关闭', class: 'btn-secondary', action: () => this.closeModal() }]);
    },

    doSellItem: function(itemId) {
        const it = GameData.items[itemId];
        const count = this.state.player.inventory[itemId];
        if (!it || !count) return;
        this.removeItem(itemId, 1);
        const price = Math.max(1, Math.floor(it.value * 1.5));
        this.state.player.gold += price;
        this.addLifeLog(`寄售了 ${it.icon} ${it.name}，获得 ${price} 金币`, 'log-gold');
        this.showToast(`寄售成功 +${price} 金币`);
        this.updatePlayerUI();
        this.closeModal();
        const panel = document.getElementById('menu-content');
        if (panel) this.openMenu('auction');
    },

    // ==================== 挂机（放置）系统 ====================
    initIdle: function() {
        const cfg = GameData.idle;
        this.state.idle = { active:false, battleT:0, gatherT:0, eventT:0, kills:0, gathers:0, events:0, seconds:0, revives:cfg.revives, history:[] };
        clearInterval(this._idleIv);
        this._idleIv = setInterval(() => this.idleLoop(), 1000);
        this.updateIdleUI();
    },

    toggleIdle: function() {
        const idl = this.state.idle;
        if (!idl || !this.state.started) return;
        idl.active = !idl.active;
        idl.revives = GameData.idle.revives;
        this.updateIdleUI();
        this.showToast(idl.active ? '挂机已开启：勇者自动战斗与采集（后台也会继续）' : '已停止挂机');
    },

    idleLoop: function() {
        const idl = this.state.idle, cfg = GameData.idle;
        if (!idl || !idl.active || !this.state.started) return;
        idl.seconds++; this.state.lastSeen = Date.now(); idl.battleT++; idl.gatherT++; idl.eventT++;
        if (idl.battleT >= cfg.battleSec) { idl.battleT = 0; this.idleBattle(); }
        if (idl.gatherT >= cfg.gatherSec) { idl.gatherT = 0; this.idleGather(); }
        if (idl.eventT >= cfg.eventSec) { idl.eventT = 0; this.randomEvent(); }
        // v3.4.0：挂机时远征战世界BOSS（每10秒一次，家人也参与）
        idl.bossT = (idl.bossT || 0) + 1;
        if (idl.bossT >= 10) { idl.bossT = 0; this.idleBossAttack(); }
        // v2.5.0：孕期随挂机时间推进（v3.5.0：多位妻子同时怀孕，逐位推进）
        const pgs = this.state.pregnancies || [];
        pgs.forEach(pg => {
            pg.sec++;
            if (pg.sec >= pg.need) {
                this.addBattleLog(`🤰 ${pg.wifeName} 孕期結束，孩子要出生了！`, 'log-gold');
                this.giveBirth(pg.wifeId);
            }
        });
        // v3.1.0：成年女儿的孕期随挂机时间推进（v3.5.0：多位女儿同时孕育孙辈）
        const cpgs = this.state.childPregnancies || [];
        cpgs.forEach(cpg => {
            cpg.sec++;
            if (cpg.sec >= cpg.need) {
                this.addBattleLog('🤰 孫輩即將出生！', 'log-gold');
                this.childGiveBirth(cpg.childIdx);
            }
        });
        // v3.5.0：家人生活职业自动生产（每30秒）
        this.idleFamilyCraft();
        this.updateIdleUI();
    },

    // v3.4.0：挂机远征队攻击世界BOSS（玩家+参战家人）
    idleBossAttack: function() {
        this.initWorldBoss();
        const wb = this.state.worldBoss;
        if (wb.respawnAt && Date.now() < wb.respawnAt) return;
        const wbd = GameData.worldBosses[wb.idx];
        if (!wbd) return;
        let dmg = Math.floor(this.getPlayerAtk() * 0.8);
        // v3.6.0：挂机BOSS也吃元素攻击（克制2倍/抵抗0.5倍）
        const er = this.calcElemDamage(this.playerElemMap());
        if (er.total > 0) {
            dmg += Math.floor(er.total * 0.8);
            this.addBattleLog(`✨ 元素攻擊：${er.parts.filter(p => p.dmg > 0).map(p => `${GameData.elems[p.el].icon}${p.dmg}`).join(' ')}`, 'log-info');
        }
        // 家人参与
        (this.state.partners || []).forEach((pt, i) => {
            if (pt.married && pt.hp > 0 && this.familyEnabled('partner', i) !== false) {
                const pd = GameData.partners.find(x => x.id === pt.id);
                dmg += Math.floor((this.getPlayerAtk() + (this.familyEquipStats(pt).atk)) * pd.atkRate * GameData.partnerSkillPower(pt.level) * 0.5);
            }
        });
        (this.state.children || []).forEach((ch, i) => {
            if (ch.stage === 'child' && ch.hp > 0 && this.familyEnabled('child', i) !== false) {
                dmg += Math.floor((this.getPlayerAtk() + (this.familyEquipStats(ch).atk)) * GameData.childAtkRate(ch.level) * 0.5);
                // v3.4.0：見習鐵匠額外15%傷害
                if ((ch.lifeSkills || []).includes(2)) dmg += Math.floor(this.getPlayerAtk() * 0.15);
            }
        });
        this.bossDamage(dmg);
    },

    idleBattle: function() {
        const p = this.state.player, idl = this.state.idle;
        const zoneMonsters = this.getCurrentZoneMonsters();
        const pool = zoneMonsters.filter(m => m.level <= p.battleLevel + 3 && m.level >= Math.max(1, p.battleLevel - 1));
        if (!pool.length) return;
        const m = pool[Math.floor(Math.random() * pool.length)];
        let mhp = m.hp, php = this.getPlayerMaxHp(), win = false, rounds = 0;
        const myAtk = this.getPlayerAtk(), myDef = this.getPlayerDef();
        // v3.6.0：全员一起战斗（所有参战妻子/女儿每回合必攻击，不再概率触发）
        const wives = (this.state.partners || []).map((pt, i) => {
            if (!pt.married) return null;
            const pd = GameData.partners.find(x => x.id === pt.id);
            return { i, name: pd.name, skill: pd.skillName, atkRate: pd.atkRate, power: GameData.partnerSkillPower(pt.level) };
        }).filter(Boolean);
        // 所有儿童期女儿挂机并肩作战
        const kids = (this.state.children || []).filter(c => c.stage === 'child');
        while (mhp > 0 && php > 0 && rounds < 20) {
            mhp -= Math.max(1, myAtk - Math.floor(m.def * 0.5));
            // 妻子们独立攻击（参战且未昏倒）
            wives.forEach(w => {
                const pt = this.state.partners[w.i];
                if (pt.hp > 0 && this.familyEnabled('partner', w.i) !== false) {
                    mhp -= Math.max(1, Math.floor((myAtk + (this.familyEquipStats(pt).atk) + ((pt.attrs && pt.attrs.atk || 0) * GameData.attrs.atk.perPoint)) * w.atkRate * w.power));
                }
            });
            // 女儿们独立攻击
            kids.forEach((k, ki) => {
                const ci = this.state.children.indexOf(k);
                if (k.hp > 0 && this.familyEnabled('child', ci) !== false) {
                    let rate = GameData.childAtkRate(k.level);
                    if (k.level >= 10 && Math.random() < 0.4) rate = rate * 2.5;
                    else if (k.level >= 1 && Math.random() < 0.3) rate = rate * 2;
                    mhp -= Math.max(1, Math.floor((myAtk + (this.familyEquipStats(k).atk)) * rate));
                }
            });
            if (mhp <= 0) { win = true; break; }
            php -= Math.max(1, m.atk - Math.floor(myDef * 0.5)); rounds++;
            if (php < this.getPlayerMaxHp() * 0.3 && p.inventory.hp_potion > 0) { p.inventory.hp_potion--; php = this.getPlayerMaxHp(); }
        }
        if (win) {
            idl.kills++;
            if (wives.length > 0) {
                const w = wives[Math.floor(Math.random() * wives.length)];
                this.addBattleLog(`💕 掛機中 ${w.name} 使用「${w.skill}」並肩作戰！`, 'log-heal');
            }
            if (kids.length > 0) {
                this.gainChildExp(Math.max(3, Math.floor(m.exp * 0.5)));
            }
            // v3.0.0：挂机中妻子也获得战斗经验成长
            if (wives.length > 0) this.gainPartnerExp(Math.max(2, Math.floor(m.exp * 0.3)));
            // v3.0.0：挂机中家人缓慢恢复HP
            this.recoverFamily(0.05);
            p.gold += Math.floor(m.gold * this.getGoldBonus());
            this.gainBattleExp(m.exp);
            m.drops.forEach(d => { if (Math.random() < d.chance + this.getDropRateBonus()) this.addItem(d.itemId, 1); });
            p.hp = Math.max(1, Math.min(php, this.getPlayerMaxHp()));
            p.mp = this.getPlayerMaxMp();
            this.updatePlayerUI();
        } else {
            idl.revives--;
            p.gold = Math.max(0, Math.floor(p.gold * 0.9));
            p.hp = this.getPlayerMaxHp();
            p.mp = this.getPlayerMaxMp();
            this.addBattleLog('挂机中战败，失去10%金币并复活继续', 'log-system');
            if (idl.revives <= 0) {
                idl.active = false;
                this.addBattleLog('挂机已暂停（连续战败）', 'log-system');
                this.showToast('挂机连续战败，已暂停');
            }
        }
        this.updatePlayerUI();
        this.updateIdleUI();
    },

    idleGather: function() {
        const p = this.state.player, lClass = GameData.lifeClasses[p.lifeClass], idl = this.state.idle;
        if (!lClass.drops || !lClass.drops.length) return;
        let d = lClass.drops[Math.floor(Math.random() * lClass.drops.length)];
        if (p.lifeLevel >= 5 && Math.random() < 0.2) {
            const better = lClass.drops.filter(x => x.exp > d.exp);
            if (better.length) d = better[Math.floor(Math.random() * better.length)];
        }
        this.addItem(d.itemId, 1);
        this.gainLifeExp(d.exp);
        idl.gathers++;
        // v3.0.0：儿童期女儿们帮忙采集（採集幫手）
        const kids = (this.state.children || []).filter(c => c.stage === 'child');
        const helperKid = kids.find(c => (c.lifeSkills || [0]).includes(0));
        if (helperKid && Math.random() < 0.3) {
            const extra = lClass.drops[Math.floor(Math.random() * lClass.drops.length)];
            this.addItem(extra.itemId, 1);
            this.addBattleLog(`🧺 掛機中 ${helperKid.name}（採集幫手）幫你採到了 ${GameData.items[extra.itemId].icon}${GameData.items[extra.itemId].name}！`, 'log-info');
        }
        // v3.4.0：小小廚師——為家人恢復少量生命
        (this.state.children || []).forEach(ch => {
            if (ch.stage === 'child' && (ch.lifeSkills || []).includes(1) && ch.hp != null && ch.hp > 0 && ch.hp < ch.maxHp) {
                ch.hp = Math.min(ch.maxHp, ch.hp + Math.max(5, Math.floor(ch.maxHp * 0.05)));
            }
        });
        // v3.4.0：藥草助手——掉落率提升
        if (kids.some(c => (c.lifeSkills || []).includes(3)) && Math.random() < 0.05) {
            const lucky = lClass.drops[Math.floor(Math.random() * lClass.drops.length)];
            this.addItem(lucky.itemId, 1);
            this.addBattleLog(`🌿 藥草助手幫助下，你額外獲得了 ${GameData.items[lucky.itemId].icon}${GameData.items[lucky.itemId].name}！`, 'log-info');
        }
        this.updatePlayerUI();
    },

    updateIdleUI: function() {
        const idl = this.state.idle;
        const stateEl = document.getElementById('idle-state');
        const statEl = document.getElementById('idle-stat');
        const btn = document.getElementById('btn-idle');
        if (!idl || !stateEl || !btn) return;
        stateEl.textContent = idl.active ? '🟢 挂机中' : '⚪ 未挂机';
        stateEl.style.color = idl.active ? '#7CFC00' : '#aaa';
        btn.textContent = idl.active ? '⏸ 停止挂机' : '▶️ 开始挂机';
        btn.classList.toggle('on', idl.active);
        const mm = String(Math.floor(idl.seconds / 60)).padStart(2, '0');
        const ss = String(idl.seconds % 60).padStart(2, '0');
        statEl.textContent = `击杀 ${idl.kills} · 采集 ${idl.gathers} · 事件 ${idl.events} · ${mm}:${ss}`;
    },

    // v3.5.0：家人生活职业自动生产（挂机时，素材从主角背包自动扣除）
    idleFamilyCraft: function() {
        const idl = this.state.idle;
        if (!idl || !idl.active || !this.state.started) return;
        idl.familyCraftT = (idl.familyCraftT || 0) + 1;
        if (idl.familyCraftT < 30) return;
        idl.familyCraftT = 0;
        const makers = [];
        (this.state.partners || []).forEach((pt, i) => { if (pt.married) makers.push({ type: 'partner', i, t: pt }); });
        (this.state.children || []).forEach((ch, i) => { if (ch.stage === 'child') makers.push({ type: 'child', i, t: ch }); });
        if (makers.length === 0) return;
        let produced = 0;
        makers.forEach(mk => {
            const t = mk.t;
            if (this.familyEnabled(mk.type, mk.i) === false) return; // v3.7.1：停工的家人不生产
            const cls = GameData.lifeClasses[t.lifeClass || 'tracker'];
            const recipes = (cls && cls.recipes) || [];
            if (recipes.length === 0) return;
            // 只从材料足够的配方里随机选（素材自动从主角背包扣除）
            const craftable = recipes.filter(r => r.materials.every(m => (this.state.player.inventory[m.itemId] || 0) >= m.count));
            if (craftable.length === 0) return;
            const r = craftable[Math.floor(Math.random() * craftable.length)];
            r.materials.forEach(m => this.removeItem(m.itemId, m.count));
            const rid = (r.result && r.result.itemId) || r.itemId;
            const item = GameData.items[rid];
            const who = mk.type === 'partner' ? ((GameData.partners.find(x => x.id === t.id) || {}).name || '妻子') : t.name;
            if (item && item.type === 'equipment') {
                t.equipment = t.equipment || [];
                t.equipment.push(rid);
                this.addBattleLog(`🛠️ ${who} 自動生產了 ${r.icon}${r.name}，已放入TA的裝備欄！`, 'log-craft');
            } else {
                this.addItem(rid, 1);
                this.addBattleLog(`🧺 ${who} 自動生產了 ${r.icon}${r.name}，放入你的背包！`, 'log-craft');
            }
            produced++;
        });
        if (produced > 0) this.updatePlayerUI();
    },

    // ==================== 随机事件（游戏随机性，无需联网） ====================
    randomEvent: function() {
        const idl = this.state.idle; if (!idl) return;
        idl.events++;
        if (typeof Sfx !== 'undefined') Sfx.event();
        const ev = GameData.randomEvents[Math.floor(Math.random() * GameData.randomEvents.length)];
        this.applyRandomEvent(ev);
        idl.history.unshift({ icon: ev.icon || '🎲', text: ev.text });
        if (idl.history.length > 15) idl.history.pop();
        const banner = document.getElementById('event-banner');
        if (banner) {
            banner.style.display = 'flex';
            banner.innerHTML = `<div class="ev-icon">${ev.icon || '🎲'}</div><div class="ev-text">${ev.text}</div>`;
            setTimeout(() => { banner.style.display = 'none'; }, 6000);
        }
        this.updateIdleUI();
    },

    applyRandomEvent: function(ev) {
        const p = this.state.player;
        const r = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
        switch (ev.kind) {
            case 'find': {
                const it = ev.item && GameData.items[ev.item];
                if (it) { this.addItem(ev.item, 1); this.addBattleLog(`🎲 ${ev.text}（获得 ${it.icon}${it.name}）`, 'log-info'); }
                else { const g = Math.floor(r(8, 25) * this.getGoldBonus()); p.gold += g; this.addBattleLog(`🎲 ${ev.text}（+${g}金币）`, 'log-gold'); }
                break;
            }
            case 'challenge': {
                this.addBattleLog('🎲 随机事件：遭遇战！', 'log-system');
                this.spawnEnemy();
                break;
            }
            case 'heal': {
                // 恢复生命/法力
                if (ev.hp) {
                    const max = this.getPlayerMaxHp();
                    const heal = ev.hp === 'full' ? max - p.hp : Math.min(r(ev.hp[0], ev.hp[1]), max - p.hp);
                    p.hp = Math.min(max, p.hp + heal);
                    this.addBattleLog(`🎲 ${ev.text}（+${heal}生命）`, 'log-heal');
                }
                if (ev.mp) {
                    const maxMp = this.getPlayerMaxMp();
                    const healMp = ev.mp === 'full' ? maxMp - p.mp : Math.min(r(ev.mp[0], ev.mp[1]), maxMp - p.mp);
                    p.mp = Math.min(maxMp, p.mp + healMp);
                    this.addBattleLog(`🎲 ${ev.text}（+${healMp}法力）`, 'log-heal');
                }
                break;
            }
            case 'buff': {
                // 临时属性增益
                this.state.buffs.push({ type: ev.buffType, value: ev.value, duration: ev.sec });
                const name = ev.buffType === 'atk' ? '攻击力' : '防御力';
                this.addBattleLog(`🎲 ${ev.text}（${name} +${Math.floor(ev.value * 100)}%，持续${ev.sec}秒）`, 'log-info');
                break;
            }
            case 'bad': {
                const lose = Math.floor(p.gold * 0.03) + 1;
                p.gold = Math.max(0, p.gold - lose);
                this.addBattleLog(`🎲 ${ev.text}（-${lose}金币）`, 'log-system');
                break;
            }
            default: {
                // 支持 exp / lexp / gold 三种奖励
                if (ev.lexp) {
                    const e = r(ev.lexp[0], ev.lexp[1]);
                    this.gainLifeExp(e);
                    this.addBattleLog(`🎲 ${ev.text}（+${e}生活经验）`, 'log-gold');
                } else if (ev.gold) {
                    const g = Math.floor(r(ev.gold[0], ev.gold[1]) * this.getGoldBonus());
                    p.gold += g;
                    this.addBattleLog(`🎲 ${ev.text}（+${g}金币）`, 'log-gold');
                } else {
                    const e = r(15, 40);
                    this.gainBattleExp(e);
                    this.addBattleLog(`🎲 ${ev.text}（+${e}经验）`, 'log-gold');
                }
            }
        }
        this.updatePlayerUI();
    },

    // ==================== 离线收益（关闭后后台自动运行） ====================
    resolveOffline: function() {
        const now = Date.now(), last = this.state.lastSeen || now;
        const sec = Math.max(0, (now - last) / 1000);
        if (sec < GameData.idle.offlineMinSec) return;
        const eff = Math.min(sec, GameData.idle.offlineCapSec), cfg = GameData.idle, p = this.state.player;
        const kills = Math.floor(eff / cfg.battleSec), gathers = Math.floor(eff / cfg.gatherSec);
        if (kills <= 0 && gathers <= 0) return;
        const zoneMonsters = this.getCurrentZoneMonsters();
        const pool = zoneMonsters.filter(m => m.level <= p.battleLevel && m.level >= Math.max(1, p.battleLevel - 1));
        const av = pool.length ? pool[Math.floor(pool.length / 2)] : GameData.monsters[0];
        let exp = 0, gold = 0, lexp = 0, mats = 0, dropN = 0;
        for (let i = 0; i < kills; i++) {
            exp += Math.max(1, Math.floor(av.exp * (0.7 + Math.random() * 0.6)));
            gold += Math.max(1, Math.floor(av.gold * 0.8));
        }
        this.gainBattleExp(exp);
        const lClass = GameData.lifeClasses[p.lifeClass], drops = lClass.drops || [], mtab = {};
        if (drops.length) {
            for (let i = 0; i < gathers; i++) {
                const d = drops[Math.floor(Math.random() * drops.length)];
                mtab[d.itemId] = (mtab[d.itemId] || 0) + 1;
                lexp += d.exp;
            }
            Object.keys(mtab).forEach(id => { this.addItem(id, mtab[id]); mats++; dropN += mtab[id]; });
            this.gainLifeExp(lexp);
        }
        p.gold += Math.floor(gold * this.getGoldBonus());
        this.updatePlayerUI();
        const min = Math.floor(eff / 60);
        let h = `<p style="font-size:14px;margin-bottom:12px">你离开了 <b>${min}</b> 分钟，勇者在后台一直挂机冒险：</p>
            <div class="stat-row" style="justify-content:space-between"><span>⚔️ 自动战斗</span><span>击杀${kills} · +${exp}经验 +${gold}金</span></div>
            <div class="stat-row" style="justify-content:space-between"><span>🌿 自动采集</span><span>采集${dropN}次 · +${lexp}生活经验</span></div>`;
        if (mats) h += `<div class="stat-row" style="justify-content:space-between"><span>🎒 获得材料</span><span>${mats}种</span></div>`;
        this.showModal('离线收益（后台挂机）', h, [
            { text: '收下收益', class: 'btn-primary', action: () => { this.closeModal(); this.updateIdleUI(); } }
        ]);
        this.state.lastSeen = now;
    },

    // ==================== 存档系统 ====================
    // v3.6.1：构建存档数据（供保存/退出前保存共用）
    buildSaveData: function() {
        this.state.lastSeen = Date.now();
        return {
            player: this.state.player,
            battleClass: this.state.battleClass,
            lifeClass: this.state.lifeClass,
            idle: this.state.idle,
            zoneId: this.state.zoneId,
            guild: this.state.guild,
            partners: this.state.partners,
            partnerFocus: this.state.partnerFocus,
            children: this.state.children,
            pregnancies: this.state.pregnancies,
            pregnancy: null,
            childPregnancies: this.state.childPregnancies,
            childPregnancy: null,
            worldBoss: this.state.worldBoss,
            lastSeen: this.state.lastSeen,
            savedAt: Date.now()
        };
    },

    saveGame: function(silent) {
        try {
            const data = this.buildSaveData();
            localStorage.setItem('starHorizonSave', JSON.stringify(data));
            if (!silent) this.showToast('游戏已保存');
        } catch (e) {
            console.error('保存失败', e);
            if (!silent) this.showToast('⚠️ 存档空间不足，请清理后重试');
        }
    },

    // ==================== 弹窗和提示 ====================
    showModal: function(title, body, buttons) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = body;

        const footer = document.getElementById('modal-footer');
        footer.innerHTML = '';
        buttons.forEach(btn => {
            const button = document.createElement('button');
            button.className = 'btn ' + (btn.class || 'btn-primary');
            button.textContent = btn.text;
            button.addEventListener('click', btn.action);
            footer.appendChild(button);
        });

        document.getElementById('modal-overlay').classList.add('active');
    },

    closeModal: function() {
        document.getElementById('modal-overlay').classList.remove('active');
    },

    showToast: function(text) {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = text;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 2500);
    }
};

// 启动游戏
document.addEventListener('deviceready', () => Game.init(), false);
// 浏览器环境兼容
if (!window.cordova) {
    document.addEventListener('DOMContentLoaded', () => Game.init());
}
