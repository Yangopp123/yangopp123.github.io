# Yang 的博客

个人博客的源代码，使用 [Astro](https://astro.build/) 构建，通过 GitHub Actions 自动发布到 GitHub Pages。

- 访问地址：<https://yangoppai.live>
- 源代码仓库：<https://github.com/Yangopp123/yangopp123.github.io>

目前是便于持续写作的基础版本：首页、文章列表、文章详情、关于页、404 页、RSS 与站点地图都已经就绪。视觉和内容栏目可以在有了真实文章后继续调整。

**当前状态（2026-12-28）：** 已通过 `https://yangoppai.live/` 上线，GitHub Pages 证书已批准并开启强制 HTTPS；DNS 由 Name.com 托管。

## 本地开发

需要 Node.js **22.23.4 或更高版本**（推荐使用当前 LTS）和 npm。

```powershell
npm install
npm run dev      # 启动本地预览，默认 http://localhost:4321
npm run check    # 类型与内容检查
npm run build    # 生成静态站点到 dist/
npm run preview  # 预览构建结果
```

## 写一篇文章

在 `src/content/blog/` 新建一个 Markdown 文件，例如 `reading-notes.md`。文件名会成为文章网址的一部分：`/posts/reading-notes/`，建议使用简短的英文和连字符。

```md
---
title: "文章标题"
description: "一两句话的摘要，会显示在文章列表和搜索结果中。"
pubDate: 2026-12-28
tags: ["随笔"]
draft: false
---

从这里开始写正文，支持标准 Markdown。
```

`draft: true` 时，本地开发仍可预览，生产构建不会收录。需要更新日期时可以加 `updatedDate: 2027-01-02`。提交并推送到 `main` 分支后，GitHub Actions 会自动检查、构建并部署，通常需要一两分钟。

首发文章在 `src/content/blog/hello-world.md`，可以直接改写为自己的第一篇内容。站点名称、简介、作者、导航等常用信息集中在 `src/consts.ts`；页面结构与样式分别在 `src/pages/`、`src/components/`、`src/layouts/` 和 `src/styles/global.css`。

## 部署方式

仓库的 `main` 分支是唯一需要维护的源码分支。GitHub Actions 工作流在 `.github/workflows/deploy.yml`，步骤为：安装依赖 → 类型检查 → 构建 → 上传静态文件 → 部署到 GitHub Pages。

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

基础发布流程已经独立于视觉设计，因此后续改版不需要重新配置域名或部署。可以优先讨论：博客真正想写什么、偏好的视觉气质、首页信息结构、栏目与标签、作者介绍、评论与统计是否需要。没有确定之前，当前版本保持简单、无追踪脚本、无第三方评论。
