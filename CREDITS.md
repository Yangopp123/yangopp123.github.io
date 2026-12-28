# Credits & Licenses

最后更新：2026-12-28

本站的原创文字与站点设计归 Yang 所有。以下第三方素材按各自的许可使用；站点页脚与 [/about/#credits](https://yangoppai.live/about/#credits) 提供可见的署名入口。

## 封面插画

- **作品**：*Anime girl sitting on a rooftop beneath a bright summer sky*
- **作者**：toress（Pixabay 用户）
- **来源**：<https://pixabay.com/illustrations/anime-girl-rooftop-blue-sky-9659204/>
- **许可**：Pixabay Content License — <https://pixabay.com/service/license-summary/>
- **说明**：页面标注为 AI generated。未强制要求署名，本站出于尊重仍保留署名。
- **本地文件**：`src/assets/cover-rooftop.jpg`（原始下载，1097×1920）
- **改动**：通过 Astro 的 `<Image>` 输出 WebP；首页仅以 CSS 做 4:5 裁切与轻微倾斜展示；OG 分享卡另做裁切。

## 音乐

- **作品**：*Ice Cream*
- **作者**：Scott Buckley
- **作品页**：<https://www.scottbuckley.com.au/library/ice-cream/>
- **音频文件**：<https://www.scottbuckley.com.au/library/wp-content/uploads/2023/08/IceCream.mp3>
- **许可**：Creative Commons Attribution 4.0 International (CC BY 4.0) — <https://creativecommons.org/licenses/by/4.0/>
- **要求的署名**：`'Ice Cream' by Scott Buckley - released under CC-BY 4.0. www.scottbuckley.com.au`
- **本地文件**：`public/audio/ice-cream.mp3`（4,057,419 字节，128 kbps CBR，4:13）
- **改动**：将原始 320 kbps MP3 用 LAME 转码为 128 kbps CBR，以减小仓库与页面体积；时长与音乐内容不变。原曲自托管，`preload="none"`，默认不自动播放。

## IconScout 免费素材

以下素材通过已授权的 IconScout 连接获取，账号为免费层级，素材标注为免费可商用、无强制署名（`attribution_required: false`）。本站仍保留署名。

### 界面图标

- **Book Open** — Phosphor Icons，IconScout slug `book-open-3604793`
  - 本地文件：`src/assets/icons/book-open.svg`
  - 改动：通过 CSS 将描边颜色改为 `currentColor` 并统一视觉线宽；用于「本期目录」。
- **Cloud Sun** — Phosphor Icons，IconScout slug `cloud-sun-3601866`
  - 本地文件：`src/assets/icons/cloud-sun.svg`
  - 改动：同上；用于「今日天气」。
- **Music Notes** — Phosphor Icons，IconScout slug `music-notes-3603598`
  - 本地文件：`src/assets/icons/music-notes.svg`
  - 改动：同上；用于「幕间留声」。

### Lottie 动画

- **Butterfly** — Mahmudul Hasan Robin，IconScout slug `butterfly-7535936`
- **本地文件**：`src/assets/animations/butterfly.json`
- **说明**：原始为红色线描（stroke color `[1,0,0,1]`、宽度 3）。本站把颜色改为珊瑚色 `#d7553d`（`[0.847,0.337,0.243,1]`）、线宽改为 6，并在接近视口时才用 `lottie-web` 的轻量 SVG 渲染器加载；系统启用「减少动态效果」时不加载。

## 其他

- **天气数据**：[和风天气 QWeather](https://www.qweather.com/) 开发服务（[署名说明](https://developer.qweather.com/attribution.html)），由访客浏览器按当前位置请求实时与每日天气。IP 定位：[freeipapi.com](https://freeipapi.com/)、[IPinfo](https://ipinfo.io/)、[ipwho.is](https://ipwho.is/)。
- **英文字体**：Instrument Serif，SIL Open Font License 1.1，通过 `@fontsource/instrument-serif` 自托管。
- **技术**：Astro 7、lottie-web（MIT）、@astrojs/rss、@astrojs/sitemap、sharp。

如果发现署名或许可记录有误，请通过 [GitHub Issues](https://github.com/Yangopp123/yangopp123.github.io/issues) 指正。
