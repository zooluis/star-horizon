# 星之地平线 Star Horizon（GitHub Pages 网页版）

离线挂机 RPG《星之地平线》网页版。本仓库用于 GitHub Pages 部署。

## 当前状态
- 游戏核心逻辑、数据、渲染优化、星語叙事引擎均沿用原离线版本。
- 登录门面为「邮箱 + 验证码」，首次验证通过后设置昵称与密码，另保留游客进入；见 `js/auth.js`、`js/config.js`。
- 已接好 Supabase Auth 适配器（邮箱 OTP + 邮箱密码 + 昵称存用户元数据）；未填密钥时 `provider: "local"` 回退为本地离线演示。

## 本地运行
解压后用浏览器打开 `index.html` 即可（或起一个静态服务器，如 `python3 -m http.server`）。

## 部署到 GitHub Pages
1. 将全部文件推送到本仓库的 `main` 分支。
2. GitHub 仓库 → Settings → Pages → Source 选 `main` 分支，保存。
3. 发布后访问 `https://zooluis.github.io/star-horizon/`。

## 接入 Supabase 真实邮箱登录
1. 在 Supabase 控制台新建项目（免费额度）。
2. 打开 Project Settings → API，复制 `Project URL` 和 `anon public` Key。
3. 填进 `js/config.js` 的 `supabaseUrl`、`supabaseAnonKey`，并把 `provider` 改为 `"supabase"`。
4. 在 Supabase Authentication → Providers 确认 Email 已开启；如需 6 位数字验证码而非魔法链接，在邮件模板/认证设置中启用 Email OTP。
5. 域名白名单加入 `https://zooluis.github.io`。

完成后发码、校验、注册、密码登录与会话恢复均由 Supabase 完成；游戏侧无需改动。
