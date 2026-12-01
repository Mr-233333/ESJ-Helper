<div class="readme-hero" align="center">
  <h1>📚 ESJ Helper</h1>
  <p class="hero-tagline">一键导出小说全文 · TXT / EPUB</p>
  <p class="hero-screenshot">
    <img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/esj-helper-download.webp?v=2.3.1" width="780" alt="ESJ Helper 下载窗口，显示章节范围、OpenCC 转换引擎、惯用语开关与 TXT、EPUB 导出按钮">
  </p>
  <p class="hero-actions">
    <a href="https://sleazyfork.org/zh-CN/scripts/606727"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/sleazy-fork.png" width="44%" alt="在 Sleazy Fork 安装"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/github.png" width="44%" alt="在 GitHub 查看源码"></a>
  </p>
  <p class="hero-meta">
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md#241"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/version.png?v=2.4.1" width="105" alt="版本 2.4.1"></a>
    <a href="https://sleazyfork.org/zh-CN/scripts/606727/stats"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/installs.png" width="85" alt="Sleazy Fork 累计安装量快照，点击查看实时统计"></a>
    <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/license.png" width="172" alt="查看项目与第三方许可"></a>
  </p>
  <p class="hero-credit"><a href="https://chatgpt.com/"><img src="https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/refs/heads/main/assets/badges/built-with-chatgpt.png" width="132" alt="Built with ChatGPT"></a></p>
  <p class="hero-links">简体中文 · <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/README.zh-TW.md">繁體中文</a> · <a href="https://github.com/Mr-233333/ESJ-Helper/blob/main/CHANGELOG.md">Changelog</a></p>
</div>

## 🧭 安装与使用

1. 从 [Sleazy Fork](https://sleazyfork.org/zh-CN/scripts/606727) 安装脚本，并在浏览器中登录 ESJ Zone。
2. 打开 `esjzone.one` 或 `esjzone.cc`（含 www 子域名） 上的小说详情页，点击书籍操作栏里的 **下载／下載**。
3. 确认书名、作者、章节范围和简繁设置，再选择 **导出 TXT** 或 **导出 EPUB**。

## 📦 导出功能

<p>
  <img align="right" src="assets/badges/apple-books-recommended-compact.svg" width="220" height="64" alt="Apple Books">
  推荐使用<br>
  <strong>Apple Books</strong>
</p>
<br clear="all">

| 功能 | 说明 |
| --- | --- |
| 章节范围 | 按目录顺序填写起止位置，两个数字相同即可导出单章。 |
| 书名与作者 | 自动填入详情页的信息，导出前可编辑。书名也用于命名文件。 |
| 简繁转换 | 可转换书名、目录标题和正文，支持站内默认引擎和 OpenCC。界面语言跟随站点设置。 |
| EPUB | 保留篇章和小章节层级，写入书籍信息，并嵌入成功下载的封面和插图。 |
| TXT | 导出 UTF-8 纯文本，插图显示为文字占位。 |

## 🔤 简繁转换

1. 想保留原文时，选 **不转换**。脚本会抽读所选章节，显示原文的简繁检测结果。
2. 选 **简体中文** 或 **繁体中文** 后，再选转换引擎。**默认转换引擎**沿用 ESJ Zone 的站内字表。**OpenCC** 按词组和上下文转换，简体使用大陆字形，繁体使用台湾正体。**繁化姬**目前是灰色预留项。
3. 选 OpenCC 后，可以打开 **转换惯用语**。开关默认关闭，此时仍会区分「頭髮」和「發出」。打开后，简体方向也会将台湾用词换成大陆用词，繁体方向会将大陆用词换成台湾用词。

| 转换方式 | 转换结果 |
| --- | --- |
| 不转换 | *姊姊*拿著手機，正在觀看一位著名作家的影片。 |
| 默认引擎 | *姊姊*拿着手机，正在观看一位**着名**作家的影片。 |
| OpenCC | *姊姊*拿着手机，正在观看一位**著名**作家的影片。 |
| OpenCC + 转换惯用语 | *姊姊*拿着手机，正在观看一位**著名**作家的**视频**。 |

## 🖥️ 兼容性

| 操作系统 | 浏览器 | 脚本管理器 | 测试状态 |
| --- | --- | --- | --- |
| Android | Via | 内置脚本管理器 | 🟢 人工实测 |
| iPadOS | Safari | Userscripts | 🟢 人工实测 |
| Windows | Chrome | Tampermonkey | 🟡 AI 实测 |

## 🌐 网络与使用范围

脚本使用浏览器当前的登录状态读取目录里的章节，必要时读取站内简繁字表。选择 EPUB 时，脚本还会访问页面提供的封面和插图地址。跨域请求权限用于下载这些图片。

脚本在小说详情页通过 jsDelivr 后台加载固定版本的 OpenCC 库。加载失败时仍可导出原文或使用默认转换引擎。OpenCC 转换在浏览器本地完成，书名和正文不会发送给 CDN 或在线转换服务。

文件在浏览器本地生成。脚本没有遥测或上传导出文件的功能。请只导出你有权保存的内容，并遵守网站规则和作品版权。

## 📜 来源与许可

本脚本基于 kaimenzzz 发布的《ESJ Zone 整本小说导出 TXT / EPUB》v2.0.1，增加了章节选择、可编辑的书籍信息、封面嵌入、简繁切换和移动端适配。[原脚本](https://greasyfork.org/scripts/592759)

从 2.2.7 起，维护者拥有著作权的贡献采用 CC BY-NC-ND 4.0。该许可允许署名后非商业分享原样发布的内容。原脚本以及此前已按 MIT 发布的版本继续适用其 MIT 授权。完整的上游 MIT 许可附在源码和仓库的许可文件中。[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans) · [许可文件](https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE)

OpenCC 转换使用 `opencc-js 1.4.2`。引擎代码采用 MIT，内含的 OpenCC 字典采用 Apache-2.0。相关署名和许可随依赖说明列在仓库许可文件中。[opencc-js](https://github.com/nk2028/opencc-js)

## 🤖 AI 辅助开发

ESJ Helper 改版过程中使用了生成式 AI，辅助编写代码、排查兼容性问题、编写测试和整理文档。
