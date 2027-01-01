# 星之地平线 Star Horizon（GitHub Pages 网页版）

离线挂机 RPG《星之地平线》网页版。本仓库用于 GitHub Pages 部署。

## 当前状态
- 游戏核心逻辑、数据、渲染优化、星語叙事引擎均沿用原离线版本。
- 登录门面为「邮箱 + 验证码」，首次验证通过后设置昵称与密码，另保留游客进入；见 `js/auth.js`、`js/config.js`。
- 真实邮箱验证码与云端账号需接入身份后端（Supabase / Firebase）；当前 `provider: "local"` 为本地离线演示。

## 本地运行
解压后用浏览器打开 `index.html` 即可（或起一个静态服务器，如 `python3 -m http.server`）。

## 部署到 GitHub Pages
1. 将全部文件推送到本仓库的 `main` 分支。
2. GitHub 仓库 → Settings → Pages → Source 选 `main` 分支，保存。
3. 发布后访问 `https://zooluis.github.io/star-horizon/`。

## 账号登录说明
- 纯静态站点不能真正发送邮件验证码、也不能安全保存账号密码；这些必须由身份后端完成。
- 在 `js/config.js` 把 `provider` 切到 `supabase`（或 `firebase`），填入项目 URL / anon Key，再在 `js/auth.js` 对应适配器中接入真实发码、校验、注册与密码登录即可；游戏侧无需改动。
