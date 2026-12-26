# Stable 验收

Stable 复用 74 项构建与离线、5 项压力，另验 7 项游客访问与导出、4 项升级及一致性、5 项跨章操作，共 **95 项核心检查**，另有 3 项必测界面和 AUTH01–13。共 29 个不同章节、16 份文件。报告状态沿用[质量体系](README.md#状态与判定)。

## 正式候选

Stable 各 Job 使用 `ESJ_ACCEPTANCE_CANDIDATE=stable`。验收从同一 `dev` 提交复制源码到临时目录，写入[已验收 Beta](../../scripts/acceptance/stable-baselines.mjs)对应的正式版本，再执行现有 `npm run build` 生成 `ESJ-Helper.user.js` 与版本徽章。验收构建在临时目录进行，发布以通过验收的正式脚本与徽章的 SHA-256 为准。验收汇总核对实际注入文件、正式候选版本、提交、SHA-256 和执行平台。

SP02 及 SP03 使用[基准清单](../../scripts/acceptance/stable-baselines.mjs)固定的上一正式版与已公开 Beta。基准准备不改变产品。

## 独立授权样本

游客 BG01–03 各核对访问及界面。雨狐 1788983302 只取 SL 的第 9–14 话，复用第 9 话响应。1795967436 的 627682 验默认引擎繁体 TXT 与 OpenCC 繁体 EPUB，1589853571 的 84462 验简体和原文 EPUB、混排及注音。共 8 章、6 文件。

AUTH01–03 仅一次预检，复用首章。AUTH04–13 在隔离容器串行导出 9 EPUB、1 TXT。按固定 ID 核实实际章节、选区和资源，目录漂移或无法访问时阻断。

- 1796840387 取 633826、633997、634470、634495、634862，核对层级及真实章名，前三章另验简体 TXT。
- 1747656708 取 527266、527636、527872、528300，另验 629210 原字体、629935 混淆转换保护、340055 普通转换。527636 只按同次响应确认普通、有效映射或有明确证据的缺来源安全拒绝。527872 必须成功。
- 1711139277 取 363757、268402、268400、268407、268406、268404，另验 268326、273316。核对插图和目录，不跟随站外链接。
- 1724568952 取 637588，核对简介富文本、原生折叠、动画 WebP 解码、引用和字节。仅匿名读取获准主机中的明确图源。实际播放与 Apple Books 分页仍需实机。

## 发布前检查

| 编号 | 内容 |
| --- | --- |
| SP01 | 新会话安装正式候选，检查初始化、默认设置、界面版本。通过模拟正式版元数据核对当前与较新版本的更新提示和入口。 |
| SP02 | 实际运行上一公开正式版，保存偏好后在同一站点会话切换到正式候选。核对旧偏好迁移、刷新后保持及共享存储接管。 |
| SP03 | 对比公开 Beta 的固定提交和文件哈希。归一化脚本头、运行时、调试协议三处版本值后，正式候选须与已验收 Beta 逐字节一致。 |
| SP04 | 使用两轮干净构建的校验结果，核对测试候选和版本徽章的 SHA-256。 |
| SL01 | 从继承用例打开的《雨狐小姐的日常》详情页预检第 9–14 话，验证公开正文、连续范围、两个篇章与真实插图。 |
| SL02 | 导出第 9–14 话原文 TXT，核对完整正文、BOM、章序、段落、来源与图片占位。导出后点击「返回下载设置」，检查表单恢复、选区与转换设置保留、计时清除。 |
| SL03 | 保持同一下载窗口，导出第 10–14 话 OpenCC 简体 EPUB。核对范围、下载状态恢复、跨篇章目录与跳转、封面、插图、正文及 EPUBCheck 的零 Fatal、零 Error、零 Warning。再次通过「返回下载设置」核对表单恢复。 |
| SL04 | 从目录进入第 10 话，核对简繁转换及评论屏蔽的实际效果。切换到第 11 话并执行前进、后退。 |
| SL05 | 刷新章节及返回书页，核对实际显示与保存的阅读偏好。 |

联网验收沿用 [CI 请求限制](../ci.md#在线请求预算)。SL 用例复用 BG01 的公开访客会话和书页，将章节预检用于完整文件对照。测试只有两个短选区导出，不用于压力比较。真实小说内容和电子书不进入报告或附件。

## 运行与报告

通过 [Stable acceptance](../../.github/workflows/stable-acceptance.yml) 手动触发。构建及离线在 GitHub，在线只在所选的 GitHub Actions 或 CircleCI 平台执行。两种平台均校对同一正式候选的身份。

本地按 [CI 环境](../ci.md#本地环境)安装依赖与两个浏览器。以下命令覆盖正式候选的构建和离线检查：

```sh
export ESJ_ACCEPTANCE_CANDIDATE=stable
node scripts/acceptance/stable-release.mjs fetch-baselines
candidate_dir="$(node scripts/acceptance/candidate.mjs)"
export ESJ_ACCEPTANCE_CANDIDATE_DIR="$candidate_dir"
node scripts/acceptance/alpha.mjs --build-only
node scripts/acceptance/beta.mjs offline
```

临时候选的发布身份见统一报告。组合在线命令为 `node scripts/acceptance/beta.mjs online`。本地分项结果用于排查，发布准入使用完整工作流的 `stable-acceptance.json`。测试后清理临时候选目录。

## 维护者确认与发布后核对

维护者在 Beta 实测后按[发布流程](../release.md#发布准入)一次授权对应的 Stable 候选。正式验收、可信 AUTH、候选身份及条件授权均匹配后自动放行。Playwright 覆盖对应浏览器引擎，实际设备或阅读器兼容性以验证过的环境为准。

SR01 与 SR02 仅在公开发行后执行。分别核对正式发行类型、标签、Latest、公开下载入口，再重新下载并核对文件字节、版本、徽章和 Sleazy Fork 更新通道。发布前报告将这两项明确标为 `SKIP`，命令和处理方式见 [发布后核对](../release.md#发布后核对)。

## 历史证据

[v2.7.1 正式发行](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.1) · [完整验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49729557553) · [登录验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49730293566) · [独立演练](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49687272146)
