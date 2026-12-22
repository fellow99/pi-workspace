# 101-version-0.23.0 — 任务清单

## Phase A: 上游检出与准备
- [ ] A1. pi-web checkout v0.23.0（已在 origin）
- [ ] A2. 各壳清理中间文件/临时文件
- [ ] A3. 各壳确认当前分支与 package.json 版本

## Phase B: Patch 重建与合并
- [ ] B1. pi-desktop patches/v0.23.0/ 重建（0001-plugin-platform）
- [ ] B2. pi-desktop-hos patches/v0.23.0/ 重建（0000-plugin + 0001-workspace-picker + 0002-session-export + 0003-system-back）
- [ ] B3. pi-desktop-ark patches/v0.23.0/ 重建（7 patches，含 directory-browser + validate 合并）
- [ ] B4. pi-desktop-android patches/v0.23.0/ 重建（7 patches，同 ark）
- [ ] B5. 验证补丁链：pristine worktree apply + reverse 全部 dirty=0

## Phase C: 构建
- [ ] C1. pi-desktop npm ci + prepare-next + build
- [ ] C2. pi-desktop-hos HAP 构建
- [ ] C3. pi-desktop-ark HAP 构建
- [ ] C4. pi-desktop-android APK 构建

## Phase D: 官网
- [ ] D1. pi-desktop-website 版本号/描述更新
- [ ] D2. 插件机制区块（doc 014 落页）
- [ ] D3. 提交 + tag v0.23.0

## Phase E: README + CI
- [ ] E1. 父 README + 四壳 README 版本更新
- [ ] E2. pi-desktop CI workflow tag 更新
- [ ] E3. pi-desktop-android CI workflow tag 更新

## Phase F: Tag
- [ ] F1. pi-desktop tag v0.23.0
- [ ] F2. pi-desktop-hos tag v0.23.0
- [ ] F3. pi-desktop-ark tag v0.23.0
- [ ] F4. pi-desktop-android tag v0.23.0

## Phase G: Linux arm64 打包
- [ ] G1. SSH 192.168.0.119 同步 pi-workspace
- [ ] G2. pi-desktop Linux arm64 构建
- [ ] G3. 部署冒烟测试

## Phase H: Windows 本机测试
- [ ] H1. 设置 DeepSeek KEY
- [ ] H2. 创建沙箱工作区
- [ ] H3. 文本对话
- [ ] H4. 图片分析对话
- [ ] H5. 端侧环境能力测试（能力对照清单）
