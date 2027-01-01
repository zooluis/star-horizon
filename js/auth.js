/* ============================================================
 * 星之地平线 - 网页端登录门面 v2.0
 * 登录方式：邮箱 + 验证码；首次验证通过后设置昵称与密码。
 *
 * 重要：纯静态站点（GitHub Pages）无法安全保存账号、也无法真正
 * 发送邮件验证码。真实账号体系必须接入身份后端（Supabase / Firebase），
 * 由后端完成发码、校验、建档与密码核验。
 *
 * 本文件按 provider-agnostic 方式实现：
 *   - local    ：本机离线演示，验证码直接显示在页面上，账号存浏览器本地（明文，仅演示）。
 *   - supabase ：预留适配器，填入 js/config.js 的 Supabase 配置后接入。
 *   - firebase ：预留适配器，未接入。
 * 游戏侧只通过 window.Auth.currentUser 与自定义事件 'auth:ready' 读取身份，
 * 后端切换时无需改动游戏代码。
 * ============================================================ */
(function (global) {
    'use strict';

    var AUTH_KEY = 'starHorizonAuth';
    var ACCOUNTS_KEY = 'starHorizonAccounts';
    var CODES_KEY = 'starHorizonPendingCodes';

    var cfg = (typeof window !== 'undefined' && window.AUTH_CONFIG) || {};
    var provider = cfg.provider || 'local';

    // ---------- 本地演示账号（仅本机 localStorage，明文，非真实安全存储）----------
    function loadAccounts() {
        try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '{}'); }
        catch (e) { return {}; }
    }
    function saveAccounts(a) {
        try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(a)); } catch (e) { }
    }
    function loadCodes() {
        try { return JSON.parse(localStorage.getItem(CODES_KEY) || '{}'); }
        catch (e) { return {}; }
    }
    function saveCodes(c) {
        try { localStorage.setItem(CODES_KEY, JSON.stringify(c)); } catch (e) { }
    }

    function randomCode() {
        return String(Math.floor(100000 + Math.random() * 900000));
    }

    function makeUser(profile) {
        return {
            provider: 'email',
            id: profile.id || ('local_' + Date.now()),
            name: profile.name || '冒险者',
            email: profile.email || '',
            guest: false,
            signedAt: Date.now()
        };
    }

    // ---------- 适配器：本地离线演示 ----------
    var localAdapter = {
        sendCode: function (email) {
            var code = randomCode();
            var codes = loadCodes();
            codes[email] = code;
            saveCodes(codes);
            // 本地演示：没有邮件通道，直接把验证码回传页面展示
            return Promise.resolve({ demoCode: code });
        },
        verifyCode: function (email, code) {
            var codes = loadCodes();
            if (codes[email] !== code) {
                return Promise.reject({ code: 'BAD_CODE', message: '验证码不正确，请核对后重试' });
            }
            var accounts = loadAccounts();
            var acc = accounts[email];
            return Promise.resolve({ exists: !!acc, name: acc ? acc.name : '' });
        },
        register: function (email, _code, password, nickname) {
            var accounts = loadAccounts();
            accounts[email] = { email: email, password: password, name: nickname, createdAt: Date.now() };
            saveAccounts(accounts);
            return Promise.resolve(makeUser({ email: email, name: nickname, id: email }));
        },
        passwordLogin: function (email, password) {
            var accounts = loadAccounts();
            var acc = accounts[email];
            if (!acc || acc.password !== password) {
                return Promise.reject({ code: 'BAD_LOGIN', message: '邮箱或密码不正确' });
            }
            return Promise.resolve(makeUser({ email: email, name: acc.name, id: email }));
        }
    };

    // ---------- 适配器：未接入后端占位 ----------
    function notConfigured(name) {
        return {
            sendCode: function () { return Promise.reject({ code: 'NOT_CONFIGURED', message: name + ' 身份后端尚未接入，请先在 js/config.js 填写项目配置。' }); },
            verifyCode: function () { return Promise.reject({ code: 'NOT_CONFIGURED', message: name + ' 身份后端尚未接入。' }); },
            register: function () { return Promise.reject({ code: 'NOT_CONFIGURED', message: name + ' 身份后端尚未接入。' }); },
            passwordLogin: function () { return Promise.reject({ code: 'NOT_CONFIGURED', message: name + ' 身份后端尚未接入。' }); }
        };
    }

    var adapters = {
        local: localAdapter,
        supabase: notConfigured('Supabase'),
        firebase: notConfigured('Firebase')
    };
    var adapter = adapters[provider] || localAdapter;

    // ---------- 状态 ----------
    var Auth = {
        currentUser: null,
        provider: provider
    };

    function loadStored() {
        try {
            var raw = localStorage.getItem(AUTH_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    }
    function persist(user) {
        try { localStorage.setItem(AUTH_KEY, JSON.stringify(user)); } catch (e) { }
    }

    function notifyGame() {
        try {
            document.dispatchEvent(new CustomEvent('auth:ready', { detail: Auth.currentUser }));
        } catch (e) { }
        // 若玩家对象已初始化，把昵称写入游戏
        if (typeof Game !== 'undefined' && Game && Game.state && Game.state.player) {
            Game.state.player.name = Auth.currentUser.name;
            if (typeof Game.showToast === 'function') Game.showToast('已以 ' + Auth.currentUser.name + ' 的身份进入');
        }
    }

    function enter(user) {
        Auth.currentUser = user;
        persist(user);
        var gate = document.getElementById('auth-gate');
        if (gate) gate.style.display = 'none';
        notifyGame();
    }

    // ---------- 界面交互 ----------
    function $(id) { return document.getElementById(id); }

    function showError(msg) {
        var box = $('auth-error');
        if (box) { box.textContent = msg; box.style.display = 'block'; }
    }
    function clearError() {
        var box = $('auth-error');
        if (box) { box.textContent = ''; box.style.display = 'none'; }
    }

    function isValidEmail(v) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    }

    function validateCommon() {
        var email = ($('auth-email') && $('auth-email').value.trim()) || '';
        var code = ($('auth-code') && $('auth-code').value.trim()) || '';
        if (!isValidEmail(email)) return '请输入有效的电子邮箱';
        if (!/^\d{6}$/.test(code)) return '请输入 6 位数字验证码';
        return '';
    }

    function sendCode() {
        clearError();
        var email = $('auth-email').value.trim();
        if (!isValidEmail(email)) { showError('请先输入有效的电子邮箱'); return; }
        var btn = $('auth-send-code');
        if (btn) btn.disabled = true;
        adapter.sendCode(email).then(function (res) {
            var hint = $('auth-code-hint');
            if (res && res.demoCode && hint) {
                hint.textContent = '演示验证码：' + res.demoCode + '（接入后端后将通过邮件发送）';
                hint.style.display = 'block';
            }
            if (btn) btn.disabled = false;
        }).catch(function (err) {
            showError((err && err.message) ? err.message : '发送验证码失败');
            if (btn) btn.disabled = false;
        });
    }

    function showRegisterPanel() {
        var panel = $('auth-register');
        if (panel) panel.style.display = 'block';
        var submit = $('auth-submit');
        if (submit) submit.textContent = '完成注册并进入';
        var nick = $('auth-nickname');
        if (nick) nick.focus();
    }

    function handleSubmit(ev) {
        if (ev) ev.preventDefault();
        clearError();
        var email = $('auth-email').value.trim();
        var code = $('auth-code').value.trim();
        var registerVisible = $('auth-register') && $('auth-register').style.display !== 'none';

        var bad = validateCommon();
        if (bad) { showError(bad); return; }

        adapter.verifyCode(email, code).then(function (res) {
            if (res.exists) {
                // 已有账号：直接以邮箱身份进入
                enter(makeUser({ email: email, name: res.name || '' }));
                return;
            }
            // 新账号：先展开昵称 / 密码面板
            if (!registerVisible) { showRegisterPanel(); return; }

            var nickname = ($('auth-nickname') && $('auth-nickname').value.trim()) || '';
            var password = ($('auth-password') && $('auth-password').value || '');
            var password2 = ($('auth-password2') && $('auth-password2').value || '');

            if (nickname.length < 1 || nickname.length > 12) { showError('昵称需为 1–12 个字符'); return; }
            if (password.length < 6) { showError('密码至少需要 6 位'); return; }
            if (password !== password2) { showError('两次输入的密码不一致'); return; }

            return adapter.register(email, code, password, nickname).then(function (user) {
                enter(user);
            });
        }).catch(function (err) {
            showError((err && err.message) ? err.message : '登录失败，请稍后再试');
        });
    }

    function continueAsGuest() {
        enter({
            provider: 'guest',
            id: 'guest_local',
            name: '游客冒险者',
            guest: true,
            signedAt: Date.now()
        });
    }

    function bind() {
        var form = $('auth-form');
        if (form) form.addEventListener('submit', handleSubmit);

        var sendBtn = $('auth-send-code');
        if (sendBtn) sendBtn.addEventListener('click', sendCode);

        var guestBtn = $('auth-guest');
        if (guestBtn) guestBtn.addEventListener('click', continueAsGuest);
    }

    function boot() {
        var stored = loadStored();
        if (stored && !stored.guest) {
            Auth.currentUser = stored;
            var gate = $('auth-gate');
            if (gate) gate.style.display = 'none';
            notifyGame();
            return;
        }
        bind();
    }

    Auth.signOut = function () {
        try { localStorage.removeItem(AUTH_KEY); } catch (e) { }
        Auth.currentUser = null;
        var gate = $('auth-gate');
        if (gate) gate.style.display = 'flex';
    };

    Auth.ready = boot;
    global.Auth = Auth;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        setTimeout(boot, 0);
    }
})(typeof window !== 'undefined' ? window : this);
