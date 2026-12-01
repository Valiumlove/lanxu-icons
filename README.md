# Lanxu Icons · 图标集镜像

**一份订阅链接，给策略组和节点配上图标。** 本仓库把社区主流的代理客户端图标集**整套镜像**到自己的仓库（含全部图片文件），每日自动从上游同步；上游删库、迁仓、改名都不影响使用。配套站点：[Lanxu Space](https://lanxu-space.pages.dev)。

图标集是 Shadowrocket「自訂圖示集」使用的 JSON 格式（`{"name": ..., "icons": [{"name": ..., "url": ...}]}`）；其中单个图标的 url 也可以直接用作 Surge / Loon / Quantumult X / Stash 的 `icon-url`。

## 使用方法

1. 在下方表格里挑一套，复制订阅链接（raw 直链）。
2. Shadowrocket：设置 → 自訂圖示集 → 新增，粘贴链接。
3. 其他客户端：把单个图标的 url 填到对应策略组的 `icon-url`。

## 图标集清单

<!-- SETS:START -->
（首次构建后自动生成）
<!-- SETS:END -->

## 同步与完整性

- `scripts/build.mjs` 每日从 `config/sets.json` 所列上游拉取整套 JSON 与全部图片，图片地址改写为本仓库地址后写出 `sets/<id>.json`，并生成根目录 `index.json`。
- 失败政策：某套上游拉取失败或任一图片下载失败时，整套保留上一次的镜像版本，不写入残缺数据；构建日志会如实列出失败明细。
- 每套的原作者与原仓库见 `index.json` 与下方声明。

## 版权与声明

- 本仓库是**镜像**：全部图标的权利归各自原作者所有，名单见 [LICENSES/THIRD-PARTY-NOTICES.md](LICENSES/THIRD-PARTY-NOTICES.md)。所列上游仓库均**未声明许可证**，本镜像不主张任何权利，仅为可用性目的重新分发，并完整保留出处。
- 原作者如需下架其作品，请开 Issue，将在核实后移除对应图标集。
- 维护者立场见 [CAUTION](CAUTION)。本仓库自有代码与文档（构建脚本、说明文字）以 MIT 条款提供，见 [LICENSE](LICENSE)。
