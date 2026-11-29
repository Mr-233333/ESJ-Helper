# ESJ Helper：一键导出小说全文，支持多种设置

[繁體中文](https://github.com/Mr-233333/ESJ-Helper/blob/main/README.zh-TW.md)

在 ESJ Zone 的小说详情页导出 TXT 或 EPUB。可以选择章节范围、编辑导出用的书名和作者，以及指定简体或繁体。

## 功能

- **章节范围**按目录顺序填写起止位置。两个数字相同就导出单章。
- **书名与作者**自动填入详情页的信息，导出前可以修改。书名也用于命名文件。
- **简繁转换**可选不转换、简体或繁体，应用到书名、章节标题和正文。按钮与弹窗的语言跟随站点设置。
- **TXT** 导出 UTF-8 纯文本，插图显示为文字占位。
- **EPUB** 生成带目录和书籍信息的电子书，并嵌入成功下载的封面和插图。

## 使用方法

1. 安装 ESJ Helper，并在浏览器中登录 ESJ Zone。
2. 打开 `www.esjzone.one` 或 `www.esjzone.cc` 上的小说详情页。
3. 点击书籍操作栏里的 **下载／下載**。
4. 确认书名、作者、章节范围和简繁设置，再选择 **导出 TXT** 或 **导出 EPUB**。

## 兼容性

已在 Android Via 和 iPadOS Safari Userscripts 上使用，并通过桌面 Chrome 的页面和下载测试。桌面端可使用 Tampermonkey。Edge 尚未完成端到端验证。

## 网络与使用范围

脚本使用浏览器当前的登录状态读取目录里的章节，必要时读取站内简繁字表。选择 EPUB 时，脚本还会访问页面提供的封面和插图地址。跨域请求权限用于下载这些图片。

文件在浏览器本地生成。脚本没有遥测或上传导出文件的功能。请只导出你有权保存的内容，并遵守网站规则和作品版权。

## 来源与许可

本脚本基于 kaimenzzz 发布的《ESJ Zone 整本小说导出 TXT / EPUB》v2.0.1，增加了章节选择、可编辑的书籍信息、封面嵌入、简繁切换和移动端适配。[原脚本](https://greasyfork.org/scripts/592759)

从 2.2.7 起，维护者拥有著作权的贡献采用 CC BY-NC-ND 4.0。该许可允许署名后非商业分享原样发布的内容。原脚本以及此前已按 MIT 发布的版本继续适用其 MIT 授权。完整的上游 MIT 许可附在源码和仓库的许可文件中。[CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans) · [许可文件](https://github.com/Mr-233333/ESJ-Helper/blob/main/LICENSE)

## AI 辅助开发

ESJ Helper 改版过程中使用了生成式 AI，辅助编写代码、排查兼容性问题、编写测试和整理文档。维护者负责确定功能，并在 Android Via 和 iPadOS Safari Userscripts 上做了实际使用验证。
