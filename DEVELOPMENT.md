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

提交前执行 `git var GIT_AUTHOR_IDENT` 和 `git var GIT_COMMITTER_IDENT`，确认两者均使用 `Mr-233333` 和对应的 noreply 邮箱。若身份不符，检查仓库配置和环境变量中的覆盖值。推送后在 GitHub 提交页确认归属。自动化工作流继续使用各自配置的机器人身份。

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

## 源码架构

| 入口 | 职责与注意事项 |
| --- | --- |
| [src/main.js](src/main.js)、[启动调度](src/site/startup.js) | `document-start` 检查设置路由，等待 `head` 注入字体隔离与早期样式，再按节点分别挂载导航、齿轮、设置页和下载入口。目标齐全后立即停止观察，晚到节点的额外等待窗口为五秒。离页暂停，BFCache 恢复后重新检查。详情页点击下载后等待站点就绪才读完整目录。 |
| [src/ui/](src/ui/) | 设置、弹窗、异步预览、时间显示和语言文案。直接打开设置链接时先做局部屏蔽，退出、初始化失败或等待四秒超时后恢复原页。顶栏根据可见按钮的占位切换布局，设置入口保留在末尾。 |
| [站点适配](src/site/)、[偏好存储](src/preferences.js) | 管理站点语言、原始页面与目录、在线阅读及镜像。脚本管理器的 GM 存储优先，旧本地偏好可迁移，缺少接口时使用本站存储。早期屏蔽缓存仅存两个屏蔽布尔值，有效期三十分钟。共享偏好未确认时，最多等待两秒恢复默认显示，GM 返回后再校正。 |
| [简繁转换](src/conversion/) | 默认引擎、字表缓存、OpenCC 和原文检测。在线阅读与导出依照各自选项转换，导出取原始内容。诊断、预览和导出共用 OpenCC 加载状态，序列化到页面执行的桥接函数体须自包含。 |
| [导出](src/export/) | 接收选区、书籍信息、转换函数和进度回调。EPUB 的资源编号和 ZIP 实例属于单次导出。篇章对象由同组章节共享，NCX 依赖对象身份区分同名篇章。 |
| [平台适配](src/platform/)、[版本检查](src/updates.js) | 带超时的请求、有序并发、脚本管理器跨域图片请求、文件交付与版本查询。 |

## 开发与专项文档

- 修复缺陷时先复现，选择最接近业务行为的[离线回归入口](docs/quality/alpha.md#离线回归)。真实网站的问题可按对应层级的联网样本复现。
- 从[质量体系](docs/quality/README.md)选择验收层级。[Alpha](docs/quality/alpha.md)说明快速回归和在线冒烟，[Beta](docs/quality/beta.md)说明候选构建、跨浏览器和压力测试，[Stable](docs/quality/stable.md)说明正式候选与发布准入。
- [CI 指南](docs/ci.md)提供本地验收依赖、手动触发和失败排查。[发布流程](docs/release.md)维护版本晋升、公开下载、徽章与更新日志。
