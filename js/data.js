// ============================================================
// 星之地平线 - 游戏数据定义
// 世界观取材自《记录的地平线》（幻境神话 Elder Tale）
// 包含：战斗职业、生活职业、技能、物品、怪物、区域、配方、随机事件
// ============================================================

const GameData = {

    // ==================== 探索区域（类GBA多区域地图） ====================
    // 每个区域有专属怪物，达到等级后可解锁
    zones: [
        { id: 'herb_garden', name: '碎石之藥草園', icon: '🌿', minLevel: 1, monsters: ['man_eater', 'thorn_weasel'] },
        { id: 'plain',       name: '大地平原',     icon: '🌾', minLevel: 2, monsters: ['goblin', 'goblin_warrior'] },
        { id: 'cave',        name: '白骨洞窟',     icon: '🦴', minLevel: 4, monsters: ['skeleton', 'dark_mage'] },
        { id: 'lake',        name: '静谧湖畔',     icon: '🌊', minLevel: 6, monsters: ['shark_kin'] },
        { id: 'mountain',    name: '獅鷲山嶺',     icon: '⛰️', minLevel: 7, monsters: ['griffon'] },
        { id: 'castle',      name: '禁忌城堡',     icon: '🏰', minLevel: 9, monsters: ['young_dragon', 'forbidden_king'] },
        // ===== v1.0.5 新增探索区域 =====
        { id: 'snow',        name: '雪之遺跡',     icon: '❄️', minLevel: 10, monsters: ['snow_wolf', 'frost_giant', 'yuki_onna'] },
        { id: 'labyrinth',   name: '迷宮都市',     icon: '🏛️', minLevel: 12, monsters: ['time_golem', 'labyrinth_king'] },
        // ===== v2.5.0 新增探索区域 =====
        { id: 'dragon_valley',  name: '龍之谷',   icon: '🐲', minLevel: 18, monsters: ['dragon_knight', 'fire_dragon'] },
        { id: 'sky_city',       name: '天空之城', icon: '☁️', minLevel: 22, monsters: ['sky_angel', 'sky_serpent'] },
        { id: 'abyss',          name: '深淵遺跡', icon: '🌑', minLevel: 26, monsters: ['abyss_devil', 'abyss_behemoth'] },
        { id: 'divine_gate',    name: '神域之門', icon: '✨', minLevel: 30, monsters: ['divine_sentinel', 'realm_overlord'] },
        // ===== v3.1.0 新增探索区域（80级时代） =====
        { id: 'dragon_peak',   name: '龍神峰',   icon: '🗻', minLevel: 38, monsters: ['dragon_king', 'stellar_beast'] },
        { id: 'void_abyss',    name: '虛空深淵', icon: '🌌', minLevel: 48, monsters: ['abyss_lord', 'seraph_archangel'] },
        { id: 'genesis_sky',   name: '創世之界', icon: '🌟', minLevel: 65, monsters: ['void_devourer', 'creator_dragon'] },
        // ===== v3.3.0 新增区域（150级时代，全部开放） =====
        { id: 'star_tower',    name: '星界之塔', icon: '🔭', minLevel: 1, monsters: ['star_knight', 'tower_archer'] },
        { id: 'eternal_tundra', name: '永恆冰原', icon: '🧊', minLevel: 1, monsters: ['ice_wyrm', 'glacier_titan'] },
        { id: 'void_frontier', name: '虛空邊境', icon: '🌀', minLevel: 1, monsters: ['rift_devourer', 'chaos_knight'] },
        { id: 'god_garden',    name: '神之庭園', icon: '🌠', minLevel: 1, monsters: ['garden_seraph', 'world_tree_guardian'] },
        { id: 'creation_apex', name: '創世頂點', icon: '☀️', minLevel: 1, monsters: ['astral_dragon', 'supreme_creator'] }
    ],

    // ==================== 战斗职业（幻境神话十二职业之一） ====================
    battleClasses: {
        guardian: {
            id: 'guardian',
            name: '守護戰士',
            icon: '🛡️',
            desc: '在首当其冲拦阻敌方攻势的战士系职业，幻境神话的不破之盾',
            baseStats: { hp: 120, mp: 30, atk: 15, def: 12, spd: 8 },
            growthStats: { hp: 15, mp: 3, atk: 3, def: 2.5, spd: 0.5 },
            skills: [
                { id: 'shield_bash', name: '盾擊', icon: '🛡️', mpCost: 8, damage: 1.8, desc: '挥盾猛击，造成180%攻击力伤害', unlockLevel: 1 },
                { id: 'guard_stance', name: '堅守姿態', icon: '🧱', mpCost: 10, effect: 'buff_def', duration: 3, desc: '3回合内防御力提升60%', unlockLevel: 3 },
                { id: 'whirlwind', name: '旋風斬', icon: '🌪️', mpCost: 15, damage: 2.5, desc: '造成250%攻击力的范围伤害', unlockLevel: 5 },
                { id: 'berserk', name: '狂戰士之怒', icon: '😤', mpCost: 20, damage: 1.6, effect: 'buff_atk', duration: 3, desc: '攻击+50%并挥出160%伤害的猛击', unlockLevel: 8 },
                { id: 'iron_wall', name: '鋼鐵壁壘', icon: '🏯', mpCost: 18, effect: 'buff_def', duration: 3, desc: '3回合內防禦力提升100%，並穩穩守住陣線', unlockLevel: 12 },
                { id: 'titan_strike', name: '泰坦重擊', icon: '💥', mpCost: 35, damage: 4.5, desc: '凝聚全身力量的重擊，造成450%傷害', unlockLevel: 15 },
                // ===== v3.1.0 高级技能 =====
                { id: 'quake_smash', name: '大地震擊', icon: '🌍', mpCost: 30, damage: 3.0, hits: 2, desc: '引發地裂連擊兩次，每次300%傷害', unlockLevel: 25 },
                { id: 'gaia_guard', name: '蓋亞守護神', icon: '🗻', mpCost: 50, damage: 8.0, desc: '召喚大地之力，造成800%毀滅性傷害', unlockLevel: 40 }
            ]
        },
        assassin: {
            id: 'assassin',
            name: '刺客',
            icon: '🗡️',
            desc: '身怀一击必杀本领的高明剑士，十二职业中物理攻击力最强',
            baseStats: { hp: 75, mp: 55, atk: 14, def: 6, spd: 18 },
            growthStats: { hp: 7, mp: 5, atk: 3, def: 1, spd: 2.5 },
            skills: [
                { id: 'backstab', name: '背刺', icon: '🔪', mpCost: 10, damage: 2.2, critBonus: 0.4, desc: '造成220%伤害，暴击率+40%', unlockLevel: 1 },
                { id: 'shadow_step', name: '影步', icon: '👤', mpCost: 12, effect: 'dodge', duration: 2, desc: '2回合内闪避率提升60%', unlockLevel: 3 },
                { id: 'poison_blade', name: '淬毒小太刀', icon: '☠️', mpCost: 14, damage: 1.5, effect: 'poison', duration: 3, desc: '造成150%伤害并附加剧毒', unlockLevel: 5 },
                { id: 'assassinate', name: '絕殺', icon: '💀', mpCost: 28, damage: 5.0, critBonus: 0.5, desc: '造成500%伤害的致命一击', unlockLevel: 8 },
                { id: 'phantom_strike', name: '幻影連斬', icon: '👻', mpCost: 22, damage: 1.2, hits: 3, desc: '連續斬擊3次，每次120%傷害', unlockLevel: 12 },
                { id: 'fatal_silence', name: '寂滅之刃', icon: '🕶️', mpCost: 36, damage: 6.0, critBonus: 0.6, desc: '600%傷害的寂滅一擊，暴擊率+60%', unlockLevel: 15 },
                // ===== v3.1.0 高级技能 =====
                { id: 'thousand_shadow', name: '千影斬', icon: '🌫️', mpCost: 26, damage: 1.6, hits: 4, critBonus: 0.2, desc: '化身千影連斬4次，每次160%傷害', unlockLevel: 25 },
                { id: 'time_assassinate', name: '時空刺殺', icon: '⏳', mpCost: 50, damage: 7.5, critBonus: 0.7, desc: '穿梭時空的終極一刺，750%傷害且暴擊率+70%', unlockLevel: 40 }
            ]
        },
        enchanter: {
            id: 'enchanter',
            name: '賦予術師',
            icon: '✨',
            desc: '能施展近三十种魔法的战术师，魔矢是其基本攻击魔法',
            baseStats: { hp: 70, mp: 80, atk: 8, def: 5, spd: 10 },
            growthStats: { hp: 6, mp: 10, atk: 1.5, def: 1, spd: 1 },
            skills: [
                { id: 'magic_arrow', name: '魔矢', icon: '🏹', mpCost: 10, damage: 2.0, desc: '凝聚青白色魔力之箭，造成200%魔法伤害', unlockLevel: 1 },
                { id: 'ice_spike', name: '寒冰棘', icon: '❄️', mpCost: 12, damage: 1.6, effect: 'slow', desc: '造成160%伤害并减速敌人', unlockLevel: 3 },
                { id: 'heal', name: '治療術', icon: '💚', mpCost: 15, heal: 0.4, desc: '恢复40%最大生命值', unlockLevel: 5 },
                { id: 'meteor', name: '隕星術', icon: '☄️', mpCost: 30, damage: 4.0, desc: '召唤陨星，造成400%魔法伤害的终极魔法', unlockLevel: 8 },
                { id: 'arcane_bolt', name: '秘法連彈', icon: '🔮', mpCost: 20, damage: 1.3, hits: 3, desc: '連續發射3枚秘法彈，每次130%魔法傷害', unlockLevel: 12 },
                { id: 'cosmic_ruin', name: '宇宙湮滅', icon: '🌌', mpCost: 40, damage: 6.0, desc: '召喚宇宙之力，造成600%魔法傷害的終極禁咒', unlockLevel: 15 },
                // ===== v3.1.0 高级技能 =====
                { id: 'storm_chain', name: '雷雲鎖鏈', icon: '⛈️', mpCost: 26, damage: 1.5, hits: 4, desc: '召喚雷雲連鎖轟擊4次，每次150%魔法傷害', unlockLevel: 25 },
                { id: 'stellar_grand', name: '大禁咒·星海', icon: '🌠', mpCost: 55, damage: 8.0, desc: '傾瀉整片星海的究極魔法，造成800%傷害', unlockLevel: 40 }
            ]
        },
        priest: {
            id: 'priest',
            name: '牧師',
            icon: '⛪',
            desc: '以神圣之力守护同伴，是队伍不可或缺的支援者',
            baseStats: { hp: 85, mp: 70, atk: 10, def: 8, spd: 9 },
            growthStats: { hp: 9, mp: 8, atk: 2, def: 1.8, spd: 1 },
            skills: [
                { id: 'holy_light', name: '神聖之光', icon: '✨', mpCost: 9, damage: 1.6, desc: '造成160%神圣伤害', unlockLevel: 1 },
                { id: 'heal_small', name: '治癒', icon: '💚', mpCost: 12, heal: 0.35, desc: '恢复35%最大生命值', unlockLevel: 3 },
                { id: 'blessing', name: '祝福', icon: '🕊️', mpCost: 14, effect: 'buff_atk', duration: 3, desc: '3回合内攻击力提升40%', unlockLevel: 5 },
                { id: 'divine_judgment', name: '神之裁決', icon: '⚡', mpCost: 26, damage: 3.5, desc: '造成350%神圣伤害并治疗自身', unlockLevel: 8 },
                { id: 'holy_shield', name: '神聖護盾', icon: '🛡️', mpCost: 16, effect: 'buff_def', duration: 3, desc: '3回合內防禦力提升80%並持續恢復', unlockLevel: 12 },
                { id: 'resurrection', name: '復活之光', icon: '🌟', mpCost: 30, heal: 1.0, desc: '回復100%生命值，並淨化異常狀態', unlockLevel: 15 },
                // ===== v3.1.0 高级技能 =====
                { id: 'holy_nova', name: '神聖新星', icon: '☀️', mpCost: 28, damage: 2.5, hits: 3, desc: '聖光綻放連擊3次，每次250%神聖傷害', unlockLevel: 25 },
                { id: 'heaven_trumpet', name: '天國號角', icon: '🎺', mpCost: 45, heal: 1.0, desc: '吹響天國號角，完全恢復全員生命力並振奮士氣', unlockLevel: 40 }
            ]
        }
    },

    // ==================== 生活职业（副职业/生产系） ====================
    lifeClasses: {
        tracker: {
            id: 'tracker',
            name: '追蹤者',
            icon: '🧭',
            desc: '幻境神话中颇有名气的副职业，探索寻宝、追踪猎物',
            scene: '荒野尋蹤',
            sceneIcon: '🧭',
            gatherTime: 3000,
            drops: [
                { itemId: 'goblin_fang', name: '地精牙', icon: '🦷', chance: 0.5, exp: 5 },
                { itemId: 'iron_ore', name: '鐵礦石', icon: '🪨', chance: 0.28, exp: 8 },
                { itemId: 'silver_ore', name: '銀礦石', icon: '⚪', chance: 0.12, exp: 15 },
                { itemId: 'magic_crystal', name: '魔法水晶', icon: '💎', chance: 0.06, exp: 30 },
                { itemId: 'griffon_feather', name: '獅鷲羽', icon: '🪶', chance: 0.04, exp: 50 },
                // v2.5.0：高级区域材料
                { itemId: 'time_sand', name: '時之沙', icon: '⏳', chance: 0.03, exp: 60 },
                { itemId: 'dragon_scale', name: '龍鱗', icon: '🐉', chance: 0.015, exp: 90 },
                { itemId: 'star_dust', name: '星塵', icon: '🌌', chance: 0.01, exp: 120 },
                // v3.1.0：80级时代稀有采集
                { itemId: 'dragon_tear', name: '龍神之淚', icon: '💧', chance: 0.006, exp: 200 },
                { itemId: 'void_shard', name: '虛空碎片', icon: '🌑', chance: 0.003, exp: 300 },
                // v3.3.0：150级时代传说采集
                { itemId: 'star_soul', name: '星辰之魂', icon: '🌟', chance: 0.002, exp: 500 },
                { itemId: 'eternal_ice', name: '永恆之冰', icon: '🧊', chance: 0.0015, exp: 650 },
                { itemId: 'rift_essence', name: '裂縫精華', icon: '🌀', chance: 0.001, exp: 800 },
                { itemId: 'world_sap', name: '世界樹汁', icon: '🌳', chance: 0.0008, exp: 1000 },
                { itemId: 'cosmos_fragment', name: '宇宙碎片', icon: '🌌', chance: 0.0005, exp: 1500 }
            ],
            recipes: [
                { id: 'iron_sword', name: '鐵劍', icon: '⚔️', materials: [{ itemId: 'iron_ore', count: 3 }], result: { itemId: 'iron_sword', count: 1 }, exp: 20 },
                { id: 'iron_armor', name: '鐵甲', icon: '🛡️', materials: [{ itemId: 'iron_ore', count: 5 }], result: { itemId: 'iron_armor', count: 1 }, exp: 25 },
                { id: 'steel_sword', name: '精鋼劍', icon: '🗡️', materials: [{ itemId: 'iron_ore', count: 5 }, { itemId: 'goblin_fang', count: 2 }], result: { itemId: 'steel_sword', count: 1 }, exp: 40, requireLevel: 5 },
                // v3.1.0：高级锻造（龙皇剑/星际帝国铠/创世之剑）
                { id: 'dragon_king_blade', name: '龍皇劍', icon: '⚔️', materials: [{ itemId: 'dragon_tear', count: 3 }, { itemId: 'dragon_scale', count: 4 }], result: { itemId: 'dragon_king_blade', count: 1 }, exp: 400, requireLevel: 40 },
                { id: 'star_empire_armor', name: '星際帝國鎧', icon: '🛡️', materials: [{ itemId: 'void_shard', count: 3 }, { itemId: 'star_dust', count: 5 }], result: { itemId: 'star_empire_armor', count: 1 }, exp: 600, requireLevel: 50 },
                { id: 'genesis_sword', name: '創世之劍', icon: '🗡️', materials: [{ itemId: 'genesis_core', count: 4 }, { itemId: 'dragon_tear', count: 5 }], result: { itemId: 'genesis_sword', count: 1 }, exp: 1000, requireLevel: 60 },
                // v3.3.0：150级时代传说锻造
                { id: 'star_blade', name: '星辰聖劍', icon: '⚔️', materials: [{ itemId: 'star_soul', count: 3 }, { itemId: 'genesis_core', count: 2 }], result: { itemId: 'star_blade', count: 1 }, exp: 1500, requireLevel: 45 },
                { id: 'eternal_armor', name: '永恆冰鎧', icon: '🛡️', materials: [{ itemId: 'eternal_ice', count: 3 }, { itemId: 'void_shard', count: 3 }], result: { itemId: 'eternal_armor', count: 1 }, exp: 2000, requireLevel: 50 },
                { id: 'rift_lance', name: '虛空裂槍', icon: '🔱', materials: [{ itemId: 'rift_essence', count: 3 }, { itemId: 'star_soul', count: 3 }], result: { itemId: 'rift_lance', count: 1 }, exp: 2800, requireLevel: 55 },
                { id: 'world_tree_armor', name: '世界樹聖鎧', icon: '🌳', materials: [{ itemId: 'world_sap', count: 3 }, { itemId: 'rift_essence', count: 3 }], result: { itemId: 'world_tree_armor', count: 1 }, exp: 3800, requireLevel: 60 },
                { id: 'cosmos_blade', name: '宇宙神劍', icon: '🗡️', materials: [{ itemId: 'cosmos_fragment', count: 4 }, { itemId: 'world_sap', count: 4 }], result: { itemId: 'cosmos_blade', count: 1 }, exp: 6000, requireLevel: 65 }
            ]
        },
        herbalist: {
            id: 'herbalist',
            name: '藥草師',
            icon: '🌿',
            desc: '采集药草、炼制恢复药水，为冒险者提供支援',
            scene: '魔法森林',
            sceneIcon: '🌲',
            gatherTime: 3000,
            drops: [
                { itemId: 'common_herb', name: '普通藥草', icon: '🌿', chance: 0.55, exp: 5 },
                { itemId: 'magic_herb', name: '魔力草', icon: '🍀', chance: 0.25, exp: 10 },
                { itemId: 'spirit_flower', name: '靈花', icon: '🌸', chance: 0.12, exp: 18 },
                { itemId: 'rare_herb', name: '稀有藥草', icon: '🌺', chance: 0.06, exp: 35 },
                { itemId: 'fairy_grass', name: '仙靈草', icon: '✨', chance: 0.02, exp: 60 },
                // v2.5.0：神域草木
                { itemId: 'sacred_wood', name: '神木芯', icon: '🪵', chance: 0.012, exp: 110 },
                { itemId: 'divine_feather', name: '神羽', icon: '🕊️', chance: 0.008, exp: 150 },
                // v3.1.0：80级时代神药素材
                { itemId: 'genesis_core', name: '創世結晶', icon: '💠', chance: 0.004, exp: 400 }
            ],
            recipes: [
                { id: 'hp_potion', name: '治療藥水', icon: '🧪', materials: [{ itemId: 'common_herb', count: 2 }], result: { itemId: 'hp_potion', count: 1 }, exp: 15 },
                { id: 'mp_potion', name: '魔力藥水', icon: '💙', materials: [{ itemId: 'magic_herb', count: 2 }], result: { itemId: 'mp_potion', count: 1 }, exp: 15 },
                { id: 'super_potion', name: '高級藥水', icon: '⚗️', materials: [{ itemId: 'spirit_flower', count: 1 }, { itemId: 'common_herb', count: 3 }], result: { itemId: 'super_potion', count: 1 }, exp: 35, requireLevel: 5 }
            ]
        },
        chef: {
            id: 'chef',
            name: '廚師',
            icon: '👨‍🍳',
            desc: '烹饪美食提供强力增益，是幻境神话最受欢迎的生产职业之一',
            scene: '秋葉原廚房',
            sceneIcon: '🍳',
            gatherTime: 0,
            drops: [],
            recipes: [
                { id: 'meat_bun', name: '烤肉串', icon: '🍢', materials: [{ itemId: 'goblin_fang', count: 1 }], result: { itemId: 'meat_bun', count: 1 }, exp: 8 },
                { id: 'power_meal', name: '力量大餐', icon: '🍖', materials: [{ itemId: 'griffon_feather', count: 1 }, { itemId: 'common_herb', count: 2 }], result: { itemId: 'power_meal', count: 1 }, exp: 25 },
                { id: 'wisdom_cake', name: '智慧蛋糕', icon: '🍰', materials: [{ itemId: 'magic_herb', count: 2 }, { itemId: 'spirit_flower', count: 1 }], result: { itemId: 'wisdom_cake', count: 1 }, exp: 40, requireLevel: 5 },
                { id: 'hero_feast', name: '英雄盛宴', icon: '🎂', materials: [{ itemId: 'magic_crystal', count: 1 }, { itemId: 'fairy_grass', count: 1 }], result: { itemId: 'hero_feast', count: 1 }, exp: 80, requireLevel: 10 },
                // v2.5.0：神域圣餐
                { id: 'divine_feast', name: '神域聖餐', icon: '🍱', materials: [{ itemId: 'divine_feather', count: 2 }, { itemId: 'holy_core', count: 1 }], result: { itemId: 'divine_feast', count: 1 }, exp: 200, requireLevel: 20 }
            ]
        },
        smith: {
            id: 'smith',
            name: '鍛造師',
            icon: '🔨',
            desc: '以大地人的古老技法锻造强力武器与护甲',
            scene: '鐵匠鋪',
            sceneIcon: '🔥',
            gatherTime: 0,
            drops: [],
            recipes: [
                { id: 'iron_sword2', name: '鐵劍', icon: '⚔️', materials: [{ itemId: 'iron_ore', count: 4 }], result: { itemId: 'iron_sword', count: 1 }, exp: 18 },
                { id: 'iron_armor2', name: '鐵甲', icon: '🛡️', materials: [{ itemId: 'iron_ore', count: 6 }], result: { itemId: 'iron_armor', count: 1 }, exp: 22 },
                { id: 'magic_staff', name: '魔導杖', icon: '🪄', materials: [{ itemId: 'silver_ore', count: 2 }, { itemId: 'magic_crystal', count: 1 }], result: { itemId: 'magic_staff', count: 1 }, exp: 50, requireLevel: 5 },
                { id: 'dragon_armor', name: '龍鱗甲', icon: '🐲', materials: [{ itemId: 'magic_crystal', count: 3 }, { itemId: 'griffon_feather', count: 2 }], result: { itemId: 'dragon_armor', count: 1 }, exp: 100, requireLevel: 10 },
                // v2.5.0：高级锻造配方
                { id: 'frost_sword2', name: '冰霜劍', icon: '🗡️', materials: [{ itemId: 'ice_crystal', count: 2 }, { itemId: 'time_sand', count: 1 }], result: { itemId: 'frost_sword', count: 1 }, exp: 120, requireLevel: 12 },
                { id: 'dragon_blade', name: '龍牙劍', icon: '🗡️', materials: [{ itemId: 'dragon_scale', count: 3 }, { itemId: 'time_sand', count: 1 }], result: { itemId: 'dragon_blade', count: 1 }, exp: 220, requireLevel: 18 },
                { id: 'celestial_robe', name: '星輝袍', icon: '👘', materials: [{ itemId: 'star_dust', count: 3 }, { itemId: 'divine_feather', count: 1 }], result: { itemId: 'celestial_robe', count: 1 }, exp: 260, requireLevel: 22 },
                { id: 'abyss_armor', name: '深淵鎧甲', icon: '🛡️', materials: [{ itemId: 'dark_crystal', count: 3 }, { itemId: 'sacred_wood', count: 2 }], result: { itemId: 'abyss_armor', count: 1 }, exp: 360, requireLevel: 26 },
                { id: 'divine_blade', name: '神聖之刃', icon: '⚔️', materials: [{ itemId: 'holy_core', count: 2 }, { itemId: 'divine_feather', count: 2 }], result: { itemId: 'divine_blade', count: 1 }, exp: 500, requireLevel: 30 }
            ]
        }
    },

    // ==================== 物品定义（幻境神话风格） ====================
    items: {
        // 材料
        iron_ore: { id: 'iron_ore', name: '鐵礦石', icon: '🪨', type: 'material', desc: '幻境神话中常见的矿石，可用于锻造', value: 5 },
        silver_ore: { id: 'silver_ore', name: '銀礦石', icon: '⚪', type: 'material', desc: '大地人喜爱的银矿石', value: 20 },
        magic_crystal: { id: 'magic_crystal', name: '魔法水晶', icon: '💎', type: 'material', desc: '蕴含魔力的水晶，是魔法装备的核心', value: 150 },
        goblin_fang: { id: 'goblin_fang', name: '地精牙', icon: '🦷', type: 'material', desc: '地精的獠牙，可用于锻造与烹饪', value: 4 },
        griffon_feather: { id: 'griffon_feather', name: '獅鷲羽', icon: '🪶', type: 'material', desc: '狮鹫兽的羽毛，蕴含风之魔力', value: 60 },
        common_herb: { id: 'common_herb', name: '普通藥草', icon: '🌿', type: 'material', desc: '常见的治疗药草', value: 3 },
        magic_herb: { id: 'magic_herb', name: '魔力草', icon: '🍀', type: 'material', desc: '含有魔力的草药', value: 8 },
        spirit_flower: { id: 'spirit_flower', name: '靈花', icon: '🌸', type: 'material', desc: '有灵性的花朵', value: 20 },
        rare_herb: { id: 'rare_herb', name: '稀有藥草', icon: '🌺', type: 'material', desc: '稀有的药草', value: 45 },
        fairy_grass: { id: 'fairy_grass', name: '仙靈草', icon: '✨', type: 'material', desc: '传说中的仙灵草', value: 120 },
        // 消耗品 - 药水
        hp_potion: { id: 'hp_potion', name: '治療藥水', icon: '🧪', type: 'consumable', desc: '恢复50点生命值', value: 15, effect: { type: 'heal_hp', value: 50 } },
        mp_potion: { id: 'mp_potion', name: '魔力藥水', icon: '💙', type: 'consumable', desc: '恢复30点法力值', value: 15, effect: { type: 'heal_mp', value: 30 } },
        super_potion: { id: 'super_potion', name: '高級藥水', icon: '⚗️', type: 'consumable', desc: '恢复150点生命值和80点法力', value: 50, effect: { type: 'heal_both', hp: 150, mp: 80 } },
        strength_elixir: { id: 'strength_elixir', name: '力量藥劑', icon: '💪', type: 'consumable', desc: '战斗中攻击力+30%，持续5回合', value: 80, effect: { type: 'buff_atk', value: 0.3, duration: 5 } },
        phoenix_tear: { id: 'phoenix_tear', name: '鳳凰之淚', icon: '🔥', type: 'consumable', desc: '完全恢复生命和法力，并复活', value: 200, effect: { type: 'full_restore' } },
        // 消耗品 - 食物
        meat_bun: { id: 'meat_bun', name: '烤肉串', icon: '🍢', type: 'consumable', desc: '恢复25点生命值', value: 6, effect: { type: 'heal_hp', value: 25 } },
        grilled_fish: { id: 'grilled_fish', name: '烤魚', icon: '🍢', type: 'consumable', desc: '恢复30点生命值', value: 8, effect: { type: 'heal_hp', value: 30 } },
        fish_soup: { id: 'fish_soup', name: '海鮮湯', icon: '🍲', type: 'consumable', desc: '恢复60点生命值和20点法力', value: 20, effect: { type: 'heal_both', hp: 60, mp: 20 } },
        sashimi: { id: 'sashimi', name: '生魚片', icon: '🍱', type: 'consumable', desc: '恢复100点生命值，暴击率+10%', value: 40, effect: { type: 'heal_hp_crit', hp: 100, crit: 0.1 } },
        power_meal: { id: 'power_meal', name: '力量大餐', icon: '🍖', type: 'consumable', desc: '恢复80生命，攻击+20%持续3回合', value: 35, effect: { type: 'heal_buff', hp: 80, atkBuff: 0.2, duration: 3 } },
        wisdom_cake: { id: 'wisdom_cake', name: '智慧蛋糕', icon: '🍰', type: 'consumable', desc: '恢复60法力，魔法伤害+25%持续3回合', value: 45, effect: { type: 'mp_buff', mp: 60, buff: 0.25, duration: 3 } },
        hero_feast: { id: 'hero_feast', name: '英雄盛宴', icon: '🎂', type: 'consumable', desc: '全属性+15%，完全恢复，持续5回合', value: 150, effect: { type: 'hero_buff', duration: 5 } },
        // 装备
        iron_sword: { id: 'iron_sword', name: '鐵劍', icon: '⚔️', type: 'equipment', slot: 'weapon', desc: '幻境神话新手铁剑，攻击+8', value: 30, stats: { atk: 8 } },
        steel_sword: { id: 'steel_sword', name: '精鋼劍', icon: '🗡️', type: 'equipment', slot: 'weapon', desc: '精钢打造的剑，攻击+15', value: 80, stats: { atk: 15 } },
        magic_staff: { id: 'magic_staff', name: '魔導杖', icon: '🪄', type: 'equipment', slot: 'weapon', desc: '蕴含魔力的法杖，攻击+10，法力+30', value: 120, stats: { atk: 10, mp: 30 } },
        iron_armor: { id: 'iron_armor', name: '鐵甲', icon: '🛡️', type: 'equipment', slot: 'armor', desc: '铁制护甲，防御+10', value: 35, stats: { def: 10 } },
        dragon_armor: { id: 'dragon_armor', name: '龍鱗甲', icon: '🐲', type: 'equipment', slot: 'armor', desc: '龙鳞锻造的护甲，防御+25，生命+50', value: 200, stats: { def: 25, hp: 50 } },
        // ===== v1.0.5 新增物品 =====
        snow_fur: { id: 'snow_fur', name: '雪狼毛皮', icon: '🧊', type: 'material', desc: '雪狼的皮毛，保暖且坚韧，是高级防具的材料', value: 80 },
        ice_crystal: { id: 'ice_crystal', name: '冰晶石', icon: '❄️', type: 'material', desc: '雪之遗迹凝结的冰晶，蕴含极寒魔力', value: 100 },
        time_sand: { id: 'time_sand', name: '時之沙', icon: '⏳', type: 'material', desc: '迷宫都市中的时之沙，据说能暂停时间', value: 180 },
        hot_soup: { id: 'hot_soup', name: '熱騰騰濃湯', icon: '🥘', type: 'consumable', desc: '恢复80点生命值和30点法力', value: 30, effect: { type: 'heal_both', hp: 80, mp: 30 } },
        frost_sword: { id: 'frost_sword', name: '冰霜劍', icon: '🗡️', type: 'equipment', slot: 'weapon', desc: '覆满寒霜的利刃，攻击+18', value: 150, stats: { atk: 18 } },
        snow_robe: { id: 'snow_robe', name: '雪之衣', icon: '🥼', type: 'equipment', slot: 'armor', desc: '雪女织就的寒衣，防御+15，生命+40', value: 140, stats: { def: 15, hp: 40 } },
        // ===== v2.5.0 新增物品（高级区域材料与装备） =====
        dragon_scale: { id: 'dragon_scale', name: '龍鱗', icon: '🐉', type: 'material', desc: '火龙的鳞片，炽热且坚硬，是顶级防具的核心材料', value: 260 },
        star_dust: { id: 'star_dust', name: '星塵', icon: '🌌', type: 'material', desc: '天空之城飘落的星尘，蕴含星辰之力', value: 300 },
        sacred_wood: { id: 'sacred_wood', name: '神木芯', icon: '🪵', type: 'material', desc: '神域古树的心材，蕴含生命的奇迹', value: 380 },
        dark_crystal: { id: 'dark_crystal', name: '暗影晶石', icon: '🖤', type: 'material', desc: '深渊凝结的暗影晶石，蕴含毁灭之力', value: 420 },
        divine_feather: { id: 'divine_feather', name: '神羽', icon: '🕊️', type: 'material', desc: '神域使者落下的羽毛，蕴含神圣魔力', value: 500 },
        holy_core: { id: 'holy_core', name: '神聖核心', icon: '🔮', type: 'material', desc: '幻境神话世界中传说级的魔力核心', value: 800 },
        // v2.5.0 新装备
        dragon_blade: { id: 'dragon_blade', name: '龍牙劍', icon: '🗡️', type: 'equipment', slot: 'weapon', desc: '以龙牙锻造的神兵，攻击+30', value: 400, stats: { atk: 30 } },
        celestial_robe: { id: 'celestial_robe', name: '星輝袍', icon: '👘', type: 'equipment', slot: 'armor', desc: '织入星尘的法袍，防御+25，法力+60', value: 450, stats: { def: 25, mp: 60 } },
        abyss_armor: { id: 'abyss_armor', name: '深淵鎧甲', icon: '🛡️', type: 'equipment', slot: 'armor', desc: '深渊黑铁铸成的重铠，防御+40，生命+80', value: 700, stats: { def: 40, hp: 80 } },
        divine_blade: { id: 'divine_blade', name: '神聖之刃', icon: '⚔️', type: 'equipment', slot: 'weapon', desc: '神域铸就的圣剑，攻击+50', value: 1000, stats: { atk: 50 } },
        divine_feast: { id: 'divine_feast', name: '神域聖餐', icon: '🍱', type: 'consumable', desc: '神域圣餐，全属性+20%，完全恢复，持续6回合', value: 400, effect: { type: 'hero_buff', duration: 6 } },
        // ===== v3.1.0 新增物品（80级时代高级材料与装备） =====
        dragon_tear: { id: 'dragon_tear', name: '龍神之淚', icon: '💧', type: 'material', desc: '龍神隕落時留下的淚珠，蘊含創世之力', value: 1200 },
        void_shard: { id: 'void_shard', name: '虛空碎片', icon: '🌑', type: 'material', desc: '虛空裂縫中掉落的碎片，能撕裂空間', value: 1500 },
        genesis_core: { id: 'genesis_core', name: '創世結晶', icon: '💠', type: 'material', desc: '幻境神話世界傳說中的終極素材，蘊含創世法則', value: 3000 },
        // v3.1.0 新装备（锻造 Lv.40/50/60）
        dragon_king_blade: { id: 'dragon_king_blade', name: '龍皇劍', icon: '⚔️', type: 'equipment', slot: 'weapon', desc: '以龍神之淚淬煉的神兵，攻擊+70', value: 1800, stats: { atk: 70 } },
        star_empire_armor: { id: 'star_empire_armor', name: '星際帝國鎧', icon: '🛡️', type: 'equipment', slot: 'armor', desc: '融合虛空碎片的星鎧，防禦+60，生命+150', value: 2200, stats: { def: 60, hp: 150 } },
        genesis_sword: { id: 'genesis_sword', name: '創世之劍', icon: '🗡️', type: 'equipment', slot: 'weapon', desc: '凝聚創世法則的終極神兵，攻擊+100', value: 6000, stats: { atk: 100 } },
        // ===== v3.3.0 新增物品（150级时代） =====
        star_soul: { id: 'star_soul', name: '星辰之魂', icon: '🌟', type: 'material', desc: '星界之塔塔頂凝結的星辰精魄，蘊含星海之力', value: 2000 },
        eternal_ice: { id: 'eternal_ice', name: '永恆之冰', icon: '🧊', type: 'material', desc: '永恆冰原萬年不化的極寒之冰，堅不可摧', value: 2600 },
        rift_essence: { id: 'rift_essence', name: '裂縫精華', icon: '🌀', type: 'material', desc: '虛空邊境裂縫深處提煉的空間精華', value: 3200 },
        world_sap: { id: 'world_sap', name: '世界樹汁', icon: '🌳', type: 'material', desc: '神之庭園世界樹流淌的生命之液，蘊含創世生機', value: 4000 },
        cosmos_fragment: { id: 'cosmos_fragment', name: '宇宙碎片', icon: '🌌', type: 'material', desc: '創世頂點之上飄落的宇宙法則碎片，傳說級終極素材', value: 6000 },
        // v3.3.0 新装备（锻造 Lv.45/50/55/60/65）
        star_blade: { id: 'star_blade', name: '星辰聖劍', icon: '⚔️', type: 'equipment', slot: 'weapon', desc: '以星辰之魂淬煉的聖劍，攻擊+130', value: 6000, stats: { atk: 130 } },
        eternal_armor: { id: 'eternal_armor', name: '永恆冰鎧', icon: '🛡️', type: 'equipment', slot: 'armor', desc: '永恆之冰鑄就的絕世冰鎧，防禦+100，生命+300', value: 8000, stats: { def: 100, hp: 300 } },
        rift_lance: { id: 'rift_lance', name: '虛空裂槍', icon: '🔱', type: 'equipment', slot: 'weapon', desc: '裂縫精華凝聚的空間之槍，攻擊+170', value: 11000, stats: { atk: 170 } },
        world_tree_armor: { id: 'world_tree_armor', name: '世界樹聖鎧', icon: '🌳', type: 'equipment', slot: 'armor', desc: '世界樹汁澆灌的聖鎧，防禦+140，生命+500', value: 16000, stats: { def: 140, hp: 500 } },
        cosmos_blade: { id: 'cosmos_blade', name: '宇宙神劍', icon: '🗡️', type: 'equipment', slot: 'weapon', desc: '宇宙碎片打造的傳說神劍，攻擊+250', value: 30000, stats: { atk: 250 } },
        // ===== v3.6.0 元素装备（水火草光暗，锻造 Lv.50-70 / 商城金币购买） =====
        flame_blade: { id: 'flame_blade', name: '烈焰劍', icon: '🔥', type: 'equipment', slot: 'weapon', desc: '燃燒著不滅烈焰的寶劍，攻擊+90，火屬性攻擊+40', value: 8000, stats: { atk: 90, fire: 40 } },
        frost_lance: { id: 'frost_lance', name: '冰霜長槍', icon: '❄️', type: 'equipment', slot: 'weapon', desc: '凝結萬年寒冰的長槍，攻擊+90，水屬性攻擊+40', value: 8000, stats: { atk: 90, water: 40 } },
        verdant_bow: { id: 'verdant_bow', name: '翠綠之弓', icon: '🏹', type: 'equipment', slot: 'weapon', desc: '森林精靈之弓，攻擊+90，草屬性攻擊+40', value: 8000, stats: { atk: 90, grass: 40 } },
        holy_staff: { id: 'holy_staff', name: '聖光之杖', icon: '✨', type: 'equipment', slot: 'weapon', desc: '聖光加護的法杖，攻擊+90，光屬性攻擊+40', value: 8000, stats: { atk: 90, light: 40 } },
        shadow_blade: { id: 'shadow_blade', name: '暗影之刃', icon: '🌑', type: 'equipment', slot: 'weapon', desc: '吞噬光線的暗影利刃，攻擊+90，暗屬性攻擊+40', value: 8000, stats: { atk: 90, dark: 40 } },
        elemental_crown: { id: 'elemental_crown', name: '元素皇冠', icon: '👑', type: 'equipment', slot: 'accessory', desc: '匯聚五種元素之力的皇冠，攻擊+30，五屬性攻擊各+25', value: 20000, stats: { atk: 30, fire: 25, water: 25, grass: 25, light: 25, dark: 25 } },
        radiant_armor: { id: 'radiant_armor', name: '光輝聖鎧', icon: '☀️', type: 'equipment', slot: 'armor', desc: '沐浴聖光的鎧甲，防禦+80，光屬性攻擊+30', value: 12000, stats: { def: 80, light: 30 } }
    },

    // ==================== v3.6.0 元素属性系统（水火草光暗） ====================
    elems: {
        fire:   { key: 'fire',   name: '火', icon: '🔥', beats: '草', by: '水' },
        water:  { key: 'water',  name: '水', icon: '💧', beats: '火', by: '草' },
        grass:  { key: 'grass',  name: '草', icon: '🌿', beats: '水', by: '火' },
        light:  { key: 'light',  name: '光', icon: '☀️', beats: '暗', by: '暗' },
        dark:   { key: 'dark',   name: '暗', icon: '🌑', beats: '光', by: '光' }
    },
    elemKeys: ['fire', 'water', 'grass', 'light', 'dark'],

    // ==================== v3.6.0 金币属性强化（大量金币购买永久加成，可叠加） ====================
    goldUpgrades: [
        { id: 'up_atk',   name: '力量祝福·攻', icon: '⚔️', desc: '永久攻擊力 +50',   base: 20000,  add: 50,  stat: 'atk' },
        { id: 'up_def',   name: '守護祝福·防', icon: '🛡️', desc: '永久防禦力 +50',   base: 20000,  add: 50,  stat: 'def' },
        { id: 'up_hp',    name: '生命祝福·體', icon: '❤️', desc: '永久最大生命 +200', base: 25000,  add: 200, stat: 'hp' },
        { id: 'up_gold',  name: '財富祝福·金', icon: '💰', desc: '永久金币收益 +5%',  base: 30000,  add: 0.05, stat: 'gold' },
        { id: 'up_fire',  name: '元素祝福·火', icon: '🔥', desc: '永久火屬性攻擊 +25', base: 30000,  add: 25,  stat: 'fire' },
        { id: 'up_water', name: '元素祝福·水', icon: '💧', desc: '永久水屬性攻擊 +25', base: 30000,  add: 25,  stat: 'water' },
        { id: 'up_grass', name: '元素祝福·草', icon: '🌿', desc: '永久草屬性攻擊 +25', base: 30000,  add: 25,  stat: 'grass' },
        { id: 'up_light', name: '元素祝福·光', icon: '☀️', desc: '永久光屬性攻擊 +25', base: 30000,  add: 25,  stat: 'light' },
        { id: 'up_dark',  name: '元素祝福·暗', icon: '🌑', desc: '永久暗屬性攻擊 +25', base: 30000,  add: 25,  stat: 'dark' }
    ],
    goldUpgradeCost: function(up, bought) {
        return Math.floor(up.base * Math.pow(1.6, bought));
    },

    // ==================== v3.6.0 公会属性建设（资金建设，永久加成，可叠加） ====================
    guildAttrBuffs: [
        { id: 'g_atk',   key: 'atk',   name: '公会攻击强化', icon: '⚔️', desc: '全員攻擊力 +5%',   step: 0.05, base: 50000 },
        { id: 'g_def',   key: 'def',   name: '公会防御强化', icon: '🛡️', desc: '全員防禦力 +5%',   step: 0.05, base: 50000 },
        { id: 'g_hp',    key: 'hp',    name: '公会生命强化', icon: '❤️', desc: '全員最大生命 +10%', step: 0.1,  base: 60000 },
        { id: 'g_gold',  key: 'gold',  name: '公会财富强化', icon: '💰', desc: '全員金币收益 +5%',  step: 0.05, base: 60000 },
        { id: 'g_fire',  key: 'fire',  name: '公会火属性',   icon: '🔥', desc: '全員火屬性攻擊 +10', step: 10,   base: 70000 },
        { id: 'g_water', key: 'water', name: '公会水属性',   icon: '💧', desc: '全員水屬性攻擊 +10', step: 10,   base: 70000 },
        { id: 'g_grass', key: 'grass', name: '公会草属性',   icon: '🌿', desc: '全員草屬性攻擊 +10', step: 10,   base: 70000 },
        { id: 'g_light', key: 'light', name: '公会光属性',   icon: '☀️', desc: '全員光屬性攻擊 +10', step: 10,   base: 70000 },
        { id: 'g_dark',  key: 'dark',  name: '公会暗属性',   icon: '🌑', desc: '全員暗屬性攻擊 +10', step: 10,   base: 70000 }
    ],
    guildAttrCost: function(b, count) {
        return Math.floor(b.base * Math.pow(1.7, count));
    },

    // ==================== 怪物定义（幻境神话世界的魔物） ====================
    monsters: [
        { id: 'man_eater', name: '食人草', icon: '🌱', level: 1, hp: 40, atk: 6, def: 2, exp: 15, gold: 5, drops: [{ itemId: 'common_herb', chance: 0.3 }] },
        { id: 'thorn_weasel', name: '棘刺鼬', icon: '🦔', level: 2, hp: 60, atk: 10, def: 4, exp: 25, gold: 10, drops: [{ itemId: 'goblin_fang', chance: 0.2 }] },
        { id: 'goblin', name: '地精', icon: '👺', level: 3, hp: 80, atk: 14, def: 5, exp: 35, gold: 15, drops: [{ itemId: 'goblin_fang', chance: 0.3 }] },
        { id: 'goblin_warrior', name: '地精戰士', icon: '👹', level: 4, hp: 110, atk: 18, def: 8, exp: 55, gold: 25, drops: [{ itemId: 'iron_ore', chance: 0.25 }] },
        { id: 'skeleton', name: '骷髏兵', icon: '💀', level: 5, hp: 130, atk: 22, def: 10, exp: 75, gold: 35, drops: [{ itemId: 'silver_ore', chance: 0.3 }] },
        { id: 'dark_mage', name: '暗黑法師', icon: '🧛', level: 6, hp: 120, atk: 28, def: 8, exp: 100, gold: 45, drops: [{ itemId: 'magic_herb', chance: 0.35 }] },
        { id: 'shark_kin', name: '鯊化魚人', icon: '🦈', level: 7, hp: 170, atk: 30, def: 12, exp: 130, gold: 55, drops: [{ itemId: 'magic_crystal', chance: 0.15 }] },
        { id: 'griffon', name: '獅鷲獸', icon: '🦅', level: 8, hp: 210, atk: 34, def: 15, exp: 170, gold: 70, drops: [{ itemId: 'griffon_feather', chance: 0.35 }] },
        { id: 'young_dragon', name: '幼龍', icon: '🐲', level: 10, hp: 300, atk: 40, def: 20, exp: 260, gold: 110, drops: [{ itemId: 'griffon_feather', chance: 0.3 }, { itemId: 'magic_crystal', chance: 0.15 }] },
        { id: 'forbidden_king', name: '禁忌之王', icon: '👑', level: 15, hp: 500, atk: 55, def: 25, exp: 520, gold: 220, drops: [{ itemId: 'magic_crystal', chance: 0.5 }, { itemId: 'fairy_grass', chance: 0.2 }] },
        // ===== v1.0.5 新增怪物 =====
        { id: 'snow_wolf', name: '雪狼', icon: '🐺', level: 10, hp: 280, atk: 42, def: 18, exp: 280, gold: 120, drops: [{ itemId: 'snow_fur', chance: 0.35 }] },
        { id: 'frost_giant', name: '冰霜巨人', icon: '🗿', level: 11, hp: 400, atk: 48, def: 24, exp: 340, gold: 150, drops: [{ itemId: 'ice_crystal', chance: 0.3 }] },
        { id: 'yuki_onna', name: '雪女', icon: '👻', level: 12, hp: 340, atk: 52, def: 20, exp: 420, gold: 170, drops: [{ itemId: 'ice_crystal', chance: 0.25 }, { itemId: 'snow_fur', chance: 0.2 }] },
        { id: 'time_golem', name: '時之傀儡', icon: '🤖', level: 13, hp: 480, atk: 55, def: 30, exp: 500, gold: 200, drops: [{ itemId: 'time_sand', chance: 0.3 }] },
        { id: 'labyrinth_king', name: '迷宮之王', icon: '🐉', level: 16, hp: 700, atk: 65, def: 32, exp: 750, gold: 300, drops: [{ itemId: 'time_sand', chance: 0.5 }, { itemId: 'magic_crystal', chance: 0.3 }] },
        // ===== v2.5.0 新增怪物 =====
        { id: 'dragon_knight', name: '龍騎士', icon: '🐉', level: 18, hp: 900, atk: 78, def: 38, exp: 1000, gold: 420, drops: [{ itemId: 'dragon_scale', chance: 0.35 }] },
        { id: 'fire_dragon', name: '火龍', icon: '🔥', level: 20, hp: 1300, atk: 92, def: 45, exp: 1400, gold: 600, drops: [{ itemId: 'dragon_scale', chance: 0.5 }, { itemId: 'magic_crystal', chance: 0.3 }] },
        { id: 'sky_angel', name: '天空使者', icon: '😇', level: 22, hp: 1200, atk: 100, def: 42, exp: 1800, gold: 750, drops: [{ itemId: 'star_dust', chance: 0.4 }] },
        { id: 'sky_serpent', name: '天空巨蛇', icon: '🐍', level: 24, hp: 1800, atk: 110, def: 50, exp: 2300, gold: 950, drops: [{ itemId: 'star_dust', chance: 0.5 }, { itemId: 'divine_feather', chance: 0.25 }] },
        { id: 'abyss_devil', name: '深淵惡魔', icon: '😈', level: 26, hp: 2200, atk: 125, def: 55, exp: 3000, gold: 1200, drops: [{ itemId: 'dark_crystal', chance: 0.45 }] },
        { id: 'abyss_behemoth', name: '深淵巨獸', icon: '👹', level: 28, hp: 3000, atk: 140, def: 62, exp: 3800, gold: 1500, drops: [{ itemId: 'dark_crystal', chance: 0.5 }, { itemId: 'sacred_wood', chance: 0.3 }] },
        { id: 'divine_sentinel', name: '神域守衛', icon: '🗿', level: 30, hp: 3600, atk: 155, def: 70, exp: 4800, gold: 1900, drops: [{ itemId: 'divine_feather', chance: 0.5 }, { itemId: 'holy_core', chance: 0.2 }] },
        { id: 'realm_overlord', name: '幻境霸主', icon: '👑', level: 35, hp: 6000, atk: 180, def: 80, exp: 8000, gold: 3000, drops: [{ itemId: 'holy_core', chance: 0.5 }, { itemId: 'divine_feather', chance: 0.4 }] },
        // ===== v3.1.0 新增怪物（80级时代） =====
        { id: 'dragon_king', name: '龍皇', icon: '🐉', level: 38, hp: 9000, atk: 200, def: 90, exp: 12000, gold: 4500, drops: [{ itemId: 'dragon_tear', chance: 0.3 }, { itemId: 'holy_core', chance: 0.4 }] },
        { id: 'stellar_beast', name: '星界巨獸', icon: '🐲', level: 42, hp: 13000, atk: 225, def: 100, exp: 18000, gold: 6500, drops: [{ itemId: 'star_dust', chance: 0.5 }, { itemId: 'dragon_tear', chance: 0.35 }] },
        { id: 'abyss_lord', name: '深淵領主', icon: '😈', level: 48, hp: 20000, atk: 255, def: 115, exp: 30000, gold: 10000, drops: [{ itemId: 'void_shard', chance: 0.35 }, { itemId: 'dark_crystal', chance: 0.5 }] },
        { id: 'seraph_archangel', name: '熾天使長', icon: '😇', level: 55, hp: 32000, atk: 290, def: 130, exp: 48000, gold: 15000, drops: [{ itemId: 'genesis_core', chance: 0.2 }, { itemId: 'divine_feather', chance: 0.6 }] },
        { id: 'void_devourer', name: '虛空吞噬者', icon: '🌑', level: 65, hp: 60000, atk: 330, def: 150, exp: 90000, gold: 26000, drops: [{ itemId: 'void_shard', chance: 0.5 }, { itemId: 'genesis_core', chance: 0.25 }] },
        { id: 'creator_dragon', name: '創世神龍', icon: '🌟', level: 75, hp: 120000, atk: 380, def: 175, exp: 200000, gold: 50000, drops: [{ itemId: 'genesis_core', chance: 0.5 }, { itemId: 'dragon_tear', chance: 0.6 }] },
        // ===== v3.3.0 新增怪物（150级时代，经验大量投放） =====
        { id: 'star_knight', name: '星界騎士', icon: '✨', level: 85, hp: 240000, atk: 420, def: 200, exp: 500000, gold: 120000, drops: [{ itemId: 'star_soul', chance: 0.4 }, { itemId: 'genesis_core', chance: 0.3 }] },
        { id: 'tower_archer', name: '塔頂射手', icon: '🏹', level: 92, hp: 300000, atk: 460, def: 215, exp: 700000, gold: 160000, drops: [{ itemId: 'star_soul', chance: 0.5 }, { itemId: 'dragon_tear', chance: 0.4 }] },
        { id: 'ice_wyrm', name: '冰霜古龍', icon: '🐉', level: 100, hp: 420000, atk: 500, def: 235, exp: 1000000, gold: 220000, drops: [{ itemId: 'eternal_ice', chance: 0.45 }, { itemId: 'void_shard', chance: 0.5 }] },
        { id: 'glacier_titan', name: '冰川泰坦', icon: '🗿', level: 108, hp: 580000, atk: 545, def: 260, exp: 1400000, gold: 300000, drops: [{ itemId: 'eternal_ice', chance: 0.55 }, { itemId: 'genesis_core', chance: 0.45 }] },
        { id: 'rift_devourer', name: '裂縫吞噬者', icon: '🌀', level: 118, hp: 800000, atk: 600, def: 285, exp: 2100000, gold: 420000, drops: [{ itemId: 'rift_essence', chance: 0.4 }, { itemId: 'star_soul', chance: 0.5 }] },
        { id: 'chaos_knight', name: '混沌騎士', icon: '⚔️', level: 125, hp: 1000000, atk: 650, def: 310, exp: 2800000, gold: 550000, drops: [{ itemId: 'rift_essence', chance: 0.5 }, { itemId: 'eternal_ice', chance: 0.5 }] },
        { id: 'garden_seraph', name: '庭園熾天使', icon: '😇', level: 135, hp: 1500000, atk: 720, def: 345, exp: 4200000, gold: 800000, drops: [{ itemId: 'world_sap', chance: 0.5 }, { itemId: 'genesis_core', chance: 0.6 }] },
        { id: 'world_tree_guardian', name: '世界樹守護者', icon: '🌳', level: 142, hp: 2000000, atk: 780, def: 380, exp: 6000000, gold: 1100000, drops: [{ itemId: 'world_sap', chance: 0.55 }, { itemId: 'rift_essence', chance: 0.55 }] },
        { id: 'astral_dragon', name: '星海龍皇', icon: '🐲', level: 148, hp: 3000000, atk: 850, def: 420, exp: 9000000, gold: 1600000, drops: [{ itemId: 'cosmos_fragment', chance: 0.5 }, { itemId: 'world_sap', chance: 0.6 }] },
        { id: 'supreme_creator', name: '至高創世神', icon: '☀️', level: 150, hp: 5000000, atk: 950, def: 480, exp: 15000000, gold: 3000000, drops: [{ itemId: 'cosmos_fragment', chance: 0.6 }, { itemId: 'genesis_core', chance: 0.8 }] }
    ],

    // ==================== 经验曲线（v3.3.0 调整为150级友好曲线） ====================
    getExpForLevel: function(level) {
        return Math.floor(80 * Math.pow(1.12, level - 1));
    },

    getLifeExpForLevel: function(level) {
        return Math.floor(40 * Math.pow(1.1, level - 1));
    },

    // ==================== 挂机（放置）配置 ====================
    idle: {
        battleSec: 6,          // 自动战斗间隔（秒）
        gatherSec: 12,         // 自动采集间隔（秒）
        eventSec: 90,          // 随机事件触发间隔（秒）
        offlineCapSec: 28800,  // 离线收益封顶（8小时）
        offlineMinSec: 60,     // 超过此离线时长才结算
        revives: 3             // 挂机中连续战败保护次数
    },

    // ==================== 随机事件池（幻境神话风格随机性） ====================
    // kind: reward(奖励) / find(拾取) / challenge(遭遇战) / bad(损失)
    randomEvents: [
        { text: '你遇到一位大地人商人，他用一枚银币买走了你的一块矿石。', kind: 'reward', gold: [5, 20] },
        { text: '一只灵巧的松鼠叼来一颗发光的果实，放在你脚边后跑开。', kind: 'find', item: 'spirit_flower' },
        { text: '旅途中的一阵清风送来远处秘境的气息，你感到精力充沛。', kind: 'reward', exp: [20, 60] },
        { text: '一位路过的老铁匠指点你锻造心得，你的手更稳了。', kind: 'reward', lexp: [10, 40] },
        { text: '你发现草丛里藏着一个钱袋，里面装满了金币。', kind: 'find', gold: [10, 35] },
        { text: '一只地精从树后扑出，挡住了你的去路！', kind: 'challenge' },
        { text: '阴云聚集，你误入一片迷雾，损失了一些干粮。', kind: 'bad', gold: [-5, -20] },
        { text: '月光下的湖面泛起金光，你捞起一枚贝壳，里面是珍贵的珍珠。', kind: 'reward', gold: [15, 40] },
        { text: '一位大地人占卜师预言你近日好运连连，你的信心大增。', kind: 'reward', exp: [15, 45] },
        { text: '你闻到远处飘来的药草香气，循着气味找到了一株稀有药草。', kind: 'find', item: 'rare_herb' },
        { text: '一阵怪风吹来，你差点被吹下山崖，惊魂未定损失了些金币。', kind: 'bad', gold: [-8, -25] },
        { text: '远古遗迹的碎片在你手中微微发光，你获得了宝贵的魔法水晶。', kind: 'find', item: 'magic_crystal' },
        // ===== v1.0.4 新增随机事件 =====
        { text: '你发现一个伪装的宝箱怪，它猛地扑了上来！', kind: 'challenge', icon: '📦' },
        { text: '一支商队正好路过，你帮忙装卸货物，获得丰厚酬劳。', kind: 'reward', gold: [15, 50], icon: '🐴' },
        { text: '一位贤者为你吟诵祝福，你的法力完全恢复了。', kind: 'heal', mp: 'full', icon: '✨' },
        { text: '旅人请你喝了碗热汤，你的生命完全恢复了。', kind: 'heal', hp: 'full', icon: '🍲' },
        { text: '战斗的直觉涌上心头，你的攻击力临时提升了！', kind: 'buff', buffType: 'atk', value: 0.2, sec: 60, icon: '⚡' },
        { text: '远古石像的庇护笼罩着你，防御力临时提升了！', kind: 'buff', buffType: 'def', value: 0.25, sec: 60, icon: '🗿' },
        { text: '你把战斗心得写进冒险日记，获得了大量战斗经验。', kind: 'reward', exp: [30, 80], icon: '📖' },
        { text: '一群小精灵围着你跳舞，你的生活技能熟练度大涨。', kind: 'reward', lexp: [20, 60], icon: '🧚' },
        { text: '你在溪边发现一株发光的药草，小心翼翼地收好了。', kind: 'find', item: 'spirit_flower', icon: '🌼' },
        { text: '一群发狂的野猪冲了过来，你必须迎战！', kind: 'challenge', icon: '🐗' },
        // ===== v1.0.5 新增随机事件 =====
        { text: '一位大地人少女拜托你护送她去鄰村，你獲得了謝禮。', kind: 'reward', gold: [12, 30], icon: '👧' },
        { text: '你發現一處礦脈，一錘子砸出兩塊閃亮的鐵礦。', kind: 'find', item: 'iron_ore', icon: '⛏️' },
        { text: '暴風雨來襲，你躲進山洞，發現前人遺留的寶箱。', kind: 'find', item: 'magic_crystal', icon: '📦' },
        { text: '一隻受傷的獅鷲幼獸跟在你身後，留下了一根羽毛。', kind: 'find', item: 'griffon_feather', icon: '🦅' },
        { text: '你與流浪劍客切磋武藝，雙方打成平手，獲益良多。', kind: 'reward', exp: [25, 60], icon: '⚔️' },
        { text: '矮人鐵匠贈你一壺烈酒，攻擊力暫時大增！', kind: 'buff', buffType: 'atk', value: 0.3, sec: 45, icon: '🍺' },
        // ===== v3.1.0 新增随机事件 =====
        { text: '你發現一處龍神遺跡，在石縫中撿到一滴閃爍的龍神之淚！', kind: 'find', item: 'dragon_tear', icon: '💧' },
        { text: '虛空裂縫在你面前張開，你機敏地抓住了飄出的虛空碎片！', kind: 'find', item: 'void_shard', icon: '🌑' },
        { text: '一位神秘賢者傳授你高階戰鬥奧義，你獲得了大量經驗！', kind: 'reward', exp: [80, 200], icon: '📖' },
        { text: '家人為你準備了豐盛的晚餐，你的生命力與法力完全恢復了！', kind: 'heal', hp: 'full', icon: '🍲' },
        { text: '你幫助幻境神話的圓桌會議傳遞緊急信件，獲得豐厚酬勞！', kind: 'reward', gold: [50, 150], icon: '🧾' },
        { text: '一隻迷路的龍獸幼崽跟隨你，你獲得了珍貴的龍鱗！', kind: 'find', item: 'dragon_scale', icon: '🐉' },
        { text: '你與創世神殿的祭司交流心得，生活技能熟練度大增！', kind: 'reward', lexp: [40, 100], icon: '📜' },
        { text: '夜空劃過流星，你許下心願，攻擊與防禦臨時大幅提升！', kind: 'buff', buffType: 'atk', value: 0.4, sec: 60, icon: '🌠' },
        { text: '一陣魔法波動襲來，你損失了一些金幣。', kind: 'bad', gold: [-8, -20], icon: '🌀' },
        { text: '你幫大地人農夫收割麥田，獲得新鮮麵包和經驗。', kind: 'reward', exp: [15, 40], icon: '🌾' },
        { text: '古老魔法書的殘頁飄到你面前，你瞬間領悟了新的技巧。', kind: 'reward', lexp: [25, 70], icon: '📜' },
        { text: '你發現湖邊有艘無人小舟，划到對岸找到了寶藏。', kind: 'find', gold: [20, 60], icon: '🚣' },
        { text: '一群盜賊攔路搶劫，你被迫應戰！', kind: 'challenge', icon: '🗡️' },
        { text: '深夜的火光下你加固了營地，明天更有精神。', kind: 'reward', exp: [10, 30], icon: '🔥' },
        { text: '一隻雪狼幼崽誤入營地，你餵了牠一塊肉，獲得了雪狼毛皮。', kind: 'find', item: 'snow_fur', icon: '🐺' },
        // ===== v3.3.0 新增随机事件（150级时代） =====
        { text: '星界之塔的塔頂落下一縷星光，化為一顆星辰之魂！', kind: 'find', item: 'star_soul', icon: '🌟' },
        { text: '永恆冰原的冰壁轟然崩裂，露出萬年冰封的永恆之冰！', kind: 'find', item: 'eternal_ice', icon: '🧊' },
        { text: '虛空裂縫驟然張開，你伸手抓住了一縷裂縫精華！', kind: 'find', item: 'rift_essence', icon: '🌀' },
        { text: '世界樹灑下生命之光，你獲得了一滴珍貴的世界樹汁！', kind: 'find', item: 'world_sap', icon: '🌳' },
        { text: '創世頂點之上飄落一片宇宙碎片，你慌忙接住！', kind: 'find', item: 'cosmos_fragment', icon: '🌌' },
        { text: '圓桌會議頒發榮譽勳章，你獲得了海量經驗獎勵！', kind: 'reward', exp: [200, 500], icon: '🎖️' },
        { text: '妻子為你祈禱祝福，全家戰意高昂，攻防臨時大幅提升！', kind: 'buff', buffType: 'atk', value: 0.5, sec: 90, icon: '💞' },
        { text: '你與至高創世神的化身論道，頓悟了戰鬥真諦！', kind: 'reward', exp: [400, 900], icon: '☀️' },
        { text: '家族聚餐其樂融融，你的生命力與法力完全恢復！', kind: 'heal', hp: 'full', icon: '🏡' },
        { text: '一位神秘旅人贈你一份高階食譜，生活技能熟練度暴漲！', kind: 'reward', lexp: [80, 200], icon: '📖' }
    ],

    // ==================== 伴侣系统（v2.0.0） ====================
    // 好感度等级：Lv.1初識 → Lv.2熟悉 → Lv.3親密 → Lv.4戀人 → Lv.5伴侶（結婚）→ Lv.6+ 持續提升
    // 效果：level 表示好感度等级
    partnerLevelNeed: function(level) {
        const need = [50, 100, 180, 300];
        return need[level - 1] || 300;
    },
    partnerDateCost: function(level) {
        return 50 * level;
    },
    // 各等级被动效果（type: atk/gold/exp/def）
    partnerBuffAt: function(level) {
        const buffs = {};
        if (level >= 2) buffs.gold = 0.05;
        if (level >= 3) buffs.atk = 0.05;
        if (level >= 4) buffs.exp = 0.08;
        if (level >= 5) { buffs.atk = 0.1; buffs.exp = 0.1; buffs.gold = 0.05; }
        if (level > 5) buffs.atk = 0.1 + (level - 5) * 0.02;
        return buffs;
    },
    // v3.3.0：好感度越高，辅助攻击几率越高（婚后持续提升，Lv.10 达最高 90%）
    partnerAssistChance: function(level) {
        if (level >= 10) return 0.9;
        if (level >= 5) return 0.45 + (level - 5) * 0.09;
        if (level === 4) return 0.35;
        if (level === 3) return 0.25;
        return 0;
    },
    // v3.3.0：好感度越高，伴侣战斗技能效果越强（伤害倍率 1x → 最高 4x）
    partnerSkillPower: function(level) {
        if (level >= 15) return 4;
        if (level >= 5) return 1 + (level - 5) * 0.3;
        return 1;
    },
    partnerLevelName: function(level) {
        const names = ['初識', '熟悉', '親密', '戀人', '伴侶'];
        return names[level - 1] || '伴侶·' + (level - 4) + '星';
    },
    partners: [
        { id: 'nao', name: '曉', icon: '🐱', desc: '沉默寡言的少女刺客，喜歡烤肉與烤魚', likes: ['meat_bun', 'grilled_fish'], atkRate: 0.45, skillName: '雙影突刺', color: '#9b6bd0' },
        { id: 'minori', name: '米諾莉', icon: '🌸', desc: '溫柔的見習冒險者，喜歡甜食與熱湯', likes: ['wisdom_cake', 'hot_soup'], atkRate: 0.35, skillName: '星光箭', color: '#e8963c' },
        { id: 'freya', name: '芙蕾雅', icon: '❄️', desc: '來自雪之遺跡的冰法師，鍾愛魔力水晶', likes: ['magic_crystal', 'ice_crystal'], atkRate: 0.55, skillName: '冰霜之刃', color: '#4aa8e8' },
        { id: 'seraya', name: '絲蕾婭', icon: '⚔️', desc: '聖騎士團的見習騎士，喜歡盛宴美食', likes: ['power_meal', 'hero_feast'], atkRate: 0.5, skillName: '聖光斬', color: '#e8c84a' }
    ],

    // ==================== 育儿系统（v2.0.1） ====================
    // 结婚后可迎接新生命（女儿），婴儿期需陪伴成长，儿童期加入战斗共同升级
    childGirlNames: ['露娜', '艾莉絲', '莉莉', '米拉', '雪莉', '妮娜', '瑟菲亞', '小梅'],
    childStages: [
        { id: 'baby', name: '嬰兒', icon: '👶', need: 3, desc: '剛出生的女兒，需要父母陪伴餵養' },
        { id: 'toddler', name: '幼女', icon: '🧒', need: 3, desc: '搖搖晃晃學走路的女兒，開始牙牙學語' },
        { id: 'child', name: '兒童', icon: '👧', need: 0, desc: '能與父母並肩作戰的小冒險家！' }
    ],
    // 孩子经验曲线（与父母共同战斗成长）
    childExpForLevel: function(level) {
        return Math.floor(60 * Math.pow(1.12, level - 1));
    },
    // 孩子攻击成长（随等级提升）
    childAtkRate: function(level) {
        return 0.25 + level * 0.02;
    },
    childAssistChance: 0.4,
    childBattleLines: ['「爸爸加油！」', '「看我的厲害！」', '「我也要幫忙打怪！」', '「哼哼，我才不怕呢！」', '「媽媽教過我的招式！」', '「女兒來啦～！」'],
    // v2.5.0：怀孕时间（挂机/在线每1秒+1，需要600秒=10分钟可分娩；可用金币立即分娩）
    pregnancyNeedSec: 600,
    pregnancySpeedupCost: 200,
    // v3.1.0：子女无上限（大家庭世代繁衍，不再限制数量）
    maxChildren: 999,
    // v3.1.0：儿女成年结婚（儿童Lv.10可成年，成婚后继续生儿育女，扩大家族）
    childAdultLevel: 10,
    childMarriageCost: 1000,
    childPregnancyNeedSec: 300,
    childPregnancySpeedupCost: 150,
    // 成婚配偶（幻境神话世界观：圆桌会议/西风旅团/自由都市同盟等年轻冒险者）
    childSpousePool: [
        { name: '西風旅團的年輕騎士', icon: '🤺' },
        { name: '三日月同盟的見習魔導士', icon: '🧙' },
        { name: '黑劍騎士團的見習劍士', icon: '⚔️' },
        { name: '洛德立克商會的商隊護衛', icon: '🛡️' },
        { name: '放蕩者的茶會吟遊詩人', icon: '🎻' },
        { name: 'D.D.D.的突擊隊員', icon: '🪖' }
    ],

    // ==================== v3.0.0 家族系统：四维属性 ====================
    // 攻击/防御/敏捷(闪避)/幸运(暴击+掉落)。升级获得属性点自由分配
    attrs: {
        atk: { name: '攻擊', icon: '⚔️', desc: '每點+2 攻擊力', perPoint: 2 },
        def: { name: '防禦', icon: '🛡️', desc: '每點+2 防禦力', perPoint: 2 },
        agi: { name: '敏捷', icon: '💨', desc: '每點+0.8% 閃避率', perPoint: 0.008 },
        luk: { name: '幸運', icon: '🍀', desc: '每點+1% 暴擊率與+0.5% 掉落率', perPoint: 0.01, dropRate: 0.005 }
    },
    attrPointsPerLevel: 5,     // 主角每升1级获得属性点
    attrPointsPerLevelFamily: 3, // 妻子/儿女每升1级获得属性点
    agiDodgeCap: 0.4,          // 闪避率上限40%
    lukCritCap: 0.5,           // 暴击率上限50%

    // 妻子的生活职业（结婚后妻子可为家人制作武器装备）
    partnerLifeClasses: {
        nao: 'smith',      // 曉 → 鍛造師
        minori: 'chef',    // 米諾莉 → 廚師
        freya: 'herbalist',// 芙蕾雅 → 藥草師
        seraya: 'smith'    // 絲蕾婭 → 鍛造師
    },

    // 儿女职业技能（儿童期随等级习得，战斗中使用）
    childJobSkills: [
        { id: 'little_slash', name: '小小劍氣', icon: '🌟', unlockLevel: 1, desc: '30%機率造成2倍傷害的劍氣' },
        { id: 'heal_light', name: '治癒之光', icon: '💚', unlockLevel: 5, desc: '戰鬥結束後恢復全家人少量HP' },
        { id: 'star_bolt', name: '星光術', icon: '🌠', unlockLevel: 10, desc: '40%機率造成2.5倍傷害的星光衝擊' }
    ],
    // 儿女生活技能：儿童期可帮忙采集（挂机中）
    childLifeSkills: [
        { id: 'gather_helper', name: '採集幫手', icon: '🧺', desc: '掛機採集時，女兒們有30%機率額外幫你採集材料' },
        { id: 'mini_cook', name: '小小廚師', icon: '🍲', desc: '掛機戰鬥後，為家人恢復少量生命值（每10秒 +5% HP）' },
        { id: 'apprentice_smith', name: '見習鐵匠', icon: '🔨', desc: '掛機戰鬥時，額外造成 15% 攻擊力的傷害' },
        { id: 'herb_helper', name: '藥草助手', icon: '🌿', desc: '全隊掉落率提升 5%，更容易獲得稀有材料' }
    ],
    // v3.5.0：儿女出生时随机分配的生活职业
    childLifeClassKeys: ['cook', 'smith', 'herbalist', 'tracker'],

    // 家族成员HP/MP成长
    familyGrowth: {
        partnerBaseHp: 80, partnerHpPerLv: 22, partnerBaseMp: 40, partnerMpPerLv: 8,
        childBaseHp: 50, childHpPerLv: 18, childBaseMp: 30, childMpPerLv: 6
    },

    // ==================== 公会系统（《记录的地平线》中的公会） ====================
    // buff.type: gold(金币+%) / atk(攻击+%) / exp(经验+%) / def(防御+%)
    // 公会每升1级，效果提升50%
    guilds: [
        { id: 'three_moon', name: '三日月同盟', icon: '🌙', desc: '秋叶原的小公会，重视伙伴情谊', buff: { type: 'gold', value: 0.1 } },
        { id: 'silver_sword', name: '银剑', icon: '⚔️', desc: '由精锐冒险者组成的战斗公会', buff: { type: 'atk', value: 0.08 } },
        { id: 'tea_party', name: '放荡者的茶会', icon: '🍵', desc: '传说级的传奇公会', buff: { type: 'exp', value: 0.1 } },
        { id: 'ddd', name: 'D.D.D', icon: '🛡️', desc: '拥有不破之名的防御公会', buff: { type: 'def', value: 0.12 } },
        { id: 'west_wind', name: '西风旅团', icon: '🌬️', desc: '在大陆四处探索的旅团', buff: { type: 'gold', value: 0.15 } },
        { id: 'black_sword', name: '黑剑骑士团', icon: '🗡️', desc: '以重骑兵闻名的骑士公会', buff: { type: 'atk', value: 0.12 } }
    ],
    // 公会升级所需贡献
    guildContributionNeed: function(level) {
        return Math.floor(80 * Math.pow(1.4, level - 1));
    },

    // v3.4.0：公会贡献兑换（稀有装备 / 永久属性加成）
    guildRewards: [
        { id: 'gr_divine', name: '神聖之刃', icon: '⚔️', cost: 500, type: 'item', itemId: 'divine_blade', desc: '神域铸就的圣剑（攻击+50）' },
        { id: 'gr_abyss', name: '深淵鎧甲', icon: '🛡️', cost: 700, type: 'item', itemId: 'abyss_armor', desc: '深渊黑铁重铠（防御+40，生命+80）' },
        { id: 'gr_genesis', name: '創世之劍', icon: '🗡️', cost: 3000, type: 'item', itemId: 'genesis_sword', desc: '凝聚创世法则的终极神兵（攻击+100）' },
        { id: 'gr_atk', name: '力量祝福', icon: '💪', cost: 800, type: 'buff', buff: { atk: 0.05 }, desc: '永久攻击力 +5%' },
        { id: 'gr_def', name: '守護祝福', icon: '🧱', cost: 800, type: 'buff', buff: { def: 0.05 }, desc: '永久防御力 +5%' },
        { id: 'gr_gold', name: '財富祝福', icon: '💰', cost: 600, type: 'buff', buff: { gold: 0.1 }, desc: '永久金币收益 +10%' }
    ],

    // v3.4.0：世界BOSS（巨型血量，挂机/在线累积伤害，击杀发大奖）
    worldBosses: [
        { id: 'wb_abyss_king', name: '深淵之王', icon: '😈', hp: 500000, atk: 260, def: 120, respawnSec: 900, reward: { itemId: 'dark_crystal', count: 3, gold: 30000, exp: 80000 }, desc: '从深渊裂缝爬出的魔王，拥有毁灭级生命力' },
        { id: 'wb_star_dragon', name: '星海龍神', icon: '🐲', hp: 3000000, atk: 420, def: 210, respawnSec: 1800, reward: { itemId: 'star_soul', count: 4, gold: 200000, exp: 600000 }, desc: '盘踞星海的神龙，世界BOSS中的霸主' },
        { id: 'wb_supreme', name: '至高創世神', icon: '☀️', hp: 12000000, atk: 700, def: 380, respawnSec: 3600, reward: { itemId: 'cosmos_fragment', count: 3, gold: 1000000, exp: 3000000 }, desc: '幻境神话的最终神明，挑战整个世界的存在' }
    ],

    // v3.4.0：家人用金币学习更多生活技能（每多学一个更贵）
    familyLifeLearnCost: function(learnedCount) {
        return 150 * (learnedCount + 1);
    },

    // ==================== 商人（商店）：用金币购买道具 ====================
    shopItems: [
        { itemId: 'hp_potion', price: 15 },
        { itemId: 'mp_potion', price: 15 },
        { itemId: 'meat_bun', price: 8 },
        { itemId: 'super_potion', price: 50 },
        { itemId: 'strength_elixir', price: 80 },
        { itemId: 'hot_soup', price: 30 },
        { itemId: 'iron_sword', price: 60 },
        { itemId: 'iron_armor', price: 70 },
        { itemId: 'magic_staff', price: 150 },
        { itemId: 'frost_sword', price: 150 },
        { itemId: 'snow_robe', price: 140 },
        { itemId: 'dragon_armor', price: 250 }
    ],

    // ==================== 商城：金币兑换经验/金币/宝箱 ====================
    mallItems: [
        { id: 'battle_exp_scroll', name: '战斗经验卷', icon: '📜', price: 80, desc: '立即获得 50 点战斗经验' },
        { id: 'life_exp_scroll', name: '生活经验卷', icon: '📖', price: 60, desc: '立即获得 50 点生活经验' },
        { id: 'gold_pouch', name: '金币袋', icon: '💰', price: 90, desc: '立即获得 100 金币' },
        { id: 'full_pack', name: '补给礼包', icon: '🎒', price: 40, desc: '完全恢复生命与法力' },
        { id: 'mystery_box', name: '神秘宝箱', icon: '🎁', price: 120, desc: '随机开出装备、材料或药水' },
        // ===== v3.6.0 元素装备（金币直购，后期金币消耗） =====
        { id: 'buy_flame_blade', name: '烈焰劍', icon: '🔥', price: 5000, desc: '火屬性攻擊+40，克制草系', itemId: 'flame_blade' },
        { id: 'buy_frost_lance', name: '冰霜長槍', icon: '❄️', price: 5000, desc: '水屬性攻擊+40，克制火系', itemId: 'frost_lance' },
        { id: 'buy_verdant_bow', name: '翠綠之弓', icon: '🏹', price: 5000, desc: '草屬性攻擊+40，克制水系', itemId: 'verdant_bow' },
        { id: 'buy_holy_staff', name: '聖光之杖', icon: '✨', price: 5000, desc: '光屬性攻擊+40，克制暗系', itemId: 'holy_staff' },
        { id: 'buy_shadow_blade', name: '暗影之刃', icon: '🌑', price: 5000, desc: '暗屬性攻擊+40，克制光系', itemId: 'shadow_blade' },
        { id: 'buy_elemental_crown', name: '元素皇冠', icon: '👑', price: 12000, desc: '飾品：五屬性攻擊各+25，攻擊+30', itemId: 'elemental_crown' },
        { id: 'buy_radiant_armor', name: '光輝聖鎧', icon: '☀️', price: 8000, desc: '防禦+80，光屬性攻擊+30', itemId: 'radiant_armor' }
    ],
    // 神秘宝箱掉落表
    mysteryBoxDrops: [
        { itemId: 'iron_sword', chance: 0.15 },
        { itemId: 'steel_sword', chance: 0.1 },
        { itemId: 'iron_armor', chance: 0.15 },
        { itemId: 'magic_staff', chance: 0.08 },
        { itemId: 'dragon_armor', chance: 0.05 },
        { itemId: 'magic_crystal', chance: 0.12 },
        { itemId: 'griffon_feather', chance: 0.12 },
        { itemId: 'frost_sword', chance: 0.06 },
        { itemId: 'snow_robe', chance: 0.08 },
        { itemId: 'super_potion', chance: 0.15 },
        { itemId: 'phoenix_tear', chance: 0.08 }
    ]
};
