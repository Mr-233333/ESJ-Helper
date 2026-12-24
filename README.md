<div class="readme-hero" align="center">
  <h1>📚 ESJ Helper</h1>
  <p class="hero-tagline">一键导出小说·全站体验增强</p>
  <p class="hero-screenshot">
    <img src="assets/screenshots/download-dialog.webp" width="780" alt="ESJ Helper 下载窗口，显示章节范围、OpenCC 转换引擎、惯用语开关与 TXT、EPUB 导出按钮">
  </p>
  <p class="hero-website">
    <a href="https://esj-helper.dogetech.lol/"><img src="assets/badges/website.png" width="44%" alt="查看 ESJ Helper 官网"></a>
  </p>
  <p class="hero-actions">
    <a href="https://sleazyfork.org/zh-CN/scripts/606727"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/sleazy-fork.png" width="44%" alt="在 Sleazy Fork 安装"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/github.png" width="44%" alt="在 GitHub 查看源码"></a>
  </p>
  <p class="hero-meta">
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md#272"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/version.png?v=2.7.2" width="105" alt="版本 2.7.2"></a>
    <a href="https://sleazyfork.org/zh-CN/scripts/606727/stats"><img src="assets/badges/installs.png" width="85" alt="Sleazy Fork 累计安装量快照，点击查看实时统计"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE"><img src="assets/badges/license.png" width="172" alt="查看项目与第三方许可"></a>
  </p>
  <p class="hero-credit"><a href="https://chatgpt.com/"><img src="assets/badges/built-with-chatgpt.png" width="132" alt="Built with ChatGPT"></a></p>
  <p class="hero-links">简体中文 · <a href="README.zh-TW.md">繁體中文</a> · <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md">Changelog</a></p>
</div>

## ✨ 功能概览

- 按需选择章节，将小说导出为 TXT 或 EPUB。
- 调整全站页面显示，按阅读习惯精简界面。
- 保留原文，或使用站内引擎和 OpenCC 转换简繁。
- 集中管理导出、在线阅读和下载偏好。

## 🧭 安装与使用

1. 从 [Sleazy Fork](https://sleazyfork.org/zh-CN/scripts/606727) 安装脚本，并在浏览器中登录 ESJ Zone。
2. 打开 `esjzone.one` 或 `esjzone.cc`（支持带或不带 `www`）上的小说详情页，点击书籍操作栏里的 **下载／下載**。
3. 确认书名、作者、章节范围和简繁设置，再选择 **导出 TXT** 或 **导出 EPUB**。

<p align="center">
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

<table>
  <tr>
    <td width="50%" align="center"><img src="assets/screenshots/epub-cover.webp" width="100%" alt="阅读器中显示的 EPUB 封面"><br>封面</td>
    <td width="50%" align="center"><img src="assets/screenshots/epub-toc.webp" width="100%" alt="阅读器中显示的 EPUB 多级目录"><br>多级目录</td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="assets/screenshots/epub-reading.webp" width="100%" alt="阅读器中的 EPUB 正文排版"><br>正文排版</td>
    <td width="50%" align="center"><img src="assets/screenshots/epub-illustration.webp" width="100%" alt="阅读器中显示的 EPUB 内嵌插图"><br>内嵌插图</td>
  </tr>
</table>

## 📖 全站体验增强

- 可**屏蔽评论区和社群图标**，隐藏小说详情及章节页的评论区，或隐藏顶栏的 Discord、QQ 入口。
- 可在「在线阅读 → 屏蔽设置」开启**屏蔽广告**。默认关闭，开启后隐藏已知广告，不拦截广告请求或追踪。
- **在线简繁转换**可沿用网站的转换，或用 OpenCC 转换章节正文。选择全站覆盖时，网页文字和浏览器标签页标题也会转换。

<p align="center">
  <img src="assets/screenshots/comments-before-framed.webp" width="780" alt="屏蔽前，小说页面显示评论区"><br>
  评论区屏蔽前
</p>
<p align="center">
  <img src="assets/screenshots/comments-after-framed.webp" width="780" alt="屏蔽后，同一小说页面隐藏评论区"><br>
  评论区屏蔽后
</p>

## ⚙️ 个性化设置

通过网站侧栏的 **ESJ Helper 设置**、齿轮或下载窗口的 **更多设置**，也可以点击页脚版本号进入设置页面。

<p align="center">
  <img src="assets/screenshots/settings-page.webp" width="780" alt="ESJ Helper 完整设置页面">
</p>

| 功能 | 说明 |
| --- | --- |
| 导出偏好 | 支持默认、自动检测和覆盖，可指定导出语言和转换引擎。简介页和书内目录可分别开关。 |
| 在线阅读 | 屏蔽设置集中管理评论区、社群图标和广告，另可设置阅读转换范围。 |
| 网络性能 | 分别设置同时下载的章节和图片数量，默认分别为 4 和 3。 |
| 偏好保存 | 设置自动保存，可在兼容的脚本管理器中跨镜像共享，也可恢复默认设置。 |
| 检查更新 | 支持自动检测和手动检查。 |

[2.7.3-beta.1](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.3-beta.1) 中，转换偏好、Apple Books 兼容、屏蔽设置和阅读简繁转换默认折叠。两个 EPUB 兼容选项可独立开启，默认均关闭。

- 多级目录兼容仅在目录回到中间层时采用 J1，保留 NCX，省略 EPUB 3 必需的 NAV。这类文件不符合 EPUB 3 规范。书内目录页仍由原开关控制。
- 随机文件名后缀可减少导入时复用旧缓存的机会，无法保证清除缓存，改名后可能不继承阅读进度。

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

<p align="center">
  <img src="assets/screenshots/mobile-sidebar-framed.webp" width="24%" alt="窄屏侧栏中的 ESJ Helper 设置入口">
  <img src="assets/screenshots/wide-sidebar-framed.webp" width="64%" alt="宽屏页面布局及侧栏中的 ESJ Helper 设置入口">
  <br>窄屏侧栏 · 宽屏页面与侧栏
</p>

## 🛡️ 质量验收

<p align="center">
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions"><img src="assets/badges/github-actions.png" width="44%" alt="Tested on GitHub Actions"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/48560278651"><img src="assets/badges/circleci.png" width="44%" alt="Verified on CircleCI"></a>
</p>
<p align="center">
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/51548892885"><img src="assets/badges/alpha.png" width="92" alt="Alpha · PASS"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/50696316707"><img src="assets/badges/beta.png" width="82" alt="Beta · PASS"></a>
  <a href="https://github.com/Mr-233333/ESJ-Helper/actions/runs/49729557553"><img src="assets/badges/stable.png" width="97" alt="Stable · PASS"></a>
</p>

ESJ Helper 采用 Alpha、Beta 与 Stable 分阶段验收，通过多环境自动化测试核对阅读功能和导出结果，并使用 EPUBCheck 校验 EPUB 合规性。上方 PASS 徽章链接到各阶段已通过的版本验收记录。

[验收规范](docs/quality/README.md)

## 🌐 隐私与网络

前台导出时，支持屏幕唤醒锁的浏览器会尝试保持屏幕常亮。系统可能因省电策略拒绝请求。

图片响应过大时，脚本会尝试分块下载，需要图床支持 HTTP Range。暂时失败的插图会在首轮结束后集中补抓一次。EPUB 保留混淆正文的原始编码及可安全保留的备用字体，普通缺字的显示取决于阅读器和设备字体。

脚本沿用浏览器的登录状态读取章节。导出 EPUB 时按需向图片来源请求封面和插图，也可能跨域下载图片。简繁转换与文件生成均在浏览器本地完成，书名和正文不会发送给 CDN 或在线转换服务。脚本无遥测，也不会上传导出文件。

ESJ Helper 内置 OpenCC 转换引擎，空闲时可从 PyPI 或镜像下载并校验词库。各站点分别缓存数据，简转繁可复用已解包的词库。浏览器缺少原生 Brotli 支持时，脚本还会下载标准字典。「更多设置 → 缓存管理」只读查看当前站点的资源状态。

[导出诊断](docs/diagnostics.md)默认关闭。在「更多设置 → 诊断与调试」确认启用后，从下一次 TXT 或 EPUB 导出开始记录。结果页可直接保存本次 JSON。设置页可导出最近一份报告，脚本管理器私有存储可用时保留 24 小时，否则仅本页有效。关闭诊断会清除记录。报告不会自动上传，分享前请检查。

[调试脚本](docs/debug-script.md#快速开始)有独立开关，每次导入都需要确认。运行中点「结束调试」可继续或确认结束，跨页续跑需要同一标签页和脚本管理器私有存储。连续切书后，返回设置会留在目标作品。关闭调试将清除调试报告和待恢复任务。2.7.3 起，主动调试报告可能包含作品和章节编号，可关联阅读记录。分享前请核查。

请仅导出有权保存的内容，并遵守网站规则及作品版权。

## 📜 来源与许可

本脚本基于 kaimenzzz 发布的《ESJ Zone 整本小说导出 TXT / EPUB》v2.0.1，增加了章节选择、可编辑的书籍信息、封面嵌入、简繁切换和移动端适配。[原脚本](https://greasyfork.org/scripts/592759)

从 2.2.7 起，维护者拥有著作权的贡献采用 CC BY-NC-ND 4.0。该许可允许署名后非商业分享原样发布的内容。原脚本以及此前已按 MIT 发布的版本继续适用其 MIT 授权。完整的上游 MIT 许可附在源码和仓库的许可文件中。[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans) · [许可文件](https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE)

OpenCC 转换使用 `opencc-js 1.4.2`。引擎代码采用 MIT，按需下载的 OpenCC 字典采用 Apache-2.0。相关署名和许可随依赖说明列在仓库许可文件中。[opencc-js](https://github.com/nk2028/opencc-js)

## 🤖 AI 辅助开发

ESJ Helper 改版过程中使用了生成式 AI，辅助编写代码、排查兼容性问题、编写测试和整理文档。
