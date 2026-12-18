# 版本晋升与发布

## 公开版本与安装入口

| 渠道 | 当前入口 |
| --- | --- |
| 正式版 | `2.7.1`，由 [GitHub 最新正式发行](https://github.com/Mr-233333/ESJ-Helper/releases/latest)与 [Sleazy Fork](https://sleazyfork.org/scripts/606727)分发。 |
| Beta | `2.7.1-beta.1`（历史预发布），[GitHub 预发布](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.1-beta.1) · [安装脚本](https://github.com/Mr-233333/ESJ-Helper/releases/download/v2.7.1-beta.1/ESJ-Helper.beta.user.js)。 |
| Alpha | 内部测试 `2.7.2-alpha.5`，[从 dev 获取 Alpha 候选脚本](https://raw.githubusercontent.com/Mr-233333/ESJ-Helper/dev/ESJ-Helper.alpha.user.js)。 |

更新本表时，以 GitHub 已发布的标签及文件为准。正式版关注 [main 的脚本元数据](https://github.com/Mr-233333/ESJ-Helper/blob/main/src/userscript-header.txt)，开发分支的正式构建声明可能仍来自该分支的基准。脚本内「检查更新」使用 [updates.js](../src/updates.js) 查询 Sleazy Fork 正式版元数据。Beta 由 GitHub 的预发布附件分发。

## 发布准入

[v2.7.1](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.7.1) 已正式发布，见[正式验收记录](quality/stable.md#271-正式验收记录)和[附件上传记录](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49730936139)。[Beta.1 验收记录](quality/beta.md#271-beta1-发布记录)与[预发布附件上传](https://github.com/Mr-233333/ESJ-Helper/actions/runs/49686680563)保留供对照。

正式 Beta 和 Stable 须同时核对游客报告与[登录态门禁](ci.md#受保护的自动验收)，身份必须一致。无可信报告或仅有手动轻预检时禁止发行。

| 层级 | 晋升与交付 |
| --- | --- |
| Alpha | 在 `dev` 保留确认过的实际候选及构建结果，完成 [Alpha 验收](quality/alpha.md)。需要对照安装时引用候选提交的固定文件。 |
| Beta | 使用已验收的开发候选更新 Beta 声明与分支文档，并重建 Beta 脚本。若是纯版本晋升，先核对归一化版本字符串后的脚本与 Alpha 逐字节一致。若晋升时还有改动，先核对实际变更范围。对最终提交使用 `candidate=beta` 运行完整 [Beta 验收](quality/beta.md)。 |
| 正式版 | 按授权从已认可的标签或独立发布分支准备正式构建。审查差异，避免带入后续开发改动。正式发布要求 [Stable 自动化验收](quality/stable.md)通过，由维护者对该候选人工确认。 |

[构建命令](../DEVELOPMENT.md#环境与构建)只用于所选的版本。保留候选提交、验证过的产物及其 SHA-256。必测项失败、受阻或缺失时暂停发行。已有分支、标签与发行记录按任务授权处理。

### 发布前签名核对

按[开发指南](../DEVELOPMENT.md#github-自动签名)由 GitHub 自动签名。固定最终候选后，在上传附件、创建发布标签或推进正式分支之前核对提交。以下命令使用验收对应的完整提交 SHA。

```sh
gh api "repos/Mr-233333/ESJ-Helper/commits/$candidate_sha" |
  jq -e '.author.login == "Mr-233333" and .commit.verification.verified == true'
```

作者、签名或查询结果有误时暂停发布。已发行的标签与原验收记录按当时的提交保留。

### 正式版发布许可

从通过的 Stable 运行下载 `stable-acceptance.json`。确认提交、候选 SHA-256、变更和限制后，由维护者记录确认并执行只读准入检查：

```sh
node scripts/acceptance/stable-release.mjs preflight stable-acceptance.json --maintainer-confirmed
```

缺少维护者确认时输出 `SKIP`。此命令不会发布文件或改动标签。维护者的确认应明确对应当次验收的提交与候选哈希。若正式发布准备改变了候选、徽章或待打标签的提交，先重新验收相应提交。

## 创建发行

1. 固定候选提交，按[发布前签名核对](#发布前签名核对)验证作者及 GitHub 签名。确认标签指向该提交，检查版本声明、构建文件、验收中使用的版本与界面显示一致。
2. 发布草稿中上传通过验收的文件。以验收报告及本地构建核对文件名、大小和 SHA-256，取得一致结果后再公开。若上传受阻，保持草稿并核对实际附件状态。
3. Beta 选择 GitHub Pre-release，Latest 继续指向正式版。发布 Beta 时更新本页的 Beta 安装入口，正式版分支、正式版徽章及 Sleazy Fork 渠道按正式发布授权维护。
4. 正式发布更新获授权的 `main`，使正式脚本、两份 README 的徽章链接、缓存参数和更新日志对应同一版本。按发布范围验证 Sleazy Fork 实际提供的版本及更新查询。
5. 从公开安装 URL 重新下载附件并核对 SHA-256。核对 Release 类型与标签提交、脚本版本、安装链接和脚本内更新检查。记录真实结果与尚未通过的步骤。

Beta 流程的已完成示例见 [Beta.2 发布验收](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48510429359)与[公开发行页](https://github.com/Mr-233333/ESJ-Helper/releases/tag/v2.6.0-beta.2)。

## 轻量化发布

- 以已确认的发布范围、候选提交及汇总报告为依据。评审限于本次发布差异，优先读取 CI 汇总，失败时再查看相关步骤日志。
- 每个最终候选执行一次对应层级的完整验收。遇到必测失败、外部阻塞或候选身份不一致时暂停发行，保留真实结果。
- 候选提交、版本及产物 SHA-256 一致时，复用已通过的验收结果和原产物。若失败仅发生在附件传输环节，核对草稿状态后续传。发布后仍按公开渠道核对。

### Actions 附件上传备用方案

本地发行工具上传失败时，保留已核对的草稿，用临时 GitHub Actions 工作流上传已验收附件。

1. 从已验收提交建立临时发布分支。将工作流限制为该分支上上传文件变更触发，检出验收报告中的完整提交 SHA，关闭 checkout 持久凭据。上传文件直接取自该提交。
2. 工作流使用最小的 `contents: write`，以 `GH_TOKEN: ${{ github.token }}` 调用 GitHub CLI。上传前核对提交签名、文件名、版本、大小及 SHA-256，并确认发行 ID、标签、目标提交和草稿类型。
3. 用 `gh release upload` 把文件上传到已有草稿。在 GitHub API 核对附件状态为 `uploaded`，文件大小和 `digest` 与验收一致。若已有同名附件，先比对摘要，遇到不一致暂停发行。
4. 核对成功后按正常流程公开发行并执行发布后核对。删除远端临时分支，保留运行链接供追溯。临时工作流只存在于临时分支。

已运行的示例见 [Beta.2 附件上传](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48511282223)及 [2.6.0 正式版附件上传](https://github.com/Mr-233333/ESJ-Helper/actions/runs/48730908514)。

## 发布后核对

正式发行公开后运行：

```sh
node scripts/acceptance/stable-release.mjs post-publish stable-acceptance.json
```

SR01 核对 GitHub Release、Latest、标签提交、安装地址与发行附件摘要。SR02 从公开地址重新下载，核对 SHA-256、版本和徽章，并检查 Sleazy Fork 的正式版更新元数据。未公开时记 `SKIP`，外部服务受阻记 `BLOCKED`，身份或产物不一致记 `FAIL`。单独记录结果，发布前验收不代替公开核对。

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
