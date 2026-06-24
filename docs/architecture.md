# ReLum Next 架构设计说明书

更新日期：2026-06-11

## 1. 架构定位

ReLum Next 的架构必须服务“本地安装型靶场”定位。系统默认部署在用户自己的机器上，前端只是本地靶场管理和学习入口，核心能力来自本地 API、内容注册表、Lab Runtime、Docker/Compose Adapter、进度存储、Challenge 校验和安全策略。

架构不能假设稳定云端服务存在；离线或弱网环境下，已安装的课程、镜像和本地模型应继续可用。

## 2. 总体结构

```text
relum-next/
├── app-client/                 # React 前端管理界面
├── local-api/                  # 本地 API，负责运行时、进度、校验和审计
├── content/
│   ├── built-in/               # 内置课程、挑战、案例
│   └── packs/                  # 用户安装的内容包
├── labs/
│   └── sqli-basic/
│       ├── manifest.json       # Lab 描述、健康检查、安全策略
│       ├── compose.yml         # 本地靶场服务
│       └── seed/               # 初始数据
├── data/
│   ├── progress.json           # 本地学习进度
│   ├── audit.log               # 本地审计事件
│   └── reports/                # 用户复盘和证据
└── relum.config.json           # 本机配置
```

第一阶段当前代码仍采用 Vite 单前端原型，但领域边界应按上述结构设计，避免把内容、运行时、校验逻辑继续写死在 UI 组件里。

## 3. 运行时架构

```text
Web Client
  │
  ▼
Local API
  ├── Content Registry
  ├── Progress Service
  ├── Challenge Verifier
  ├── Lab Runtime
  │     ├── Compose Adapter
  │     ├── Docker Adapter
  │     └── Health Check Runner
  ├── AI Gateway
  └── Safety Guard
        │
        ▼
Docker / Compose / Local Files
```

模块职责：

- Web Client：展示课程、任务、挑战、运行状态和反馈，不承载产品定位说明。
- Local API：统一本地操作入口，屏蔽 Docker、文件系统和模型 Provider 细节。
- Content Registry：加载、校验和索引内容包。
- Lab Runtime：负责启动、停止、重置、日志、端口和健康检查。
- Challenge Verifier：负责 Flag 和自动检查，不把答案暴露给前端静态代码。
- Safety Guard：在启动前审查高危 Compose 配置。
- AI Gateway：统一接入本地和云端 AI，执行脱敏和上下文裁剪。
- AI Provider Registry：声明本地、OpenAI-compatible、自定义和云端 Provider，密钥只读取本地环境变量，不进入前端包。

## 4. Lab Manifest 设计

Lab Manifest 是本地安装型靶场的核心契约。

```json
{
  "schemaVersion": "1.0.0",
  "id": "lab-web-sqli-basic",
  "title": "SQL 注入基础靶场",
  "runtime": "compose",
  "composeFile": "compose.yml",
  "services": [
    {
      "name": "web",
      "image": "python:3.12-alpine",
      "ports": [{ "container": 80, "host": "auto", "bind": "127.0.0.1" }]
    }
  ],
  "healthChecks": [
    { "id": "web-http", "type": "http", "service": "web", "path": "/login", "expectedStatus": 200 }
  ],
  "reset": {
    "strategy": "compose-down-volumes",
    "destroys": ["sqli-data"]
  },
  "safety": {
    "allowOutbound": false,
    "privileged": false,
    "hostNetwork": false,
    "dockerSocketMount": false,
    "resourceLimits": { "cpu": "1", "memory": "512m" }
  },
  "bindings": {
    "lessons": ["lesson-sqli-character"],
    "challenges": ["challenge-sqli-character-login"]
  }
}
```

Manifest 校验规则：

- 缺少健康检查时给出警告。
- 使用 host network、privileged、Docker socket 时默认阻断。
- 可写宿主机目录挂载必须要求显式确认。
- 对外绑定非本机地址必须要求显式确认。
- 所有关联 Lesson 和 Challenge ID 必须能在 Content Registry 中解析。

## 5. Compose Adapter

Compose Adapter 负责把 Manifest 映射为本地命令：

- `install(labId)`：检查镜像、目录、配置和端口。
- `start(labId)`：执行 `docker compose up -d`。
- `stop(labId)`：执行 `docker compose stop`。
- `reset(labId)`：按 Manifest 策略清理数据卷。
- `status(labId)`：读取容器状态、端口、资源占用。
- `logs(labId, service)`：读取服务日志。
- `health(labId)`：执行 HTTP/TCP/command 健康检查。

Adapter 不允许 UI 直接拼接 shell 命令；所有命令必须由 Local API 生成并记录审计。

## 6. 数据存储

第一阶段使用 Local API 管理的数据目录，浏览器本地存储只作为 API 不可用时的临时暂存，不作为设置页、审计页或内容包安装状态的数据来源。

建议存储：

- `progress.json`：任务状态、Challenge 状态、提示解锁、得分。
- `audit.log`：启动、停止、重置、Flag 提交、提示解锁、安全阻断。
- `reports/`：用户复盘、证据、截图路径和修复记录。
- `relum.config.json`：Docker 路径、端口范围、AI Provider、安全策略；不存在时由 Local API 明确报告默认值和环境变量来源。

存储约束：

- 用户学习数据必须默认留在本机。
- 重置 Lab 不能删除学习进度和报告。
- 进度导入导出必须使用版本化 schema。
- 第一阶段 Local API 使用 `data/progress.json` 保存进度记录；前端只保留 `localStorage` 作为 API 不可用时的临时 UI 状态回退，并且不得信任其中的 solved、done、score。
- 第一阶段 Local API 使用 `data/reports/` 保存任务证据与复盘记录；前端只提交报告内容和展示最近记录，API 不可用时保留浏览器本地暂存。
- 第一阶段 Hint 解锁和 Flag 计分由 Local API 更新 `progress.json`，前端只消费返回的进度快照；题目完成、分数和 solved 状态只能由 Flag 校验接口写入。
- `PUT /api/progress` 只允许保存当前选中任务等 UI 状态，不能接受客户端传入的 done、solved、score 或审计完成事件。
- 设置页必须通过 `/api/runtime` 展示真实运行时和存储快照，包括 Docker/Compose 探测结果、配置文件路径、数据目录、`progress.json`、`audit.log` 和 `reports/` 的存在状态、大小、更新时间。
- 审计日志只从 Local API 的 `data/audit.log` 读取；API 不可用时显示不可用，不使用进度记录伪造审计流。

## 7. 内容包架构

Content Pack 用于扩展本地靶场内容。

```text
content-pack/
├── pack.json
├── lessons/
├── challenges/
├── labs/
│   └── lab-id/
│       ├── manifest.json
│       └── compose.yml
└── assets/
```

导入流程：

1. 读取 `pack.json`。
2. 校验 License、schemaVersion 和唯一 ID。
3. 校验 Lesson、Challenge、Lab 引用完整性。
4. 执行 Manifest 安全审查。
5. 生成安装预览。
6. 用户确认后写入本地内容目录。

第一阶段 Local API 提供内置 Content Registry 报告端点，用于校验内容包引用完整性、运行能力和关联 Lab 安全审查；前端只展示该报告，API 不可用时显示不可用，不保留静态安装结果回退。

## 8. 前端边界

前端负责可操作体验：

- 路径、课程、任务和挑战展示。
- Lab 状态、日志、端口和健康检查结果展示。
- Flag 提交表单、提示解锁、进度反馈。
- 设置页面中的 Docker、AI、安全策略配置。

前端不负责：

- 展示产品定位、调研来源和架构原则。
- 直接执行 Docker 命令。
- 保存明文答案或敏感 Flag 校验逻辑。
- 绕过 Local API 修改进度、分数和审计日志。

当前前端模块边界：

- `src/app/shell/`：只承载应用外壳、顶部导航和视图分发，不组合具体课程、靶场或设置业务。
- `src/features/learning/`：承载学习页整体编排，包括学习概览、路径面板、当前任务和辅助工具区。
- `src/features/lessons/`：只处理 Lesson 内容、任务清单和任务教程结构，不关心全局导航。
- `src/features/labs/`：只处理 Lab 运行时状态、操作计划和 Manifest 安全审查展示。
- `src/features/challenges/`：只处理 Challenge 状态、提示、Flag 提交和校验反馈。
- `src/features/settings/`：只处理 Docker、AI Provider、安全策略、真实本机配置和审计相关展示；运行时和存储模式来自 `/api/runtime`，审计事件只从 Local API 的 `data/audit.log` 读取，API 不可用时显示不可用。

## 9. 安全架构

Safety Guard 在 Lab 启动前执行：

- Compose 文件静态检查。
- Manifest 安全字段检查。
- 端口绑定检查。
- 危险 volume 检查。
- 资源限制检查。
- 外联策略检查。

审计事件必须覆盖：

- Lab 安装、启动、停止、重置。
- 高危配置阻断。
- Flag 提交结果。
- Hint 解锁和扣分。
- AI 外部 Provider 调用。

Challenge 安全边界：

- Challenge 元数据可以进入前端，但答案、正则、动态校验密钥和自动检查脚本必须只存在于 Local API 或后端受控运行时。
- 前端只允许执行格式校验和提交请求，不能包含可推出答案的 `flagRule`。
- 构建验证必须扫描客户端源码和构建产物，阻止已知 Flag 或校验规则进入浏览器包。

AI 安全边界：

- 本地 Provider 优先，例如 Ollama、LM Studio 和 OpenAI-compatible endpoint。
- 云端 Provider 只能通过 Local API 读取环境变量密钥，前端只显示是否已配置。
- 发送给外部 Provider 的上下文必须经过 Flag、API Key、Bearer Token 和 Cookie 脱敏。
- AI Gateway 负责协议适配，当前覆盖 Ollama、LM Studio、OpenAI-compatible、OpenAI、Anthropic、Gemini、DeepSeek、Groq 和 Azure OpenAI。
- Provider 未配置、请求失败或本地 API 不可用时，学习页只能展示本地 fallback 提示，不能把上下文直接从前端发往外部模型。

## 10. 迭代路线

阶段 1：前端原型、领域模型和本地受控执行。

- 完成 React 工作台。
- 完成 Manifest、安全审查、进度、Hint、Flag 的前端模型。
- 完成内置 SQL 注入靶场的本地 Compose 受控执行。
- 完成 AI Provider Registry 和 AI Gateway 的本地优先接入。

阶段 2：本地 API。

- 增加 Node 本地服务。
- 实现 Compose Adapter。
- 将 Flag 校验、进度、审计迁移到本地 API。

阶段 3：真实安装包。

- 增加 release 打包。
- 增加内置 Lab 目录。
- 支持一键初始化、启动和重置。

阶段 4：内容扩展。

- 支持内容包导入。
- 支持离线镜像准备。
- 支持本地 AI Provider 配置和脱敏策略。
