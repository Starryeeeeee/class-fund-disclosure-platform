# Class Fund Disclosure Platform 班费公示平台

这是一个基于 Supabase 云数据库的班级班费公开工具，支持多角色权限、流水记账、删除审批、学期管理、反馈系统等功能。

> **当前状态**：内测中 · 欢迎反馈问题与改进建议  
> **当前正式版**：v3.4.1（2026年12月20日）  
> **当前预览版**：v3.5.0-test（`test.html`，2026年12月26日，基于 UX 调研改进，待审阅确认后拆分合并进正式站）

## ✨ 功能特性

- **浏览模式**：无需登录，全班同学均可快速查看实时班费流水
- **多角色管理**：总管理员 / 生活委员 / 普通同学（访客）
- **记账功能**：记录收支、金额、经手人，支持多学期切换
- **发票 / 收据上传**：可选上传图片凭证，客户端自动压缩（最长边 1200px、质量 0.72、原图 5MB 上限）；点击流水可查看，支持点击图片全屏放大与缩放
- **删除审批流程**：生活委员申请删除 → 总管理员审批；生活委员可在审批前撤回申请
- **多学期支持**：独立统计各学期收支，支持余额结转；新增学期时自动填入上一学期期末余额
- **数据导出**：一键导出 HTML / Markdown / PDF 三种格式账单，均支持按月份分组排版
- **操作日志**：记录所有关键操作，便于追溯；管理员可清除 30 天前日志或按需多选删除
- **反馈系统**：登录用户可提交反馈，支持匿名；总管理员可确认已读、公开回复或删除反馈；普通同学可查看自己的反馈状态
- **未读小红点**：左下角工具栏与信箱图标显示未读数量，进入信箱后自动清除
- **静默同步**：30 秒轮询 + 页面可见性触发，数据变更自动刷新

## 🔐 安全架构

- **Supabase Auth 登录**：不再在前端比对明文密码，所有登录走 Supabase Auth，密码哈希存储
- **行级安全策略（RLS）**：数据库层面强制权限隔离，访客只能读取公开数据，写操作严格按角色放行
- **防提权触发器**：普通用户无法自行修改 role / student_id 等敏感字段，杜绝越权提权
- **会话保持**：刷新页面自动恢复登录状态，无需重复输入密码
- **用户自助改密**：登录后可在设置中修改密码，无需管理员介入

## 🎨 UI 设计特点

- **莫奈色系主题**：6 套低饱和配色（暖橙 / 青绿 / 雾蓝 / 藕紫 / 陶土 / 墨绿），实时预览、一键切换
- **主题色作用范围**：作用于文件夹卡片、Tab、Chip、浮动按钮、顶部进度条、登录弹窗等装饰元素；班级名称保持固定色，不影响视觉重心
- **更新字体**：阿里汉仪智能体（AliHYAiHei-Beta）用于导航标题、文件夹标签、弹窗标题等
- **正文字体**：霞鹜文楷屏幕版（LXGW WenKai Screen），按 unicode-range 切成 97 个 woff2 分片，按需加载
- **启动页提示字体**：Claude Serif CJK（第三方字体，本地按用到的字符裁剪成约 17KB WOFF，仅用于启动页那行提示）
- **图标系统**：Microsoft Fluent UI System Icons（MIT）内联 SVG Sprite，默认 Regular，Toast / 状态标签 / 审批按钮等少量位置用 Filled；不依赖系统 emoji 字体
- **favicon**：暖橙圆角底 + 白色账本 SVG（内联 data URI）
- **页脚与致谢**：页脚显示版权、版本、`Licenses` 与 `关于`；`Licenses` 弹窗按图标 / 字体 / 运行与托管分组列出开源项目与许可信息
- **启动动画**：彩色粒子动画（两个矩形拉伸驱动四个彩色点穿梭），轻量、流畅、随主题亮暗自动适配
- **苹果风 Toast**：全圆角、毛玻璃、缩放淡出
- **按钮体系**：主按钮使用硬阴影 + 按压缩小效果；小按钮（.btn-xs）扁平化设计，仅保留按压反馈
- **卡片圆角可调**：小 / 中 / 大三档切换
- **动效开关**：一键开启或关闭全部过渡动画
- **胶囊形昼夜切换**：自绘 SVG 滑块，带旋转与错峰过渡
- **纸面质感组件**：便利贴公告、文件夹卡片、铅笔箭头分隔符
- **悬浮工具栏**：左下角 FAB，含信箱与设置入口
- **返回顶部**：右下角悬浮按钮
- **暗色模式无闪烁**：偏好通过内联脚本提前应用，加载过程不闪白

## 📁 目录结构

```
index.html              # 页面骨架 + 首屏防闪烁脚本 + 资源/脚本引入
css/app.css             # 全站样式（主题、布局、动画、弹窗）
test.html               # v3.5.0-test 预览版（自包含单文件，内嵌样式/脚本/依赖，仅引用本地字体切片）
js/config.js            # 版本、日期、主题、角色、上传与加载参数
js/icons.js             # Fluent 图标表 + icon()/iconSvg() + SVG Sprite 挂载
js/api.js               # Supabase 客户端、REST 封装、数据加载与重试
js/util.js              # Toast、弹窗、加载态、图片压缩等通用工具
js/state.js             # DB / state、角色判断、统计与主题应用
js/export.js            # HTML / Markdown / PDF 导出
js/settings.js          # 设置面板、个人信息、关于与 Licenses
js/views/home.js        # 首页与公共渲染片段
js/views/records.js     # 主页、流水列表与筛选
js/views/feedback.js    # 我要反馈
js/views/edit.js        # 新增 / 修改记录与发票上传
js/views/inbox.js       # 信箱、审批与反馈管理
js/views/admin.js       # 管理后台子页面
js/app.js               # 启动流程、路由、登录态与全局事件
subset/                 # 阿里汉仪智能体字体切片
wenkai/                 # 霞鹜文楷屏幕版字体切片
claude/                 # 启动页提示用的 Claude Serif CJK 裁剪字体
fonts-transform.md      # cn-font-split 字体切片操作记录
logo.gif                # 班级 Logo
AGENTS.md               # 面向 AI Agent / 维护者的项目说明与协作规矩
```

`js/` 下的文件都是普通 `<script>`，按 `index.html` 末尾的顺序加载并共享全局作用域；新增脚本时注意排在依赖它的文件之后。没有构建步骤，改完直接刷新即可。

## 🛠️ 技术栈

- 前端：原生 HTML + CSS + JavaScript（经典脚本按序引入，无框架、无构建的多文件静态 SPA）
- 数据库：Supabase (PostgreSQL + PostgREST)
- 认证：Supabase Auth
- 字体：Google Fonts（Inter / Source Serif 4）+ 阿里汉仪智能体 AliHYAiHei-Beta + 霞鹜文楷屏幕版 LXGW WenKai Screen + Claude Serif CJK（仅启动页提示）
- 图标：Microsoft Fluent UI System Icons（MIT，内联 SVG）
- 部署：GitHub Pages / Cloudflare Pages

> 预览版 `test.html` 不依赖任何外部 CDN：Google Fonts 与 jsDelivr 外链已去除，supabase-js v2.89.0（MIT）与 qrcode-generator v1.4.4（MIT）均已内嵌并保留许可注释；字体仍引用本地切片。

## 📖 使用说明

| 身份 | 操作 |
|------|------|
| **访客** | 点击「以访客身份访问」查看流水，可浏览公开反馈 |
| **总管理员** | 登录后进行记账、审批、管理后台、回复与删除反馈、日志管理 |
| **生活委员** | 登录后新增记录、申请删除（可撤回），查看自己的反馈状态 |
| **普通同学** | 登录后查看流水、提交反馈、修改个人昵称与密码 |

> **初始密码**：所有账号初始密码均为 **123456** ，登录后可在设置中修改。

## 🌐 访问地址

- **GitHub Pages**：https://starryeeeeee.github.io/class-fund-disclosure-platform/
- **Cloudflare Pages**：https://class-fund-disclosure-platform.pages.dev/

## ⚠️ 当前版本说明

### 预览版 v3.5.0-test（test.html）新增内容

- **分享公示**：转发账本链接（支持系统分享，不支持则复制链接）
- **公示长图海报**：Canvas 本地绘制，含汇总、占比、明细与直达二维码（qrcode-generator 纯本地计算）
- **依赖内嵌**：supabase-js v2.89.0 内嵌，去除 Google Fonts 与 jsDelivr 外链
- 该版本与正式站共用同一个 Supabase 生产库；审阅确认后将拆分合并回 `css/`、`js/` 细分文件，内嵌的第三方库计划拆到本地 `vendor/`

### 已实现功能

- 云端数据实时同步（Supabase）
- Supabase Auth 登录 + 会话保持
- 行级安全策略（RLS）全表覆盖
- 多角色权限控制（总管理员 / 生活委员 / 普通同学 / 访客）
- 流水增删改查 + 学期切换
- 发票 / 收据上传（客户端压缩）+ 全屏查看
- 删除申请 + 审批流程 + 申请人撤回
- 操作日志 + 访问日志（支持清除与多选删除）
- HTML / Markdown / PDF 三种格式导出（按月份分组排版）
- 未读小红点提示
- 学期结转自动化（新增学期自动填入上一学期余额）
- 用户自助修改昵称与密码
- 静默同步（30 秒轮询 + 页面可见性触发）
- 彩色粒子启动动画 + 慢加载提示

### 待办

- Supabase Auth 邮箱找回密码
- 访客免登录匿名提交反馈（需在 Supabase 为 `feedbacks` 表添加受限匿名 INSERT 的 RLS 策略）
- 回收站（`deleted_at`）与大额待复核（`review_status`）（需先在 `records` 表加列）
- 管理员重置他人密码（需 service_role / Edge Function，前端只提供操作引导）
- 移动端横竖屏适配优化
- 发票收据存储迁移至 Supabase Storage
