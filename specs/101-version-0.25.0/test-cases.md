# 101-version-0.25.0 — 测试用例

> 依据 spec §3 D9；运行环境：Windows x64（本机）/ Debian 12 x64（CI）/ Ubuntu 22.04.5 arm64（192.168.0.119）/ Android 真机（CI/adb）/ 鸿蒙真机（CI）。
> 前置：DeepSeek API KEY 在设置页配置（运行时注入，禁止落盘文档）。

## TC-01 版本徽标（F1–F5）

- 步骤：启动应用 → 主界面版本区
- 预期：徽标读取 `web v0.25.0 · pi v1.11.0`；应用内版本 0.25.0（Android 经 `dumpsys` / manifest 断言 versionCode 2500）

## TC-02 基本功能四件套（每端）

1. **DeepSeek API KEY**：设置 → 模型/凭证区输入 KEY → 保存无报错
2. **沙箱工作区**：在沙箱内创建测试目录 → 工作区选择器可见 → 新建会话成功
3. **文本对话**：输入「介绍一下你自己」→ 得到非空回复、工具卡片正常渲染
4. **图片分析对话**：上传一张图片 + 请求描述 → 回复含图片理解内容，无控制台报错

## TC-03 插件机制冒烟（Windows + Android 抽测）

- Settings › Plugins 可见插件分区；插件 tab 在右面板出现时归插件所有
- 目录选择器 Tab/权限流可用（hos/ark/android 抽测）；`system-back` 行为保持：Settings/抽屉可被系统返回键关闭

## TC-04 预览密钥轮换 fail-closed（四壳构建期/启动期）

- 启动日志包含「预览密钥已轮换」；`.next/prerender-manifest.json` 与 `.next/server/preview-props.json` 的 preview secrets 都被刷新
- 人为使轮换失败（只读或缺少 preview-props.json）→ 启动中止并输出明确错误，不进入 Next 服务

## TC-05 能力对照清单抽测（`docs/能力对照清单.md`）

- 按文档抽样相关项，每端至少抽 3 项环境能力（如文件选择器、原生通知、终端 capability）
- 通过标准：行为与清单描述一致；失败项记录根因（区分上游行为变化 vs 本壳缺陷）

## TC-06 Linux arm64 部署（C5/F3 同场）

- 192.168.0.119 `/data/pi-workspace` 构建产物部署 → TC-02 四件套 → TC-01 徽标

## TC-07 回归基线

- 上轮 v0.24.1 已 PASS 的冒烟项（smoke-desktop / smoke-node22 / probe-renderer 等）本轮全量重跑；失败即回 bugfix 阶段

## 非目标（本轮不测）

- macOS（未安排）；安装/卸载全流程（Linux arm64 部署包验证其部署性，安装向导流程按既有口径待验证）
