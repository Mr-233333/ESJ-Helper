# Stable 验收

Stable 是正式发布前的自动化验收。它继承 [Alpha](alpha.md) 与 [Beta](beta.md) 的 116 项核心检查，并增加 9 项，共 **125 项核心检查**。另外沿用 Beta 的 3 项必测界面辅助检查与 N01 的非阻断标志。报告状态沿用[质量体系](README.md#状态与判定)。

## 正式候选

Stable 各 Job 使用 `ESJ_ACCEPTANCE_CANDIDATE=stable`。验收从同一 `dev` 提交复制源码到临时目录，写入[已验收 Beta](../../scripts/acceptance/stable-baselines.mjs)对应的正式版本，再执行现有 `npm run build` 生成 `ESJ-Helper.user.js` 与版本徽章。验收构建在临时目录进行，发布以通过验收的正式脚本与徽章的 SHA-256 为准。验收汇总核对实际注入文件、正式候选版本、提交、SHA-256 和执行平台。

2.7.0 的升级基准为 [v2.6.1](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.6.1)。业务逻辑对照使用维护者已实测的 [v2.7.0-beta.1](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.0-beta.1)，对应 [Beta 验收记录](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48992747711)。

2.7.1 的 SP02 升级基准为 [v2.7.0](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.0)。SP03 等待新 Beta 正式通过并发布后再固定提交、运行与摘要。在此之前仅允许非发布演练。

## 独立授权样本

继承 AUTH01–08，扩展至圣女约 9 章、恶党含 527872 周边约 12 章、回归者 1711139277 约 20 章。合计按 ID 去重，连续选区各自核对正文、目录、字体和插图，另取回归者已读普通章做 TXT 对照。扩展 ID、真实图片和特殊标题尚待审核，缺失时阻断，禁止猜号或全书遍历。282156 排除在常规清单外。无密码提交。演练不计为正式验收。

## 发布前检查

| 编号 | 内容 |
| --- | --- |
| SP01 | 新会话安装正式候选，检查初始化、默认设置、界面版本。通过模拟正式版元数据核对当前与较新版本的更新提示和入口。 |
| SP02 | 实际运行上一公开正式版，保存偏好后在同一站点会话切换到正式候选。核对旧偏好迁移、刷新后保持及共享存储接管。 |
| SP03 | 对比公开 Beta 的固定提交和文件哈希。归一化两个版本字段后，正式候选须与已验收 Beta 逐字节一致。 |
| SP04 | 使用两轮干净构建的校验结果，核对测试候选和版本徽章的 SHA-256。 |
| SL01 | 从继承用例打开的《雨狐小姐的日常》详情页预检第 9–14 话，验证公开正文、连续范围、两个篇章与真实插图。 |
| SL02 | 导出第 9–14 话原文 TXT，核对完整正文、BOM、章序、段落、来源与图片占位。导出后点击「返回下载设置」，检查表单恢复、选区与转换设置保留、计时清除。 |
| SL03 | 保持同一下载窗口，导出第 10–14 话 OpenCC 简体 EPUB。核对范围、下载状态恢复、跨篇章目录与跳转、封面、插图、正文及 EPUBCheck 的零 Fatal、零 Error、零 Warning。再次通过「返回下载设置」核对表单恢复。 |
| SL04 | 从目录进入第 10 话，核对简繁转换及评论屏蔽的实际效果。切换到第 11 话并执行前进、后退。 |
| SL05 | 刷新章节及返回书页，核对实际显示与保存的阅读偏好。 |

联网验收沿用 [CI 请求限制](../ci.md#在线请求预算)。SL 用例复用 Beta 的公开访客会话和书页，将章节预检用于完整文件对照。测试只有两个短选区导出，不用于压力比较。真实小说内容和电子书不进入报告或附件。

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

正式发布准入需要 Stable 自动化必测项通过及维护者人工确认。维护者核对当次提交、候选哈希、变更和已知限制，按 [发布流程](../release.md#发布准入)记录结论。Playwright 覆盖对应浏览器引擎，实际设备或阅读器兼容性以验证过的环境为准。

SR01 与 SR02 仅在公开发行后执行。分别核对正式发行类型、标签、Latest、公开下载入口，再重新下载并核对文件字节、版本、徽章和 Sleazy Fork 更新通道。发布前报告将这两项明确标为 `SKIP`，命令和处理方式见 [发布后核对](../release.md#发布后核对)。
