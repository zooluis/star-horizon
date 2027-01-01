/* ============================================================
 * 星之地平线 - 星語（AI 敘事引擎）v1.0
 * 作用：為「相識 → 追求 → 約會 → 婚禮 → 懷孕 → 分娩 → 成長 → 女兒出嫁 → 孫輩」
 *       這條家族線生成帶場景、台詞與祝福的敘事文本，並累積成家族編年史。
 *
 * 說明：本引擎完全離線運行（規則 + 狀態 + 權重 + 去重），不依賴任何網絡或 API Key，
 *       因為遊戲的 CSP 只允許 'self'，且要保證斷網可玩。
 *       日後若想接真的大模型，可呼叫 AINarrator.setGenerator(fn) 換掉文本生成器。
 *
 * 載入順序：必須在 js/game.js 之後（建議緊接在 js/optimize.js 之後）。
 * 停用方式：刪除 index.html 中對本檔的引用即可，遊戲其餘功能不受影響。
 * ============================================================ */
(function (global) {
    'use strict';

    // 注意：game.js 用 `const Game` 宣告，不會掛到 window 上，
    // 所以這裡直接引用全域詞法綁定 Game，不可寫成 window.Game。
    if (typeof Game === 'undefined' || !Game || Game.__aiNarrator) return;

    var CHRONICLE_KEY = 'starHorizonChronicleV1';
    var CHRONICLE_MAX = 300;

    // ==================== 文本素材 ====================
    var WEATHER = ['薄霧的清晨', '午後的微風', '斜陽下的黃昏', '星子初上的夜晚', '細雨剛停的時刻', '爐火正旺的深夜'];
    var SCENT = ['藥草與鐵鏽的氣味', '剛出爐的麵包香', '雨後泥土的味道', '舊書頁與蠟燭的氣息', '海風帶來的鹹味'];

    // 每個階段：scene（旁白） / say（台詞） / close（收束）
    var BANK = {
        meet: {
            scene: [
                '在{zone}的{weather}，你第一次真正看清{icon}{wife}的眼睛——那裡面有一種不肯認輸的光。',
                '{weather}，{zone}的風把{scent}吹到你身上。{icon}{wife}正低頭整理裝備，抬頭時剛好與你對上視線。',
                '你在{zone}的補給攤前遇見{icon}{wife}。她剛剛結束一場不順利的委託，護腕上還留著擦痕。',
                '公會告示板前擠滿了人，{icon}{wife}伸手替你按住被風掀起的委託單，指尖停了一瞬。',
                '{weather}，你從{zone}回來，{icon}{wife}坐在石階上擦拭武器，隨口問你：「今天的怪物，難打嗎？」',
                '大地人小孩追著一隻走失的羊跑過{zone}，你和{icon}{wife}同時伸手去攔，肩膀撞在一起。'
            ],
            say: [
                '「你也是冒險者？……那正好，我需要一個不會在關鍵時刻跑掉的人。」',
                '「別誤會，我只是覺得你看起來還算可靠。」',
                '「下次出團，記得叫我。我不想再一個人扛完整條走廊。」',
                '「你的裝備保養得不錯。這種人通常活得比較久。」',
                '「我叫{icon}{wife}。名字記住了，別再叫我『喂』。」'
            ],
            close: [
                '你把她的名字在心裡念了一遍，忽然覺得這座城市沒那麼空。',
                '那一刻你意識到，冒險者的日子裡，也可以有別的東西。',
                '你沒有多說什麼，只是記下了她下次出團的時間。'
            ]
        },
        gift: {
            scene: [
                '你把{icon}{wife}喜歡的東西遞過去，她愣了半秒才接住，耳朵有點紅。',
                '趁她整理背包，你把禮物塞進她側袋。她發現時，已經走出三條街。',
                '你把東西放在她手邊，假裝只是順手。她卻把它收得很仔細。',
                '{weather}，你在{zone}的攤位前挑了最久的一件，最後還是選了她提過的那個。'
            ],
            say: [
                '「……你怎麼知道我想要這個？」',
                '「謝謝。下次別亂花錢，冒險者的金幣是要留著買命的。」',
                '「收下了。作為回禮，下次戰鬥我站你前面。」',
                '「這種東西，你自己也捨不得買吧。」'
            ],
            close: [
                '她把禮物收進貼身的口袋，沒有再說什麼。',
                '你看著她小心翼翼的樣子，覺得這筆錢花得很值。',
                '那天之後，她看你的眼神鬆了一點。'
            ]
        },
        date: {
            scene: [
                '你和{icon}{wife}在{zone}外的小路上走了很久，{weather}把影子拉得很長。',
                '你們在酒館坐到打烊，{scent}混在一起，誰也沒提明天要出團。',
                '{weather}，你們沿著城牆慢慢走。她講起自己第一次任務時把劍掉進河裡的事。',
                '你請她吃了一頓不算便宜晚飯，她一邊說浪費，一邊把盤子吃得乾乾淨淨。',
                '你們在{zone}的高處看城裡亮燈，{icon}{wife}把披風分了一半給你。'
            ],
            say: [
                '「今天……還不錯。就當我說的，別得意。」',
                '「你有沒有想過，如果那天的大災難沒有發生，我們會在做什麼？」',
                '「我不太會說好聽的話。但跟你出團，我放心。」',
                '「下次換我請。別用那種表情看我，我也有錢。」',
                '「喂，走慢一點。我又不會消失。」'
            ],
            close: [
                '回去的路上你們都沒說話，但腳步一直同步。',
                '分開時她回頭看了你一眼，那一眼比任何一句話都清楚。',
                '你在門口站了一會兒才進去，心裡盤算著下次要帶她去哪裡。'
            ]
        },
        wedding: {
            scene: [
                '秋葉原的小教堂臨時借來當禮堂，{icon}{wife}穿著借來的禮服，笑得比任何一場勝仗都亮。',
                '沒有祭司，沒有樂隊。你們在公會夥伴的起鬨聲裡交換了戒指，{weather}剛好落在窗上。',
                '婚禮辦在{zone}邊上的小酒館，桌子不夠，大家擠在一起舉杯。',
                '她把武器靠在禮堂門邊，說今天不帶劍。你在那一刻忽然有點想哭。',
                '宣誓的時候她卡詞了，索性直接說：「總之，以後我跟你一隊。」'
            ],
            say: [
                '「說好了，不管是打怪還是過日子，都不准一個人扛。」',
                '「我不擅長這個……但你若敢先死，我會把你從冥界拖回來罵一頓。」',
                '「以後你的血我來補，你的背我來守。」',
                '「從今天起，我不只是你的隊友。」'
            ],
            close: [
                '酒館的燈亮到很晚，你們的家開始有了名字。',
                '那晚城裡很吵，你卻只聽見自己的心跳。',
                '你把戒指戴好，覺得手上多了一份重量，也多了底氣。'
            ]
        },
        pregnant: {
            scene: [
                '{icon}{wife}把這個消息說出口時，手一直按在小腹上，像怕聲音太大會嚇到誰。',
                '醫館的藥草師笑著道喜，{icon}{wife}卻先看了你一眼，確認你臉上是高興而不是慌。',
                '{weather}，她站在窗邊很久，最後轉身說：「我們要有孩子了。」',
                '她把你的手拉過來放在自己肚子上，什麼也沒說。',
                '消息傳到公會，夥伴們起鬨要辦酒。她紅著臉把所有人趕了出去。'
            ],
            say: [
                '「我查過了，冒險者的孩子也能健康長大。……我查了很多次。」',
                '「從今天起，我不接危險的委託了。你也不許。」',
                '「你說，她會像你還是像我？」',
                '「別緊張。你打仗都沒這麼緊張。」'
            ],
            close: [
                '你開始計算每一次出團的時間，算得比算金幣還仔細。',
                '那天晚上你把武器擦了三遍，卻一夜沒睡好。',
                '家裡多了一個人的份量，連空氣都變得小心起來。'
            ]
        },
        birth: {
            scene: [
                '產婆把孩子抱出來的時候，{icon}{wife}已經累得說不出話，卻還伸手要抱。',
                '天快亮時，一聲哭聲劃破屋子。你在門外站了整夜，手心全是汗。',
                '爐火燒到最後一根柴，孩子終於來了。她握著拳頭，像剛打完一場仗。',
                '{weather}，屋子裡擠滿了來幫忙的鄰居。孩子被裹在舊披風裡，睡得安穩。',
                '你被允許進去時，{icon}{wife}正低頭看著懷裡的小東西，眼神軟得不像她。'
            ],
            say: [
                '「你看，她的手好小。」',
                '「像你，眉頭皺起來一模一樣。」',
                '「抱穩一點……對，就是這樣。」',
                '「名字我已經想好了。你負責記住。」',
                '「以後她要叫你爸爸了。」'
            ],
            close: [
                '你抱著她，忽然明白自己這些年到底在為什麼打仗。',
                '那一刻屋外的風聲都遠了，只剩下三個人的呼吸。',
                '你把她的小手握進掌心，很小，很熱。'
            ]
        },
        grow: {
            scene: [
                '{child}學會走路的那天，整整摔了十七次，第十八次撲進你懷裡。',
                '{child}把木劍揮得亂七八糟，卻堅持要和你「對打」，{icon}{wife}在旁邊笑得直不起腰。',
                '你教{child}辨認藥草，她記不住名字，卻記住了哪一種會割手。',
                '{child}第一次跟你出城，全程抓著你的披風，回來後說「下次我要走前面」。',
                '{weather}，{child}把攢下來的糖塞給你，說：「爸爸出團要吃飽。」'
            ],
            say: [
                '「爸爸，等我長大，我保護你和媽媽。」',
                '「這個我會！我看了很多次！」',
                '「我以後也要當冒險者，比你們都厲害。」',
                '「媽媽說你以前很笨，是真的嗎？」'
            ],
            close: [
                '你摸她的頭，心裡想：慢一點長大也沒關係。',
                '那天你難得沒有出團，陪她玩到天黑。',
                '她把你的手拉得很緊，像怕你下一秒就消失。'
            ]
        },
        daughter_wedding: {
            scene: [
                '{child}穿著禮服站在門口，{icon}{wife}替她整理頭紗，手抖得比女兒還厲害。',
                '婚禮辦在公會大廳，{spouse}緊張到把誓詞念錯兩次，全場笑成一片。',
                '{child}把佩劍交給{spouse}保管，說：「這是我們家的規矩。」',
                '你把她的手交出去時，忽然想起她第一次抓你手指的樣子。',
                '酒過三巡，{child}跑過來抱了你一下，什麼都沒說就跑了。'
            ],
            say: [
                '「爸，我走了。但我還是會回來蹭飯的。」',
                '「你別擔心，他打不過我。」',
                '「謝謝你當年沒有逼我留下。」',
                '「以後換我保護這個家。」'
            ],
            close: [
                '你站在門口看她的背影，直到街角轉彎。',
                '屋裡忽然安靜下來，你才發現她真的長大了。',
                '那一晚你喝了很多，卻一直笑著。'
            ]
        },
        grandchild_pregnant: {
            scene: [
                '{child}寫信回來，字跡很急，說她有了孩子。你把信讀了三遍才放下。',
                '{child}和{spouse}一起回來報喜，{icon}{wife}當場把廚房翻了出來。',
                '消息傳來時你正在擦劍，手停在半空很久，然後笑了。',
                '{weather}，{child}坐在院子裡，摸著肚子說：「原來媽媽當年是這種心情。」'
            ],
            say: [
                '「爸，你要當外公了。……你別哭啊。」',
                '「名字我想自己取，這次不許你插手。」',
                '「我會好好生下她，就像媽媽當年一樣。」'
            ],
            close: [
                '你開始盤算要給外孫女準備什麼，比當年準備出團還認真。',
                '那天夜裡，屋子裡的燈比平常多亮了一盞。',
                '你把舊搖籃從倉庫翻出來，擦了很久。'
            ]
        },
        grandchild_birth: {
            scene: [
                '第三代的哭聲響起時，{child}累得睡著了，{icon}{wife}抱著孩子不肯放手。',
                '你站在院子裡，聽見屋內傳來一聲細細的哭，忽然覺得這些年的風霜都值了。',
                '{spouse}跑出來報喜，話都說不完整。你拍了拍他的肩，自己也說不出話。',
                '孩子被抱出來給你看，皺巴巴的，卻握著拳頭，跟她母親小時候一樣。'
            ],
            say: [
                '「外公，抱一下？」',
                '「你看，她的手跟你一樣大。」',
                '「我們家的第三代，來了。」'
            ],
            close: [
                '你低頭看著她，忽然明白「家族」這兩個字是怎麼寫的。',
                '屋裡很吵，你卻只聽見自己的心跳，跟很多年前一樣。',
                '你把她抱在懷裡，像抱著整個家族的下一個世代。'
            ]
        }
    };

    var PHASE_META = {
        meet: { icon: '💘', title: '初識', log: '💘 星語：' },
        gift: { icon: '🎁', title: '心意', log: '🎁 星語：' },
        date: { icon: '💕', title: '約會', log: '💕 星語：' },
        wedding: { icon: '💍', title: '婚禮', log: '💍 星語：' },
        pregnant: { icon: '🤰', title: '有喜', log: '🤰 星語：' },
        birth: { icon: '🍼', title: '新生', log: '🍼 星語：' },
        grow: { icon: '🧒', title: '成長', log: '🧒 星語：' },
        daughter_wedding: { icon: '💒', title: '出嫁', log: '💒 星語：' },
        grandchild_pregnant: { icon: '🤰', title: '第三代', log: '🤰 星語：' },
        grandchild_birth: { icon: '👶', title: '孫輩', log: '👶 星語：' }
    };

    // ==================== 狀態與工具 ====================
    var recent = {};        // 各階段最近用過的文案索引，避免短時間重複
    var customGenerator = null;

    function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

    function pickFresh(phase, arr) {
        if (!arr || !arr.length) return '';
        var used = recent[phase] || (recent[phase] = []);
        var pool = [];
        for (var i = 0; i < arr.length; i++) {
            if (used.indexOf(i) === -1) pool.push(i);
        }
        if (!pool.length) { used.length = 0; pool = arr.map(function (_, i) { return i; }); }
        var idx = pick(pool);
        used.push(idx);
        while (used.length > Math.min(3, arr.length - 1)) used.shift();
        return arr[idx];
    }

    function fill(tpl, ctx) {
        return String(tpl).replace(/\{(\w+)\}/g, function (m, k) {
            return ctx[k] != null ? ctx[k] : m;
        });
    }

    function zoneName() {
        try {
            var id = Game.state.zoneId;
            var z = global.GameData && GameData.zones && GameData.zones.filter(function (x) { return x.id === id; })[0];
            return z ? z.name : '城外';
        } catch (e) { return '城外'; }
    }

    function buildContext(extra) {
        var s = (Game && Game.state) || {};
        var p = s.player || {};
        var wives = (s.partners || []).filter(function (x) { return x.married; });
        var days = Math.floor(((s.idle && s.idle.seconds) || 0) / 86400) + 1;
        var ctx = {
            player: p.name || '冒險者',
            gold: p.gold || 0,
            level: p.battleLevel || 1,
            zone: zoneName(),
            weather: pick(WEATHER),
            scent: pick(SCENT),
            day: days,
            n: (s.children || []).length,
            wives: wives.length,
            wife: '她',
            icon: '',
            child: '孩子',
            spouse: '女婿'
        };
        if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) ctx[k] = extra[k];
        return ctx;
    }

    // ==================== 編年史存取 ====================
    var chronicle = [];
    try {
        var raw = global.localStorage && localStorage.getItem(CHRONICLE_KEY);
        if (raw) chronicle = JSON.parse(raw) || [];
        if (!Array.isArray(chronicle)) chronicle = [];
    } catch (e) { chronicle = []; }

    function saveChronicle() {
        try {
            if (chronicle.length > CHRONICLE_MAX) chronicle = chronicle.slice(-CHRONICLE_MAX);
            localStorage.setItem(CHRONICLE_KEY, JSON.stringify(chronicle));
        } catch (e) {
            // 容量不足時保留最近 30 條，不影響遊戲主存檔
            try {
                chronicle = chronicle.slice(-30);
                localStorage.setItem(CHRONICLE_KEY, JSON.stringify(chronicle));
            } catch (e2) { /* 放棄寫入，內存中仍可閱讀 */ }
        }
    }

    function addChronicle(phase, ctx, text) {
        var meta = PHASE_META[phase] || { icon: '📖', title: '記事' };
        chronicle.push({
            t: Date.now(),
            day: ctx.day,
            icon: meta.icon,
            phase: phase,
            title: meta.title,
            text: text
        });
        saveChronicle();
    }

    // ==================== 核心：生成敘事 ====================
    // 每個階段「這段故事的主角」是誰：妻子相關 / 女兒相關
    var NAME_SLOT = {
        meet: 'wife', gift: 'wife', date: 'wife', wedding: 'wife', pregnant: 'wife', birth: 'wife',
        grow: 'child', daughter_wedding: 'child', grandchild_pregnant: 'child', grandchild_birth: 'child'
    };

    function compose(phase, ctx) {
        var b = BANK[phase];
        if (!b) return null;
        var scene = fill(pickFresh(phase + ':s', b.scene), ctx);
        var say = fill(pickFresh(phase + ':d', b.say), ctx);
        var close = fill(pickFresh(phase + ':c', b.close), ctx);

        // 保證敘事裡一定出現這段故事的主角名字：
        // 若三段文案都沒提到她，就在台詞後面加上說話人署名（自然的小說體）。
        var slot = NAME_SLOT[phase];
        var who = slot ? ctx[slot] : '';
        if (who && who !== '她' && who !== '孩子' && (scene + say + close).indexOf(who) === -1) {
            say = say + '\n　　——' + (ctx.icon || '') + who;
        }
        return { scene: scene, say: say, close: close };
    }

    function narrate(phase, extra) {
        var ctx = buildContext(extra);
        var out = compose(phase, ctx);
        if (!out) return null;

        var text = out.scene + out.say + out.close; // 給編年史與日誌的純文字

        // 1) 寫入家族編年史
        addChronicle(phase, ctx, out.scene + '\n' + out.say);

        // 2) 彈窗內追加「星語」區塊（若當下正好有彈窗）
        appendToModal(out, phase);

        // 3) 戰鬥日誌一行摘要（避免刷屏，只取場景句）
        try {
            var meta = PHASE_META[phase] || { log: '📖 星語：' };
            Game.addBattleLog(meta.log + out.scene, 'log-story');
        } catch (e) { /* 日誌區不存在時忽略 */ }

        return { phase: phase, text: text, parts: out, ctx: ctx };
    }

    function appendToModal(out, phase) {
        if (typeof document === 'undefined') return;
        var overlay = document.getElementById('modal-overlay');
        var body = document.getElementById('modal-body');
        if (!overlay || !body) return;
        if (!overlay.classList || !overlay.classList.contains('active')) return;
        if (body.querySelector && body.querySelector('.ai-narrator-block')) return;

        var meta = PHASE_META[phase] || { icon: '📖', title: '記事' };
        var block = document.createElement('div');
        block.className = 'ai-narrator-block';
        block.innerHTML =
            '<span class="ai-tag">📖 星語 · ' + meta.title + '</span>' +
            '<div class="ai-scene">' + escapeHtml(out.scene) + '</div>' +
            '<div class="ai-say">' + escapeHtml(out.say) + '</div>' +
            '<div class="ai-close">' + escapeHtml(out.close) + '</div>';
        body.appendChild(block);
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"]/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
        });
    }

    // ==================== 掛鉤到遊戲事件 ====================
    function childNameAt(i) {
        var c = (Game.state.children || [])[i];
        return c ? c.name : '孩子';
    }

    function wrap(name, phase, extraFn) {
        var orig = Game[name];
        if (typeof orig !== 'function' || orig.__aiWrapped) return;
        var wrapped = function () {
            var before = {
                children: (Game.state.children || []).length,
                partners: (Game.state.partners || []).length,
                pregnancies: (Game.state.pregnancies || []).length,
                childPregnancies: (Game.state.childPregnancies || []).length,
                pregNames: (Game.state.pregnancies || []).map(function (p) { return p.wifeName; }),
                stages: (Game.state.children || []).map(function (c) { return c.stage; })
            };
            var result = orig.apply(this, arguments);
            try {
                var extra = extraFn ? extraFn(arguments, before, this) : null;
                if (extra !== false) narrate(phase, extra);
            } catch (e) {
                if (global.console) console.warn('[星語] 敘事生成失敗', e);
            }
            return result;
        };
        wrapped.__aiWrapped = true;
        Game[name] = wrapped;
    }

    function partnerInfo(pid) {
        var pd = (global.GameData && GameData.partners || []).filter(function (x) { return x.id === pid; })[0];
        return { wife: pd ? pd.name : '她', icon: pd ? pd.icon : '' };
    }

    function lastChild() {
        var cs = Game.state.children || [];
        var c = cs[cs.length - 1];
        return c ? { child: c.name } : {};
    }

    function attach() {
        if (Game.__aiNarrator) return;

        // 相識（只有新加入的對象才敘事）
        wrap('choosePartner', 'meet', function (args, before) {
            if ((Game.state.partners || []).length <= before.partners) return false;
            return partnerInfo(args[0]);
        });
        // 送禮
        wrap('doSendGift', 'gift', function () {
            var pt = Game.getFocusPartner && Game.getFocusPartner();
            return pt ? partnerInfo(pt.id) : null;
        });
        // 約會
        wrap('goDate', 'date', function () {
            var pt = Game.getFocusPartner && Game.getFocusPartner();
            return pt ? partnerInfo(pt.id) : null;
        });
        // 婚禮
        wrap('marryPartner', 'wedding', function () {
            var pt = Game.getFocusPartner && Game.getFocusPartner();
            return pt ? partnerInfo(pt.id) : null;
        });
        // 懷孕（孕期沒有增加就代表操作失敗，不敘事）
        wrap('startPregnancy', 'pregnant', function (args, before) {
            var pgs = Game.state.pregnancies || [];
            if (pgs.length <= before.pregnancies) return false;
            var last = pgs[pgs.length - 1];
            var id = last ? last.wifeId : args[0];
            return id ? partnerInfo(id) : null;
        });
        // 分娩（自動或加速）：只有孩子數量真的增加才敘事
        wrap('giveBirth', 'birth', function (args, before) {
            var cs = Game.state.children || [];
            if (cs.length <= before.children) return false;
            var c = cs[cs.length - 1];
            return { wife: before.pregNames[0] || '她', child: c ? c.name : '孩子' };
        });
        // 陪伴成長（只在階段晉升時敘事，避免每次餵飯都刷）
        wrap('careChild', 'grow', function (args, before) {
            var idx = args[0];
            var after = Game.state.children[idx];
            if (!after) return false;
            if (before.stages[idx] === after.stage) return false; // 只在成長階段晉升時敘事
            return { child: after.name };
        });
        // 女兒出嫁
        wrap('marryAdultChild', 'daughter_wedding', function (args) {
            var c = Game.state.children[args[0]];
            if (!c || !c.married) return false;
            return { child: c.name, spouse: c.spouseName || '女婿' };
        });
        // 女兒懷孕（第三代）
        wrap('childPregnancyStart', 'grandchild_pregnant', function (args, before) {
            if ((Game.state.childPregnancies || []).length <= (before.childPregnancies || 0)) return false;
            var c = Game.state.children[args[0]];
            if (!c) return false;
            return { child: c.name, spouse: c.spouseName || '女婿' };
        });
        // 孫輩出生
        wrap('childGiveBirth', 'grandchild_birth', function (args, before) {
            var cs = Game.state.children || [];
            if (cs.length <= before.children) return false;
            var c = cs[cs.length - 1];
            if (!c || !c.grandchild) return false;
            return { child: c.parent || '女兒', grandchild: c.name };
        });

        Game.__aiNarrator = '1.0';
    }

    // ==================== 家族編年史 UI ====================
    function ensureStyle() {
        if (typeof document === 'undefined' || document.getElementById('ai-narrator-style')) return;
        var st = document.createElement('style');
        st.id = 'ai-narrator-style';
        st.textContent =
            '.ai-narrator-block{margin-top:14px;padding:12px 14px;border-left:3px solid #8b7bff;background:rgba(139,123,255,.10);border-radius:10px;font-size:13px;line-height:1.75;color:#e9e7ff;text-align:left;}' +
            '.ai-narrator-block .ai-tag{display:block;font-size:11px;letter-spacing:1px;opacity:.75;margin-bottom:6px;}' +
            '.ai-narrator-block .ai-say{display:block;margin:8px 0;color:#ffe7a3;}' +
            '.ai-narrator-block .ai-close{display:block;opacity:.9;}' +
            '.ai-chron-item{padding:10px 0;border-bottom:1px dashed rgba(255,255,255,.12);}' +
            '.ai-chron-item .ai-chron-head{font-size:12px;opacity:.7;margin-bottom:4px;}' +
            '.ai-chron-item .ai-chron-text{font-size:13px;line-height:1.7;white-space:pre-wrap;}';
        document.head.appendChild(st);
    }

    function statLine() {
        var s = Game.state || {};
        var wives = (s.partners || []).filter(function (x) { return x.married; }).length;
        var kids = (s.children || []).filter(function (c) { return !c.grandchild; }).length;
        var grand = (s.children || []).filter(function (c) { return c.grandchild; }).length;
        return '妻子 ' + wives + ' 人 · 女兒 ' + kids + ' 人 · 孫輩 ' + grand + ' 人 · 編年 ' + chronicle.length + ' 則';
    }

    function chronicleHtml() {
        var h = '<p style="font-size:12px;color:var(--text-dim);margin-bottom:10px;">' + escapeHtml(statLine()) + '</p>';
        if (!chronicle.length) {
            h += '<p class="empty-hint">還沒有故事。先去伴侶面板認識一個人吧。</p>';
        } else {
            var list = chronicle.slice(-40).slice().reverse();
            list.forEach(function (it) {
                var d = new Date(it.t);
                var day = it.day ? ('第 ' + it.day + ' 天 · ') : '';
                h += '<div class="ai-chron-item">' +
                    '<div class="ai-chron-head">' + it.icon + ' ' + escapeHtml(it.title || '') + ' · ' + day +
                    (isNaN(d.getTime()) ? '' : (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')) +
                    '</div>' +
                    '<div class="ai-chron-text">' + escapeHtml(it.text || '') + '</div>' +
                    '</div>';
            });
        }
        h += '<div style="display:flex;gap:8px;margin-top:14px;">' +
            '<button class="btn btn-primary" style="flex:1;" onclick="AINarrator.tellStory()">📖 讓星語講一段家史</button>' +
            '<button class="btn btn-secondary" style="flex:0 0 auto;" onclick="AINarrator.clearChronicle()">清空</button>' +
            '</div>';
        return h;
    }

    function openChronicle() {
        ensureStyle();
        if (Game.openWindow) {
            Game.openWindow('📖 家族編年史', chronicleHtml());
        } else if (Game.showModal) {
            Game.showModal('📖 家族編年史', chronicleHtml(), [{ text: '關閉', class: 'btn-secondary', action: function () { Game.closeModal(); } }]);
        }
    }

    // ==================== 家史長篇（回顧整個過程）====================
    function retrospect() {
        var s = Game.state || {};
        var p = s.player || {};
        var wives = (s.partners || []).filter(function (x) { return x.married; });
        var daughters = (s.children || []).filter(function (c) { return !c.grandchild; });
        var grands = (s.children || []).filter(function (c) { return c.grandchild; });
        var marriedDaughters = daughters.filter(function (c) { return c.married; });
        var paras = [];

        if (!wives.length && !daughters.length) {
            paras.push('星語翻遍了你的記錄，只找到一位還在路上的人——' + (p.name || '冒險者') +
                '，Lv.' + (p.battleLevel || 1) + '，口袋裡 ' + (p.gold || 0) + ' 枚金幣，家裡還沒有別人的腳印。');
            paras.push('故事還沒開始。去伴侶面板認識一個人，星語會替你把後面的每一頁寫下來。');
            return paras;
        }

        paras.push('這是' + (p.name || '冒險者') + '的家族記：' +
            '如今家中有' + wives.length + '位妻子、' + daughters.length + '位女兒' +
            (grands.length ? ('、' + grands.length + '位孫輩') : '') +
            ('，冒險等級 Lv.' + (p.battleLevel || 1)) + '。');

        if (wives.length) {
            var names = wives.map(function (w) {
                var pd = (global.GameData && GameData.partners || []).filter(function (x) { return x.id === w.id; })[0];
                return (pd ? pd.name : '她') + '（' + (global.GameData ? GameData.partnerLevelName(w.level) : '伴侶') + '）';
            }).join('、');
            paras.push('最初的相遇是從' + names + '開始的。那些約會、爭執與並肩的夜戰，最後都落在一枚不算貴的戒指上。' +
                '婚禮那天沒有樂隊，只有公會夥伴的起鬨，但她說「以後我跟你一隊」的時候，聲音很穩。');
        }

        if (daughters.length) {
            var first = daughters[0];
            paras.push('第一位女兒' + (first ? '「' + first.name + '」' : '') + '出生在一個' + pick(WEATHER) + '。' +
                '她學會走路時摔了很多次，學會揮劍時把木劍打斷過兩根。' +
                (daughters.filter(function (c) { return c.stage === 'child'; }).length ?
                    '如今能和你一起出團的女兒有' + daughters.filter(function (c) { return c.stage === 'child'; }).length + '位，' : '') +
                '家裡的餐桌早就坐不下了。');
        }

        if (marriedDaughters.length) {
            paras.push('女兒們陸續成年。' + marriedDaughters.length + '位已經出嫁，' +
                (grands.length ? ('帶回了' + grands.length + '個第三代成員。') : '各自建立了自己的小家庭。') +
                '你把她們的手交出去的時候，才明白當年那位產婆說的話：家族不是一支隊伍，是一條河。');
        } else if (daughters.length) {
            paras.push('女兒們還在長大，有人已經能獨當一面，有人還在你出門時抓著披風不放。' +
                '星語把它們都記下來了，等她們出嫁那天再翻給你聽。');
        }

        if (chronicle.length) {
            var last = chronicle[chronicle.length - 1];
            paras.push('編年史目前有' + chronicle.length + '則記事，最近一條是「' + (last.title || '記事') + '」。' +
                '再往後的日子，星語會繼續寫。');
        } else {
            paras.push('編年史還是空的——從下一場婚禮或下一次出生開始，星語會替你留下腳註。');
        }

        return paras;
    }

    function tellStory() {
        var paras = retrospect();
        var html = '<div class="ai-narrator-block" style="margin-top:0;">' +
            '<span class="ai-tag">📖 星語 · 家史</span>' +
            paras.map(function (t) { return '<p style="margin:8px 0;">' + escapeHtml(t) + '</p>'; }).join('') +
            '</div>';
        if (Game.openWindow) {
            Game.openWindow('📖 星語 · 家史', html);
        } else if (Game.showModal) {
            Game.showModal('📖 星語 · 家史', html, [{ text: '關閉', class: 'btn-secondary', action: function () { Game.closeModal(); } }]);
        }
    }

    // ==================== 選單入口 ====================
    function injectMenu() {
        if (typeof document === 'undefined') return;
        var list = document.querySelector('#menu-panel .menu-list');
        if (!list || list.querySelector('[data-menu="chronicle"]')) return;
        var item = document.createElement('div');
        item.className = 'menu-item';
        item.setAttribute('data-menu', 'chronicle');
        item.innerHTML = '<span class="menu-icon">📖</span><span class="menu-text">家族編年史</span>';
        list.appendChild(item);
    }

    function hookMenu() {
        var orig = Game.openMenu;
        if (typeof orig !== 'function' || orig.__aiMenu) return;
        var wrapped = function (menu) {
            if (menu === 'chronicle') { openChronicle(); return; }
            return orig.apply(this, arguments);
        };
        wrapped.__aiMenu = true;
        Game.openMenu = wrapped;
    }

    // ==================== 對外 API ====================
    var AINarrator = {
        version: '1.0',
        narrate: narrate,
        tellStory: tellStory,
        openChronicle: openChronicle,
        retrospect: retrospect,
        getChronicle: function () { return chronicle.slice(); },
        clearChronicle: function () {
            chronicle = [];
            saveChronicle();
            openChronicle();
        },
        // 若日後要接真的大模型：傳入 function(ctx, phase) → string 或 Promise<string>
        setGenerator: function (fn) {
            customGenerator = typeof fn === 'function' ? fn : null;
            return !!customGenerator;
        },
        // 手動觸發，方便測試：AINarrator.tryPhase('birth')
        tryPhase: function (phase, extra) { return narrate(phase, extra); }
    };

    // 接上自訂生成器時，覆寫 compose 的出口
    var rawCompose = compose;
    compose = function (phase, ctx) {
        if (!customGenerator) return rawCompose(phase, ctx);
        try {
            var r = customGenerator(ctx, phase);
            if (typeof r === 'string' && r.trim()) {
                return { scene: r.trim(), say: '', close: '' };
            }
        } catch (e) { /* 生成器失敗則退回內建素材 */ }
        return rawCompose(phase, ctx);
    };

    global.AINarrator = AINarrator;

    // ==================== 啟動 ====================
    function boot() {
        ensureStyle();
        injectMenu();
        hookMenu();
        attach();
        if (global.console) console.log('[星語] 敘事引擎已啟動，控制台可用 AINarrator.retrospect() 預覽家史');
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', boot);
        } else {
            setTimeout(boot, 0);
        }
        // Cordova 環境下 deviceready 可能晚於 DOM，重複呼叫是冪等的
        document.addEventListener('deviceready', boot, false);
    } else {
        boot();
    }
})(typeof window !== 'undefined' ? window : this);
