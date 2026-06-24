# ReLum Next

ReLum Next 是根据原 ReLum 的《下一代学习型靶场需求规格说明书》和《下一代学习型靶场架构设计说明书》重新设计的前端原型项目。

本项目不依赖原 ReLum 代码结构，目标是从零实现一套本地优先、路径驱动、边学边动手的网络安全学习型靶场体验。当前实现已经加入本地 API 雏形，用于承载 Lab 运行时、Compose 受控执行、安全审查、Challenge 校验、Progress JSON 存储、Content Registry 校验、AI Provider Registry 和 AI Gateway。

## 当前实现范围

- Academy 主线学习工作台
- Lesson 当前任务文档式学习布局
- Challenge Flag 输入、本地校验和后端防重复计分
- Hint 分级解锁、后端扣分和审计
- 任务证据与复盘记录，优先保存到本机报告目录
- Docker Compose 靶场运行时状态面板
- Local API：Lab runtime、Compose 受控执行、Challenge verifier、Progress JSON store、Report JSON store、Audit JSONL log、Content Registry、AI Provider Registry、AI Gateway
- Labs 管理页面、Manifest 安全审查和操作计划
- `labs/sqli-basic` 本地靶场模块目录契约
- Blue Team Cases 列表
- Content Packs 校验入口
- Settings 运行时、AI、安全策略和审计日志
- 深色、低噪声、操作型产品视觉系统

## 设计方向

当前前端采用顶部导航、居中学习正文和下沉式辅助工具区。学习路径、任务、挑战、提示、靶场运行时和 AI 助教保持可操作，但避免把产品定位、竞品调研和架构原则展示给最终用户；这些说明只保留在 `docs/requirements.md` 和 `docs/architecture.md`。

## 技术栈

- React
- Vite
- lucide-react
- 原生 CSS 设计系统

## 开发

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```

本地 Lab API 单独启动：

```bash
npm run api
```

可选本机配置：

```bash
cp relum.config.example.json relum.config.json
```

`relum.config.json` 默认不提交到 git。Local API 会读取该文件和 `RELUM_*` 环境变量，并在 Settings 页面展示实际来源。

默认地址：

- 前端：`http://127.0.0.1:5173`
- Local API：`http://127.0.0.1:4174`

Labs 页面会优先连接 Local API。API 不可用时，页面显示“本地服务未连接”，不再使用静态运行时结果冒充真实状态；API 可用时，启动、停止、重置和日志按钮会请求 Local API，由 Local API 执行固定的 Docker Compose 操作，不在前端直接拼接或执行 Docker 命令。

学习进度会优先保存到 `data/progress.json`，Local API 不可用时保留浏览器 `localStorage` 回退；初始进度从 0 开始，旧版示例种子不会再作为真实学习记录展示。

所有题目完成状态都以本地 Flag 校验正确作为唯一标准。前端不提供手动完成按钮，`PUT /api/progress` 也不会接受客户端写入的 `done`、`solved` 或分数。

任务证据与复盘会优先保存到 `data/reports/`，Local API 不可用时保留浏览器 `localStorage` 暂存。报告内容用于本地学习复盘，不会发送到云端。

本地 API 会把靶场操作计划、Flag 校验、Hint 解锁、复盘保存、AI Provider 检查和 AI 助教响应记录到 `data/audit.log`。Settings 页面只读取该本机审计日志；API 不可用时显示不可用状态，不把浏览器进度记录伪装成审计日志。

Content Packs 页面会读取 Local API 的 Content Registry 报告，校验内容包 ID、引用完整性、运行能力和关联 Lab 安全审查；API 不可用时不展示静态安装结果。

Settings 页面会读取 Local API 的 `/api/runtime`、AI Provider Registry 和审计日志，展示真实 Docker/Compose 探测结果、`relum.config.json` 状态、环境变量来源、数据目录和本机存储文件统计。AI 支持本地 Ollama、LM Studio、自定义 OpenAI-compatible endpoint 以及常见云端 Provider 的配置状态展示；密钥只通过环境变量存在于本地 API 进程。学习页 AI 助教通过 Local API 的 AI Gateway 发送脱敏后的课程上下文；Provider 未配置、不可达或本地 API 断开时，会回退到本地学习提示，不向云端发送内容。

## 验证

```bash
npm run verify
```

该命令执行 ESLint、生产构建、Local API smoke test 和客户端密钥泄露扫描，确保 Challenge 答案不会进入 `src` 或 `dist` 客户端产物。

## 目录结构

```text
local-api/
├── server.js
└── services/
labs/
└── sqli-basic/
src/
├── app/
├── content/
├── features/
│   ├── academy/
│   ├── cases/
│   ├── challenges/
│   ├── content-packs/
│   ├── labs/
│   ├── lessons/
│   └── progress/
└── shared/
data/
└── .gitkeep
```

## 后续开发方向

- 增加内容包文件导入和 schema 文件校验
- 增加 Docker/Compose manifest 导入向导
- 将 Lab Runtime 从 dry-run 扩展到受控执行
- 增加 Challenge 尝试频率限制
- 扩展 Lesson Workspace 的证据采集和复盘模块
