/* ============================================================
 * 星之地平线 - 网页端登录门面（预留框架 v1.0）
 * 作用：在进入游戏前提供 Google / Facebook 登录入口 + 游客进入。
 *
 * 重要：纯静态站点（GitHub Pages）无法安全持有第三方 Secret，
 * 也无法在前端完成令牌交换与校验。真正的社交登录必须接入一个
 * 身份后端（Firebase Auth / Supabase / Auth0 任选其一），由后端
 * 完成 OAuth 回调、令牌校验与用户建档。
 *
 * 当前实现：未配置后端时，两个按钮以"预留"形式存在，
 * 点击后给出未配置提示；"游客进入"可直接以本地离线身份继续游戏。
 * 接入真实后端后，把下面 Auth.providers 中对应的 mockLogin 替换为
 * 真实 SDK / 后端请求即可，游戏侧无需改动。
 * ============================================================ */
(function (global) {
    'use strict';

    var AUTH_KEY = 'starHorizonAuth';

    // ---- 后端配置（接入真实身份服务后填写，见 js/config.js）----
    var fb = (typeof window !== 'undefined' && window.FIREBASE_CONFIG) || {};
    var backendReady = !!(fb && fb.apiKey && fb.projectId);
    var config = {
        // Firebase / Supabase / Auth0 的项目信息留空：未配置状态
        google:   { enabled: backendReady, clientId: '', projectId: fb.projectId || '' },
        facebook: { enabled: backendReady, appId: '', version: 'v18.0' }
    };

    var Auth = {
    /** 当前登录用户（游客为本地身份），未进入时为 null */
        currentUser: null,
        providers: {
            google: { name: 'Google', icon: '🟢', login: mockLogin },
            facebook: { name: 'Facebook', icon: '🔵', login: mockLogin }
        }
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

    // 占位登录：后端未配置时返回未配置提示。
    // 接入真实后端时，改为调用对应 SDK 或后端接口，并在成功后 resolve 用户档案。
    function mockLogin(provider) {
        return Promise.reject({
            code: 'NOT_CONFIGURED',
            message: config[provider] && config[provider].enabled
                ? '身份后端尚未完成对接'
                : provider + ' 登录尚未配置身份后端（Firebase / Supabase / Auth0），' +
                  '请先在 js/auth.js 的 config 中填入项目信息并接入后端回调。'
        });
    }

    function buildUser(provider, profile) {
        var u = {
            provider: provider,
            id: profile.id || ('local_' + Date.now()),
            name: profile.name || '冒险者',
            email: profile.email || '',
            avatar: profile.avatar || '',
            guest: false,
            signedAt: Date.now()
        };
        return u;
    }

    function continueAsGuest() {
        var u = {
            provider: 'guest',
            id: 'guest_local',
            name: '游客冒险者',
            guest: true,
            signedAt: Date.now()
        };
        Auth.currentUser = u;
        persist(u);
        hideGate();
        notifyGame();
    }

    function notifyGame() {
        // 游戏侧可监听自定义事件读取 Auth.currentUser
        try {
            document.dispatchEvent(new CustomEvent('auth:ready', { detail: Auth.currentUser }));
        } catch (e) { }
        if (typeof Game !== 'undefined' && Game && Game.state && Game.state.player) {
            Game.showToast('已以 ' + Auth.currentUser.name + ' 的身份进入');
        }
    }

    function showError(msg) {
        var box = document.getElementById('auth-error');
        if (box) { box.textContent = msg; box.style.display = 'block'; }
    }

    async function login(provider) {
        var btn = document.querySelector('[data-auth-provider="' + provider + '"]');
        if (btn) btn.disabled = true;
        showError('');
        try {
            var profile = await Auth.providers[provider].login(provider);
            Auth.currentUser = buildUser(provider, profile || {});
            persist(Auth.currentUser);
            hideGate();
            notifyGame();
        } catch (err) {
            showError((err && err.message) ? err.message : '登录失败，请稍后再试');
            if (btn) btn.disabled = false;
        }
    }

    function hideGate() {
        var gate = document.getElementById('auth-gate');
        if (gate) gate.style.display = 'none';
    }

    function bindButtons() {
        var guests = document.querySelectorAll('[data-auth-provider]');
        guests.forEach(function (el) {
            var p = el.getAttribute('data-auth-provider');
            el.addEventListener('click', function () {
                if (p === 'guest') continueAsGuest();
                else login(p);
            });
        });
    }

    function boot() {
        var stored = loadStored();
        // 已有有效身份（含游客）则直接放行，不再挡登录门
        if (stored && !stored.guest) {
            Auth.currentUser = stored;
            hideGate();
            return;
        }
        bindButtons();
    }

    // 供控制台 / 游戏调用：退出登录（回到登录门）
    Auth.signOut = function () {
        try { localStorage.removeItem(AUTH_KEY); } catch (e) { }
        Auth.currentUser = null;
        var gate = document.getElementById('auth-gate');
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
