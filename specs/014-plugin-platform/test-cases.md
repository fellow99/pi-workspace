# 014 插件机制 —— 测试用例（test-cases）

> 本轮交付门槛：**单元测试 + 类型检查 + 构建**；功能测试（TC-F*）按用户安排延后。

## A. 单元测试（node:test，`packages/plugin-host/test/`）

| 编号 | 用例 | 期望 |
|---|---|---|
| TC-U001 | manifest 缺 `contract` | 判为非本工程插件（`null`），不抛 |
| TC-U002 | `contract: 2` | 不接管 + WARN |
| TC-U003 | `slots: ["panel","bogus"]` | 校验失败，错误信息含字段名 |
| TC-U004 | `runtime: "isolated"` 在无 isolated 能力端 | 降级 inprocess + WARN |
| TC-U005 | `settings.fields` 缺 `key`/`type` | 校验失败 |
| TC-U006 | config 写未知 key | 丢弃 + WARN，其余保留 |
| TC-U007 | config 类型不符（number←string） | 强制转换或拒写（实现为：可转换则转换，否则拒写并报错） |
| TC-U008 | `password` 字段 | 落 `secrets.json`；`load()` 不回显；掩码接口只给 `hasValue` |
| TC-U009 | config 超过 512 KiB | 拒写 + 错误 |
| TC-U010 | 并发两次 `set()` | 串行队列，最终文件为后一次结果且 JSON 完整 |
| TC-U011 | registry 增删改 | 原子写；`purge` 删目录，默认保留 |
| TC-U012 | 网关权限过滤（isolated，未申报 `native.dialog`） | `permission_denied` |
| TC-U013 | 网关协议编解码 | `invoke/result/error/event` 往返一致 |
| TC-U014 | 配置根四端解析 | desktop/hos=`~/.pi-desktop`；ark/android=`<filesDir>/pi-desktop`；env 覆盖生效 |

## B. 集成（脚本，本机）

| 编号 | 用例 | 期望 |
|---|---|---|
| TC-I001 | hello-plugin inprocess：`echo` invoke | 返回同参 |
| TC-I002 | hello-plugin inprocess：`emit` → 事件 | 收到 `{channel,data}` |
| TC-I003 | hello-plugin isolated：`echo` + `config.set/get` | 与 TC-I001/002 一致 |
| TC-I004 | 禁用插件 | invoke 返回 `plugin_not_found`；标签/分区消失 |
| TC-I005 | 坏插件（导出非函数） | 加载失败 + WARN，其它插件正常 |

## C. 构建（交付门槛）

| 编号 | 用例 | 期望 |
|---|---|---|
| TC-B001 | `packages/plugin-host` `tsc --noEmit` | 通过 |
| TC-B002 | `pi-desktop` `tsc --noEmit` | 通过 |
| TC-B003 | `node scripts/patches.mjs status` | `无补丁`（构建窗口外 pristine） |
| TC-B004 | `prepare-next`（应用补丁 → 往返 SHA-256 → next build → 回退） | 全绿；`../pi-web` `git status --porcelain` 空 |
| TC-B005 | 四端 `tsc`/编译入口无类型错误 | 通过 |

## D. 功能测试（延后，用户安排）

| 编号 | 用例 |
|---|---|
| TC-F001 | 装插件 → 面板标签可见、内容渲染、主题跟随 |
| TC-F002 | 设置分区改值 → 立即生效 + 后端收到 `config.changed` |
| TC-F003 | 后端 emit → 面板实时刷新 |
| TC-F004 | password 字段在 UI 中掩码显示、保存后不回显 |
| TC-F005 | isolated 下权限硬拒（调用未申报 `native.dialog`） |
| TC-F006 | 手机端（手机布局）设置分区三级导航正常 |
| TC-F007 | 卸载（保留/清空）与禁用三部分同消 |
| TC-F008 | 四端一致（desktop/hos/ark/android） |
