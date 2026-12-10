# 版本晋升与发布

## 公开版本与安装入口

| 渠道 | 当前入口 |
| --- | --- |
| 正式版 | `2.5.4`，由 [GitHub 最新正式发行](https://github.com/Mr-233333/ESJ-Helper/releases/latest)与 [Sleazy Fork](https://sleazyfork.org/scripts/606727)分发。 |
| Beta | `2.6.0-beta.2`，[GitHub 预发布](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.6.0-beta.2) · [安装脚本](https://github.com/Mr-233333/ESJ-Helper/releases/download/v2.6.0-beta.2/ESJ-Helper.beta.user.js)。 |
| Alpha | 当前开发候选为 `2.6.0-alpha.5`，[从固定标签安装对应 Alpha 对照脚本](https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/v2.6.0-beta.2/ESJ-Helper.alpha.user.js)。 |

更新本表时，以 GitHub 已发布的标签及文件为准。正式版关注 [main 的脚本元数据](https://github.com/Mr-233333/ESJ-Helper/blob/main/src/userscript-header.txt)，开发分支的正式构建声明可能仍来自该分支的基准。脚本内「检查更新」使用 [updates.js](../src/updates.js) 查询 Sleazy Fork 正式版元数据。Beta 由 GitHub 的预发布附件分发。

## 发布准入

| 层级 | 晋升与交付 |
| --- | --- |
| Alpha | 在 `dev` 保留确认过的实际候选及构建结果，完成 [Alpha 验收](quality/alpha.md)。需要对照安装时引用候选提交的固定文件。 |
| Beta | 使用已验收的开发候选更新 Beta 声明与分支文档，并重建 Beta 脚本。若是纯版本晋升，先核对归一化版本字符串后的脚本与 Alpha 逐字节一致，再用 `candidate=beta` 运行完整 [Beta 验收](quality/beta.md)。 |
| 正式版 | 按授权从已认可的标签或独立发布分支准备正式构建。审查差异，避免带入后续开发改动。正式发布仍需当前自动化结果、独立检查、真机和 EPUB 阅读器的实际证据。完整的自动化门禁见[待实施规划](quality/stable.md)。 |

[构建命令](../DEVELOPMENT.md#环境与构建)只用于所选的版本。保留候选提交、验证过的产物及其 SHA-256。必测项失败、受阻或缺失时暂停发行。已有分支、标签与发行记录按任务授权处理。

## 创建发行与发布后核对

1. 固定候选提交，确认标签指向该提交，检查版本声明、构建文件、验收中使用的版本与界面显示一致。
2. 发布草稿中上传通过验收的文件。以验收报告及本地构建核对文件名、大小和 SHA-256，取得一致结果后再公开。若上传受阻，保持草稿并核对实际附件状态。
3. Beta 选择 GitHub Pre-release，Latest 继续指向正式版。发布 Beta 时更新本页的 Beta 安装入口，正式版分支、正式版徽章及 Sleazy Fork 渠道按正式发布授权维护。
4. 正式发布更新获授权的 `main`，使正式脚本、两份 README 的徽章链接、缓存参数和更新日志对应同一版本。按发布范围验证 Sleazy Fork 实际提供的版本及更新查询。
5. 从公开安装 URL 重新下载附件并核对 SHA-256。核对 Release 类型与标签提交、脚本版本、安装链接和脚本内更新检查。记录真实结果与尚未通过的步骤。

Beta 流程的已完成示例见 [Beta.2 发布验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48510429359)与[公开发行页](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.6.0-beta.2)。

## 正式版徽章

[徽章生成器](../scripts/update-badges.mjs)从正式脚本的 `@version` 读取版本，从 [Sleazy Fork JSON API](https://api.sleazyfork.org/scripts/606727.json)读取 `total_installs`。版本徽章可以单独生成，无需访问网络。

```sh
npm run badges:version
npm run badges:update
npm run badges:update -- --output-dir /tmp/esj-badge-preview
```

徽章模板及锁定数字图集位于 [scripts/badges](../scripts/badges/)。生成器检查尺寸、透明度及数字区外的像素。若安装量数字超出模板容量，保留旧图并报告。现有 [徽章工作流](../.github/workflows/readme-badges.yml)在 `dev` 只预览并生成校验值，在 `main` 则按计划、手动触发或匹配文件变更更新确有像素变化的图片。安装量读取失败时查看对应 Job，正式版本徽章仍可单独更新。

## 更新日志

[CHANGELOG.md](../CHANGELOG.md)和 GitHub 发行说明按实际变化整理。正式版以上一正式版为基准。Beta 以上一同系列的公开 Beta 为基准，同系列首次 Beta 以上一正式版为基准。

发行说明每条用相关 emoji 开头，只写用户可感知的功能变化、修复和兼容性改进。构建来源、晋升过程、验收用例及校验值放在可追溯的开发与验收记录中。发布前逐条比对基准与实际改动，两份 README 的面向用户说明保持一致。
