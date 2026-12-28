# Yang 的博客

个人博客的源代码，使用 [Astro](https://astro.build/) 构建，通过 GitHub Actions 自动发布到 GitHub Pages。

- 访问地址：<https://yangoppai.live>
- 源代码仓库：<https://github.com/Yangopp123/yangopp123.github.io>

**当前版本（2026-12-28）：** 已上线，并完成第二轮「夏日杂志」设计升级。首页、文章列表、分类栏目、文章详情、关于页、404 页、RSS 与站点地图均已就绪。

## 设计与功能

- **杂志式首页**：夏日刊头、大幅封面、编号目录、栏目卡片，以及天气与音乐小部件；暖纸色、天空蓝、珊瑚橙和墨蓝组成主色，自动适配系统深浅色。
- **三个栏目**：随笔、记录、议论文。每篇文章必须属于一个栏目，栏目各有列表页与 `CollectionPage` / `BreadcrumbList` 结构化数据；没有文章的栏目暂不参与索引。
- **天气与音乐**：首页「幕间 · 今天」根据访问者的 IP 推断所在城市，从和风天气 QWeather 获取实时天气、当日高低温与降雨概率；位置和天气会缓存到 `localStorage`。播放器不自动播放，`<audio preload="none">` 在点击后才请求约 4 MB 的 MP3。
- **克制的动态效果**：封面与天气入场、虚线 ticker、唱盘旋转、由 Lottie 动态绘制的蝴蝶；全部尊重 `prefers-reduced-motion`。蝴蝶在接近视口时才动态加载 `lottie-web`，减少首屏脚本。
- **Astro 特性**：`astro:assets` 图片优化与响应式 WebP、Content Collections（含 Zod 校验）、`ClientRouter` 页面过渡、`astro:page-load` 重新初始化组件、RSS 与 sitemap 端点。
- **SEO**：每页独立的 title / description / canonical / Open Graph / Twitter Card；文章有 `BlogPosting`，栏目有 `CollectionPage`，全站有 `WebSite` 与 `Person`，并带 `BreadcrumbList`。`robots` meta 开启 `max-image-preview:large`。`public/og-card.png` 是新的 1200×630 分享卡。
- **页面文案**：只保留面向读者的内容（标题、正文、日期、栏目与必要的署名）。开发、部署、实现过程和交付说明留在 README、CREDITS 与项目记录里，不写到页面上。

本站没有访问统计、广告或评论系统。访客 IP 定位会同时尝试 freeipapi.com 和 IPinfo，都失败时再用 ipwho.is；天气数据来自和风天气 QWeather。音乐文件只在用户点击播放后下载。素材来源、许可与署名集中记录在 [CREDITS.md](CREDITS.md)，也会显示在 [/about/#credits](https://yangoppai.live/about/#credits)。

## 本地开发

需要 Node.js **22.23.4 或更高版本**（推荐使用当前 LTS）和 npm。

```powershell
npm install
npm run dev      # 启动本地预览，默认 http://localhost:4321
npm run check    # 类型与内容检查
npm run build    # 生成静态站点到 dist/
npm run preview  # 预览构建结果
npm run og       # 重新生成 public/og-card.png
```

天气功能需要在本地 `.env` 里配置和风天气的 API Host 和 key：把 `.env.example` 复制为 `.env`，填入 `PUBLIC_QWEATHER_API_HOST` 与 `PUBLIC_QWEATHER_API_KEY`。`.env` 已被 git 忽略。GitHub Actions 会从仓库 Variable `QWEATHER_API_HOST` 与 Secret `QWEATHER_API_KEY` 读取，并在构建时注入 `PUBLIC_QWEATHER_API_HOST` 与 `PUBLIC_QWEATHER_API_KEY`。

改完封面后请运行 `npm run og`，让 Open Graph 分享卡保持同步。部署由 GitHub Actions 完成，不需要手动上传 `dist/`。

## 写一篇文章

在 `src/content/blog/` 新建一个 Markdown 文件，例如 `reading-notes.md`。文件名会成为文章网址的一部分：`/posts/reading-notes/`，建议使用简短的英文和连字符。

```md
---
title: "文章标题"
description: "一两句话的摘要，会显示在文章列表和搜索结果中。"
pubDate: 2026-12-28
updatedDate: 2027-01-02   # 可选
category: "随笔"           # 必填：随笔 / 记录 / 议论文
tags: ["阅读", "随手记"]
featured: false            # 可选：true 会成为首页「本期头条」
draft: false
---

从这里开始写正文，支持标准 Markdown。
```

- `draft: true` 时，本地开发仍可预览，生产构建不会收录。
- 首页默认把 `featured: true` 的第一篇文章作为本期头条；没有指定时取最新一篇。
- `description` 会同时用于列表摘要、meta description 和结构化数据，尽量控制在一两句话。
- 文章用到的图片目前可直接用 Markdown 图片语法；若以后想给文章加经过校验的封面图字段，可以在 `src/content.config.ts` 里引入 Astro 的 `image()` schema。当前文章是纯 Markdown，暂未引入 MDX 依赖。

首发文章在 `src/content/blog/hello-world.md`。站点名称、简介、作者、导航等常用信息集中在 `src/consts.ts`；内容规则在 `src/content.config.ts`；页面、组件、布局和样式分别在 `src/pages/`、`src/components/`、`src/layouts/` 和 `src/styles/global.css`。

## 调整首页小部件

**天气**：首页脚本同时尝试 `freeipapi.com` 和 `ipinfo.io`，取先返回的访客 IP 经纬度；两者都失败时再用 `ipwho.is`。随后用和风天气的 `/weather/v1/current/{lat}/{lon}` 与 `/weather/v1/daily/{lat}/{lon}` 取实时天气和当天高低温、降雨概率，并用 GeoAPI 反查中文城市名。定位缓存 6 小时，天气缓存 20 分钟内直接使用、6 小时内可作为失败兜底；刷新失败时继续显示上次数据。

在 `.env` 中设置 `PUBLIC_QWEATHER_API_HOST` 和 `PUBLIC_QWEATHER_API_KEY`；GitHub Actions 需要仓库 Variable `QWEATHER_API_HOST` 和 Secret `QWEATHER_API_KEY`。和风天气 key 请在控制台设置网站限制（`yangoppai.live`、`www.yangoppai.live`）与每日额度。静态站构建后 key 对访客可见，不能当作私密凭据。API 返回需要展示的 QWeather 署名已放在天气卡片底部。

**音乐**：曲目信息在 `src/components/MusicPlayer.astro` 顶部，音频文件在 `public/audio/ice-cream.mp3`。如果更换曲目，请同步更新标题、艺术家、来源页、许可和可见署名。当前曲目 *Ice Cream* 的作者是 Scott Buckley，许可要求保留署名（CC BY 4.0）。

**封面**：原图在 `src/assets/cover-rooftop.jpg`，首页通过 `<Image>` 输出 WebP。署名在关于页的「素材与许可」里；更换封面时请同步更新那里和 `CREDITS.md`，并运行 `npm run og` 更新分享卡。

## 部署方式

仓库的 `main` 分支是唯一需要维护的源码分支。GitHub Actions 工作流在 `.github/workflows/deploy.yml`，步骤为：安装依赖 → 类型检查 → 构建 → 上传静态文件 → 部署到 GitHub Pages。构建步骤会从仓库 Variable `QWEATHER_API_HOST` 和 Secret `QWEATHER_API_KEY` 读入和风天气配置。

在 GitHub 仓库的 **Settings → Pages** 中，发布来源应设置为 **GitHub Actions**，自定义域名为 `yangoppai.live`。`public/CNAME` 会随构建一起输出，便于迁移和留档；实际的自定义域名设置仍以 Pages 设置页为准。

## 域名与 DNS

域名 `yangoppai.live` 的 DNS 目前托管在 Name.com。若日后迁移 DNS 服务商，请在新服务商重建以下 GitHub Pages 官方推荐记录，并删除指向停放页的旧记录：

| 主机记录 | 类型 | 值 |
| --- | --- | --- |
| `@` | A | `185.199.108.153` |
| `@` | A | `185.199.109.153` |
| `@` | A | `185.199.110.153` |
| `@` | A | `185.199.111.153` |
| `@` | AAAA | `2606:50c0:8000::153` |
| `@` | AAAA | `2606:50c0:8001::153` |
| `@` | AAAA | `2606:50c0:8002::153` |
| `@` | AAAA | `2606:50c0:8003::153` |
| `www` | CNAME | `yangopp123.github.io` |

以上 IPv4、IPv6 和 `www` 记录均已配置，TTL 均为 300。不要使用指向 GitHub Pages IP 的通配符记录。

DNS 修改可能需要一段时间传播。设置好自定义域名后，等 GitHub 成功签发证书，在 **Settings → Pages** 勾选 **Enforce HTTPS**。GitHub 会自动把 `www.yangoppai.live` 重定向到主域名 `yangoppai.live`。

可用下面的命令检查解析：

```powershell
Resolve-DnsName yangoppai.live -Type A
Resolve-DnsName www.yangoppai.live -Type CNAME
Resolve-DnsName yangoppai.live -Type AAAA
```

若要在仓库外验证部署状态，可查看 **Actions** 中最近一次 `Deploy blog to GitHub Pages` 运行，以及 **Settings → Pages** 顶部的访问地址和证书状态。

## 后续可以调整什么

- 慢慢把真实文章放进三个栏目，让栏目页自然长出来；目前只有《博客开张：先把灯点亮》一篇随笔。
- 如果以后想换封面或配乐，优先选择许可清晰、可以自托管的素材，并更新 `CREDITS.md` 与页内署名。
- 站点数据、阅读统计、评论等功能暂未启用；需要时再评估隐私和运行成本。
