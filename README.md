# 星之地平线 Star Horizon（GitHub Pages 网页版）

离线挂机 RPG《星之地平线》网页版。本仓库用于 GitHub Pages 部署。

## 当前状态
- 游戏核心逻辑、数据、渲染优化、星語叙事引擎均沿用原离线版本。
- 已加入网页端登录门面（Google / Facebook / Apple 登录 + 游客进入），见 `js/auth.js`。
- 社交登录与 Apple 登录需接入身份后端（Firebase Auth / Supabase / Auth0 任选其一）；当前为预留框架。

## 本地运行
解压后用浏览器打开 `index.html` 即可（或起一个静态服务器，如 `python3 -m http.server`）。

## 部署到 GitHub Pages
1. 将全部文件推送到本仓库的 `main` 分支。
2. GitHub 仓库 → Settings → Pages → Source 选 `main` 分支，保存。
3. 发布后访问 `https://zooluis.github.io/star-horizon/`。

## 账号登录说明
- 纯前端无法安全持有 Secret，Google / Facebook / Apple 登录都需要一个后端身份服务做令牌交换与校验。
- Apple 登录（Sign in with Apple）需开通 Apple Developer（US$99/年）并在后台登记回调域名。
- 接入方式：在 `js/auth.js` 的 provider 中填入对应服务的初始化配置，替换预留的 mock 方法。
