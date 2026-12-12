# ESJ Helper 开发指南

ESJ Helper 是面向 ESJ Zone 的用户脚本。源码采用 JavaScript ES Modules，使用 esbuild 构建为浏览器可安装的单文件脚本。仓库维护约定见 [AGENTS.md](AGENTS.md)。

## 提交身份

维护者提交及代维护者提交归属到 GitHub 账号 `Mr-233333`。新工作区先从已登录的 GitHub CLI 核对账号，再配置当前仓库。

```sh
maintainer_id="$(gh api user --jq 'select(.login == "Mr-233333") | .id')" &&
  test -n "$maintainer_id" &&
  git config --local user.name Mr-233333 &&
  git config --local user.email "${maintainer_id}+Mr-233333@users.noreply.github.com"
```

本地 Git 配置帮助核对作者身份。维护者正式提交使用以下方式取得 GitHub 验证签名。自动化工作流继续使用各自配置的机器人身份。

### GitHub 自动签名

用 `Mr-233333` 登录 GitHub 网页提交，或用同一账号通过 GraphQL `createCommitOnBranch` 提交。在历史 Verified 提交中，`Mr-233333` 是作者，`GitHub`（`web-flow`）是签名提交者。多文件更新可暂存后用以下示例创建签名提交。示例支持普通文件、二进制及删除，发布用主分支按授权快进到同一已验证提交。

```bash
set -euo pipefail
test "$(gh api user --jq .login)" = Mr-233333
git diff --cached --check
expected_tree="$(git write-tree)"
commit_sha="$(python3 - <<'PYTHON' | gh api graphql --input - --jq '.data.createCommitOnBranch.commit.oid'
import base64
import json
from subprocess import check_output

def git(*args):
    return check_output(["git", *args])

def paths(change):
    return git("diff", "--cached", "--no-renames", f"--diff-filter={change}",
               "--name-only", "-z").decode().strip("\0").split("\0")

additions = [{"path": path, "contents": base64.b64encode(git("show", ":" + path)).decode()}
             for path in paths("AM") if path]
deletions = [{"path": path} for path in paths("D") if path]
assert additions or deletions, "Stage the intended commit first"
print(json.dumps({
    "query": "mutation($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { oid } } }",
    "variables": {"input": {
        "branch": {"repositoryNameWithOwner": "Mr-233333/ESJ-Helper", "branchName": "dev"},
        "expectedHeadOid": git("rev-parse", "HEAD").decode().strip(),
        "message": {"headline": "Describe the update"},
        "fileChanges": {"additions": additions, "deletions": deletions},
    }},
}))
PYTHON
)"
gh api "repos/Mr-233333/ESJ-Helper/commits/$commit_sha" | jq -e --arg tree "$expected_tree" '
  .author.login == "Mr-233333" and .commit.verification.verified == true and .commit.tree.sha == $tree
'
```

`expectedHeadOid` 须等于目标分支的当前父提交。分支已经推进时先同步并复核暂存内容。签名和文件树检查通过后，获取远端提交并将本地分支快进到该提交。签名未通过时暂停发行，保留已发布的标签和历史验收记录。

## 环境与构建

使用 [.node-version](.node-version) 固定的 Node.js 24.11.1 和随附的 npm 11.6.2，在仓库根目录安装锁定的依赖。

```sh
npm ci
```

按任务选择对应构建命令。`dev` 的正式构建声明随其源码保留，实际公开版本与安装链接以[发布入口](docs/release.md#公开版本与安装入口)为准。

| 构建 | 命令 | 产物与版本来源 |
| --- | --- | --- |
| Alpha | `npm run build:alpha` | `ESJ-Helper.alpha.user.js`，取 [build.mjs](scripts/build.mjs) 的 Alpha 版本声明 |
| Beta | `npm run build:beta` | `ESJ-Helper.beta.user.js`，取同一构建脚本的 Beta 版本声明 |
| 正式版 | `npm run build` | `ESJ-Helper.user.js` 与版本徽章，取 [userscript-header.txt](src/userscript-header.txt) 的 `@version` |

每个脚本的元数据和界面版本使用同一版本值。构建目标为 ES2020，产物压缩为无外部模块导入的单文件。Safari Userscripts 4.x 的注入方式需通过解构参数的函数包裹校验。严格模式指令放在脚本自身的函数体内。构建产物通过对应命令维护。

新增构建输入时，将其纳入 Git 工作区并补齐对应的构建回归。修改构建入口、依赖、许可证或资源后，运行 `node scripts/acceptance/alpha.mjs --build-only`，同时核对常规构建和 Beta、Stable 的实际隔离候选构建。A42 复用干净构建的依赖和对照产物，校验候选脚本及正式版徽章的 SHA-256。隔离工作区按 Git 收集已跟踪及未忽略的新文件，无须为每个版本增补独立输入清单。

## 源码架构

| 入口 | 职责与注意事项 |
| --- | --- |
| [src/main.js](src/main.js)、[启动调度](src/site/startup.js) | `document-start` 检查设置路由，等待 `head` 注入字体隔离与早期样式，再按节点分别挂载导航、齿轮、设置页和下载入口。目标齐全后立即停止观察，晚到节点的额外等待窗口为五秒。离页暂停，BFCache 恢复后重新检查。详情页点击下载后等待站点就绪才读完整目录。 |
| [src/ui/](src/ui/) | 设置、弹窗、异步预览、时间显示和语言文案。直接打开设置链接时先做局部屏蔽，退出、初始化失败或等待四秒超时后恢复原页。顶栏根据可见按钮的占位切换布局，设置入口保留在末尾。 |
| [站点适配](src/site/)、[偏好存储](src/preferences.js) | 管理站点语言、原始页面与目录、在线阅读及镜像。脚本管理器的 GM 存储优先，旧本地偏好可迁移，缺少接口时使用本站存储。早期屏蔽缓存仅存两个屏蔽布尔值，有效期三十分钟。共享偏好未确认时，最多等待两秒恢复默认显示，GM 返回后再校正。 |
| [简繁转换](src/conversion/) | 默认引擎、字表缓存、OpenCC 和原文检测。在线阅读与导出依照各自选项转换，导出取原始内容。诊断、预览和导出共用 OpenCC 加载状态，序列化到页面执行的桥接函数体须自包含。 |
| [导出](src/export/) | 接收选区、书籍信息、转换函数和进度回调。EPUB 的资源编号和 ZIP 实例属于单次导出。篇章对象由同组章节共享，NCX 依赖对象身份区分同名篇章。 |
| [平台适配](src/platform/)、[版本检查](src/updates.js) | 带超时的请求、有序并发、脚本管理器跨域图片请求、文件交付与版本查询。 |

### EPUB 打包

[ZipWriter](src/export/epub/zip.js)接收路径、`Uint8Array` 与可选的 MIME、压缩策略。资源由导出模块生成。写入器使用 ZIP32，有意拒绝需要 ZIP64 的归档。首项 `mimetype` 使用 STORE，且无额外字段。

构建锁定并内嵌 fflate 0.8.3。正文、目录、样式、SVG 及可用的 TTF／OTF 资源使用 Raw DEFLATE Level 3，压缩收益为零或个别资源压缩出错则用 STORE。JPEG、PNG、WebP、GIF、WOFF／WOFF2、音视频及未知二进制资源默认使用 STORE。当前 EPUB 导出沿用原有图片处理，字体规则供后续资源接入。

`generate({ compress, signal, onProgress })` 异步返回归档 Blob。每次导出最多运行一个压缩 Worker，送入 Worker 的资源限制为 4 MiB。Worker 不可用时使用分块 DEFLATE，CRC32 和归档组装也分批让出主线程。AbortSignal 终止压缩并释放待打包资源。关闭「EPUB 无损压缩」会使用异步 STORE。

### 下载任务

TXT 与 EPUB 每次提交有效表单都会创建独立的 AbortController。从原文准备、章节及图片请求、重试等待到打包都传递同一个信号。原文及字表读取有多个消费者时共享请求，最后一个消费者离开后才中止。脚本管理器无法中止的 GM 请求、浏览器图片编码及独立共享的 OpenCC 脚本加载可以完成，导出任务丢弃迟到结果。点击文件链接交给浏览器的同步边界关闭取消操作。

下载弹窗在设置、进度和结果之间切换。连续导出验收通过 [resumeDownloadSettings](scripts/acceptance/online-download.mjs)执行「返回下载设置」，并在 Stable 样例中检查结果面板退出、两种导出入口恢复、原选区和转换设置保留、计时清除。涉及状态转换的变更须同步核对三个验收层级。各阶段独立报告实际进度，计时使用 `performance.now()`。趣味提示由 [download-tips.js](src/ui/download-tips.js)维护，页面隐藏、取消或任务结束时停止动画及轮换。减少动态效果时采用静态进度样式、普通提示文字并立即切换界面。

每次换句使用单段星星位移，时长为 `min(290, 160 + 3.6 × 像素距离)` ms，小于 1px 随换句对齐。换成长句时按 `ease-in-out` 计算安全交接点，再淡入文字；换成短句时在旧文字消失后启动位移。O32 用可控时钟与浏览器实际布局测量验证可见文字至少保留约 2px 的安全间距，换句后恢复 6px。 使用同一组 6px 宽度差样本，Alpha.1 向左分两段共 290ms，在 170ms 时到达第一个 2px 终点。Alpha.2 双向各使用一段 181.6ms 的位移，向左在 170ms 时已移动 5.952px。桌面 Chromium 与 WebKit 的定向验证通过，移动设备上的观感仍待实测。

构建会核对 npm 安装的 fflate 版本、MIT 声明及许可证 SHA-256。更新依赖时需同步审查 `LICENSE` 和 userscript 模板中的共享 MIT 声明。

### 特殊章节判定

- 阅读、简繁抽样、TXT／EPUB 共用章节访问状态。密码控件与正文内的锁定标记共同判定密码章节，登录、访问限制、空正文和网络错误分别处理。密码锁定沿用缺章占位与统计。浏览器在线预检沿用同一访问状态，再校验固定章节身份和正文长度。
- 混淆检测使用正文或其子节点的字体绑定、页内声明或内嵌 CSS、字体资源头部做三态判定。`mapped` 和 `uncertain` 均保留原始正文，`normal` 按现有转换流程处理。字体资源不额外下载，结构检查不解压字体。阅读时重新检查迟到的样式或正文绑定。
- O06 和 O17 覆盖合成字体三态与阅读、导出保护。O33 覆盖访问状态及密码章节缺章流程。特殊章节专项统一离线，字体夹具仅包含合成头部。线上固定用例使用普通公开章节，CI 无需登录或访问受限样本。实际字体渲染与解锁留待授权会话中的实机专项验证。

## 开发与专项文档

- 修复缺陷时先复现，选择最接近业务行为的[离线回归入口](docs/quality/alpha.md#离线回归)。真实网站的问题可按对应层级的联网样本复现。
- 从[质量体系](docs/quality/README.md)选择验收层级。[Alpha](docs/quality/alpha.md)说明快速回归和在线冒烟，[Beta](docs/quality/beta.md)说明候选构建、跨浏览器和压力测试，[Stable](docs/quality/stable.md)说明正式候选与发布准入。
- [CI 指南](docs/ci.md)提供本地验收依赖、手动触发和失败排查。[发布流程](docs/release.md)维护版本晋升、公开下载、徽章与更新日志。
