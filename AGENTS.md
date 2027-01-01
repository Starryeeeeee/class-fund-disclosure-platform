# AGENTS.md

给任何接手本仓库的 AI Agent / 维护者的项目说明。开始改动前先读完本文件。

## 项目概览

- 班费公示平台：原生 HTML + CSS + JavaScript 的多文件静态 SPA，无框架、无构建步骤。
- 数据库与认证：Supabase（PostgreSQL + PostgREST + Auth）。线上与本地共用同一个 Supabase 生产库。
- 线上地址：
  - GitHub Pages：https://starryeeeeee.github.io/class-fund-disclosure-platform/
  - Cloudflare Pages：https://class-fund-disclosure-platform.pages.dev/
- 当前正式版：v3.4.1（`index.html` + `css/` + `js/`）。
- 当前预览版：仓库根目录 `test.html`（v3.5.0-test，自包含单文件，等用户审阅确认后再拆分合并，见下文）。

## 目录结构与加载方式

- `index.html`：页面骨架、首屏防闪烁脚本、资源与脚本引入
- `css/app.css`：全站样式
- `js/`：`config.js`（版本/主题/参数）、`icons.js`（Fluent 图标表与 icon()）、`api.js`（Supabase 客户端与数据加载）、`util.js`、`state.js`、`export.js`（HTML/Markdown/PDF 导出）、`settings.js`、`app.js`（启动、路由、登录态），`views/{home,records,feedback,edit,inbox,admin}.js`
- `subset/` 阿里汉仪智能体字体切片、`wenkai/` 霞鹜文楷屏幕版切片、`claude/` 启动页提示用的第三方裁剪 Claude Serif CJK
- `logo.gif`、`README.md`、`CHANGELOG.md`、`fonts-transform.md`

- `js/` 下均为经典 `<script>`，按 `index.html` 末尾顺序加载、共享全局作用域（模板里有内联 `onclick` 依赖全局函数）。新增文件务必排在依赖它的文件之后。
- 没有打包/压缩/构建命令；改完文件刷新页面即可。

## 升级工作流（用户确立的规矩）

1. 每次升级**先在仓库根目录新增 `test.html`**，把改动全部做在这个自包含单文件里（内嵌所需的 CSS、JS，第三方库也内嵌并保留许可注释），**不要改动 `index.html`、`css/`、`js/` 等正式站文件**。
   - `test.html` 推送到 `main` 后会部署在 `.../test.html`，供用户审阅效果。
2. 用户审阅确认后，再把确认的内容**拆分合并回细分文件**（`css/app.css`、对应 `js/*.js`；内嵌的第三方库建议拆到本地 `vendor/` 而非继续内嵌大段源码）。
3. 同步更新版本号（`js/config.js` 的 `APP_VERSION`/`APP_DATE`）、`README.md`、`CHANGELOG.md` 以及 Licenses 弹窗里的开源致谢。
4. 自测通过后推送，**最后删除 `test.html`**。
5. **`test.html` 与正式站共用同一个 Supabase 生产库**：不要在里面写入测试数据；自动化测试必须拦截/模拟 Supabase 请求或只做只读验证。

## Git 规矩

- 只 `git add` 本次明确改动的文件，**禁止 `git add -A`**（避免把其他 Agent / 会话的半成品扫进提交）。
- 提交后执行 `git show --stat HEAD` 核对改动清单；提交信息用中文简短说明。
- 推送前先 `git pull --rebase`（仓库可能被多人/多个 Agent 共用）；推送后 GitHub Pages 约 40–70 秒完成部署。
- 远程已配置为 SSH 443，`core.sshCommand` 等在仓库级 `.git/config` 里；密钥文件位于 `C:/Users/Win10/.workbuddy/gh_deploy`（只读使用，不要复制进仓库或输出到对话）。
- 临时脚本、截图、下载包放仓库外，任务结束删除；不要提交构建产物。

## 设计与文案约束（用户明确要求）

- 背景**尽量纯色、避免渐变**；明亮 / 低饱和莫兰迪色系；动效克制。
- **不使用 emoji**（不同手机渲染不一致）。图标用 `js/icons.js` 里的 Microsoft Fluent UI System Icons 内联 SVG；默认 Regular，强调位置少量用 Filled。
- 不新增外部 CDN 依赖（`test.html` 已去掉 Google Fonts 与 jsDelivr 外链）；新增第三方库须为兼容的开源许可，并在 Licenses 致谢中列出。
- 正文字体：霞鹜文楷屏幕版（`wenkai/`）；启动页提示字：第三方裁剪的 Claude Serif CJK（`claude/`，非 Anthropic 官方）。
- 文字对比度需达 WCAG AA（≥ 4.5:1），浅色与暗色模式都要测；触控热区 ≥ 40–44px；360px 窄屏不能横向溢出。
- **不做前端假功能**：前端做不到的事给出真实操作引导，不伪造成功态；严禁把 Supabase `service_role` key 写进任何前端文件。

## 只能在 Supabase 后台 / 后续配合完成的事（当前未做）

- 访客不登录匿名提交反馈：需在 Supabase 为 `feedbacks` 表添加受限匿名 INSERT 的 RLS 策略。
- 回收站（`deleted_at`）与大额待复核（`review_status`）：需先在 `records` 表加列。
- 管理员重置他人密码：需 service_role / Edge Function，前端只提供操作步骤引导。
- 邮箱找回密码：账号邮箱为 `学号@banfei.local` 虚拟域名，收不到邮件，未实现。
- 数据库表结构与 RLS 变更不在本仓库内，需在 Supabase 控制台操作。

## 验证建议

- 无构建步骤，本地用任意静态服务器打开 `index.html` / `test.html` 即可。
- 本机可用无头 Edge（`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`）+ Node v22（自带 WebSocket/fetch，可直接写 CDP 脚本，无需安装 Playwright）做回归。
- 回归至少覆盖：浅色/暗色对比度、360px 窄屏无溢出、0 未捕获异常、0 console.error；对 Supabase 的写操作必须被 mock 拦截。
- 注意：Git Bash heredoc 可能把正则中的 `\/` 转坏，复杂脚本建议直接用文件写入工具创建。

## 与其他 Agent / 工作区共存

- 本仓库位于 WorkBuddy 工作区子目录 `...\2026_12_20_12-19-30\class-fund-disclosure-platform`；上级目录的 `.workbuddy/` 是 WorkBuddy 的工作区记忆，**不要删除或改写**；上级目录的 `icon-preview.html`、`class-fund-ux-research.html` 不属于本仓库。
- 若与其他 Agent 共用同一工作副本：动手前先 `git pull`，不要同时编辑同一文件；并行工作建议各自 clone 一份，通过 GitHub `main` 同步。
