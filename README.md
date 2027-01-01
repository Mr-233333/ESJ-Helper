<div class="readme-hero" align="center" style="text-align:center">
  <h1>📚 ESJ Helper</h1>
  <p class="hero-tagline">一键导出小说·全站体验增强</p>
  <p class="hero-screenshot">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/hero-dark.webp">
      <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/hero-light.webp">
      <img src="assets/screenshots/hero-light.webp" width="780" alt="iPad 的下载窗口与 S24 Ultra 的 ESJ Helper 设置界面">
    </picture>
  </p>
  <p class="hero-website">
    <a href="https://esj-helper.dogetech.lol/"><img src="assets/badges/website.png" width="44%" alt="查看 ESJ Helper 官网"></a>
  </p>
  <p class="hero-actions">
    <a href="https://sleazyfork.org/zh-CN/scripts/606727"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/sleazy-fork.png" width="44%" alt="在 Sleazy Fork 安装"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/github.png" width="44%" alt="在 GitHub 查看源码"></a>
  </p>
  <p class="hero-meta">
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md#273"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/version.png?v=2.7.3" width="105" alt="版本 2.7.3"></a>
    <a href="https://sleazyfork.org/zh-CN/scripts/606727/stats"><img src="assets/badges/installs.png" width="85" alt="Sleazy Fork 累计安装量快照，点击查看实时统计"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE"><img src="assets/badges/license.png" width="172" alt="查看项目与第三方许可"></a>
  </p>
  <p class="hero-credit"><a href="https://chatgpt.com/"><img src="assets/badges/built-with-chatgpt.png" width="132" alt="Built with ChatGPT"></a></p>
  <p class="hero-links">简体中文 · <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/README.zh-TW.md">繁體中文</a> · <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md">Changelog</a></p>
</div>

## ✨ 功能概览

- 按需选择章节，将小说导出为 TXT 或 EPUB。
- 自定义全站外观（实验性），按阅读习惯精简界面。
- 保留原文，或使用站内引擎和 OpenCC 转换简繁。
- 集中管理导出、在线阅读和下载偏好。

## 🧭 安装与使用

1. 从 [Sleazy Fork](https://sleazyfork.org/zh-CN/scripts/606727) 安装脚本，并在浏览器中登录 ESJ Zone。
2. 打开 `esjzone.one` 或 `esjzone.cc`（支持带或不带 `www`）上的小说详情页，点击书籍操作栏里的 **下载／下載**。
3. 确认书名、作者、章节范围和简繁设置，再选择 **导出 TXT** 或 **导出 EPUB**。

<p align="center" style="text-align:center">
  <img src="assets/screenshots/download-entry.webp" width="780" alt="小说详情页的书籍操作栏与下载入口">
</p>

## 📦 小说导出

| 功能 | 说明 |
| --- | --- |
| 章节范围 | 按目录顺序填写起止位置，两个数字相同即可导出单章。 |
| 书名与作者 | 自动填入详情页的信息，导出前可编辑。书名也用于命名文件。 |
| 简繁转换 | 可转换书名、目录标题和正文。界面语言跟随站点设置。 |
| TXT | 导出 UTF-8 纯文本，插图显示为文字占位。 |
| EPUB | 保留正文排版，支持封面、插图、多级目录、书内目录及可选的简介页。始终启用无损压缩并写入可用的作品标签。 |
| 下载进度 | 查看当前进度和用时，随时取消下载。返回下载设置后保留原有输入。 |
| 密码章节 | 遇到锁定章节可输入密码或跳过。勾选「对后续密码章节执行相同操作」后，已验证的密码仅用于本次下载。 |
| 混淆章节 | EPUB 可嵌入字体，默认尝试压缩，也可保留原字体或跳过章节。TXT 会标明无法导出的章节。 |
| 导出结果 | 查看文件大小、章节与图片统计，以及密码章节和混淆章节的处理结果。 |

<div align="center" style="text-align:center">
<center>
<table>
  <tr>
    <td width="50%" align="center" style="text-align:center"><img src="assets/screenshots/epub-cover.webp" width="380" alt="阅读器中显示的 EPUB 封面"><br>封面</td>
    <td width="50%" align="center" style="text-align:center"><img src="assets/screenshots/epub-toc-folded.webp" width="380" alt="Apple Books 中显示的 EPUB 书内折叠目录"><br>书内折叠目录</td>
  </tr>
  <tr>
    <td width="50%" align="center" style="text-align:center"><img src="assets/screenshots/epub-reading.webp" width="380" alt="阅读器中的 EPUB 正文排版"><br>正文排版</td>
    <td width="50%" align="center" style="text-align:center"><img src="assets/screenshots/epub-illustration.webp" width="380" alt="阅读器中显示的 EPUB 内嵌插图"><br>内嵌插图</td>
  </tr>
</table>
</center>
</div>

<p align="center" style="text-align:center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/export-result-dark.webp">
    <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/export-result-light.webp">
    <img src="assets/screenshots/export-result-light.webp" width="780" alt="EPUB 导出结果，显示文件大小、章节、文字转换、图片与特殊章节处理统计">
  </picture>
  <br>导出结果与异常统计
</p>

## 📖 全站体验增强

- **全站外观（实验性）**：可沿用网站、跟随系统、按固定时间切换或固定深色，提供柔灰、标准、深黑三档。新安装默认沿用网站；支持的环境可选择开启页面过渡优化，默认关闭。

<p align="center" style="text-align:center">
  <img src="assets/screenshots/dark-mode-comparison.webp" width="600" alt="会员专区深色模式修复前后的实机对比：左侧有大面积浅色背景，右侧配色统一">
  <br>深色模式修复前（左） · 修复后（右）
</p>

- 可**屏蔽评论区和社群图标**，隐藏小说详情及章节页的评论区，或隐藏顶栏的 Discord、QQ 入口。
- **在线简繁转换**可沿用网站的转换，或用 OpenCC 转换章节正文。选择全站覆盖时，网页文字和浏览器标签页标题也会转换。

<p align="center" style="text-align:center">
  <img src="assets/screenshots/comments-before-framed.webp" width="780" alt="屏蔽前，小说页面显示评论区"><br>
  评论区屏蔽前
</p>
<p align="center" style="text-align:center">
  <img src="assets/screenshots/comments-after-framed.webp" width="780" alt="屏蔽后，同一小说页面隐藏评论区"><br>
  评论区屏蔽后
</p>

## ⚙️ 个性化设置

通过网站侧栏的 **ESJ Helper 设置**、齿轮或下载窗口的 **更多设置**，也可以点击页脚版本号进入设置页面。

<p align="center" style="text-align:center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/settings-portrait-dark.webp">
    <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/settings-portrait-light.webp">
    <img src="assets/screenshots/settings-portrait-light.webp" width="680" alt="iPad 与 S24 Ultra 的 ESJ Helper 个性化设置，呈现导出、在线阅读及网络性能">
  </picture>
</p>

| 功能 | 说明 |
| --- | --- |
| 导出偏好 | 支持默认、自动检测和覆盖，可指定导出语言和转换引擎。简介页和书内目录可分别开关。 |
| 在线阅读 | 可独立设置全站外观、评论区、社群图标及阅读转换范围。 |
| 网络性能 | 分别设置同时下载的章节和图片数量，默认分别为 4 和 3。 |
| 偏好保存 | 设置自动保存，可在兼容的脚本管理器中跨镜像共享，也可恢复默认设置。 |
| 检查更新 | 支持自动检测和手动检查。 |

## 🔤 简繁转换

- **不转换**：保留原文，并在选区内分散抽取最多 9 章判断简繁。选区各章均确认使用混淆字体时显示「原文（混淆字体）」，其他证据不足的情况显示「原文（无法判断）」。
- **默认引擎**：沿用 ESJ Zone 站内简繁字表。
- **OpenCC**：支持词组转换，可选地域惯用语转换（默认关闭）。
- **繁化姬**：暂未开放。

| 转换方式 | 转换结果 |
| --- | --- |
| 不转换 | *姊姊*拿著手機，正在觀看一位著名作家的影片。 |
| 默认引擎 | *姊姊*拿着手机，正在观看一位**着名**作家的影片。 |
| OpenCC | *姊姊*拿着手机，正在观看一位**著名**作家的影片。 |
| OpenCC + 转换惯用语 | *姊姊*拿着手机，正在观看一位**著名**作家的**视频**。 |

## 🖥️ 兼容性

| 系统 | 浏览器 | 脚本管理器 | 实测 |
| --- | --- | --- | --- |
| Android | Via | 内置脚本管理器 | 🟢 |
| iPadOS | Safari | Userscripts | 🟢 |
| Windows | Chrome | Tampermonkey | 🟡 |

<sub>🟢 人工实测 · 🟡 AI 实测</sub>

## 🛡️ 质量验收

<p align="center" style="text-align:center">
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions"><img src="assets/badges/github-actions.png" width="44%" alt="Tested on GitHub Actions"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/48560278651"><img src="assets/badges/circleci.png" width="44%" alt="Verified on CircleCI"></a>
</p>
<p align="center" style="text-align:center">
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/51548892885"><img src="assets/badges/alpha.png" width="92" alt="Alpha · PASS"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/50696316707"><img src="assets/badges/beta.png" width="82" alt="Beta · PASS"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/49729557553"><img src="assets/badges/stable.png" width="97" alt="Stable · PASS"></a>
</p>

ESJ Helper 采用 Alpha、Beta 与 Stable 分阶段验收，通过多环境自动化测试核对阅读功能和导出结果，并使用 EPUBCheck 校验 EPUB 合规性。上方 PASS 徽章链接到各阶段已通过的版本验收记录。

[验收规范](https://github.com/Mr-233333/ESJ-Helper/blob/main/docs/quality/README.md)

## 🌐 隐私与网络

脚本使用浏览器现有登录状态读取章节，并按需请求封面、插图（可能跨域）、转换词库及版本信息。简繁转换与文件生成在本地完成，不主动上传书名、正文或导出文件，也不收集遥测数据。

诊断和调试默认关闭，报告不会自动上传，可能包含作品及章节编号，分享前请核查。[导出诊断](https://github.com/Mr-233333/ESJ-Helper/blob/main/docs/diagnostics.md) · [调试脚本](https://github.com/Mr-233333/ESJ-Helper/blob/main/docs/debug-script.md#快速开始)

请仅导出有权保存的内容，并遵守网站规则及作品版权。

## 📜 来源与许可

本项目基于 kaimenzzz 的《ESJ Zone 整本小说导出 TXT / EPUB》v2.0.1。[原脚本](https://greasyfork.org/scripts/592759)

自 2.2.7 起，维护者拥有著作权的贡献采用 [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans)。原脚本及此前按 MIT 发布的版本仍适用其 MIT 授权。第三方依赖及完整许可见 [LICENSE](https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE)。

## 🤖 AI 辅助开发

ESJ Helper 改版过程中使用了生成式 AI，辅助编写代码、排查兼容性问题、编写测试和整理文档。
