# ReLum Next

ReLum Next 是根据原 ReLum 的《下一代学习型靶场需求规格说明书》和《下一代学习型靶场架构设计说明书》重新设计的前端原型项目。

本项目不依赖原 ReLum 代码结构，目标是从零实现一套本地优先、路径驱动、边学边动手的网络安全学习型靶场体验。

## 当前实现范围

- Academy 主线学习工作台
- Lesson 当前任务三栏/两栏响应式布局
- Challenge Flag 输入和本地状态反馈
- Hint 分级解锁交互
- Docker Compose 靶场运行时状态面板
- Labs 管理页面和 Compose 导入入口
- Blue Team Cases 列表
- Content Packs / Settings 占位入口
- 深色、高密度、操作型产品视觉系统

## 设计参考

产品设计概念图保存在：

`docs/design/relum-next-workbench-concept.png`

该概念图定义了当前实现的主屏布局、信息层级、深色调色板、紧凑控件、三栏工作台和底部进度条。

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

## 验证

```bash
npm run verify
```

该命令执行 ESLint 和生产构建。

## 目录结构

```text
src/
├── app/
│   └── shell/
├── content/
│   └── built-in/
├── features/
│   ├── academy/
│   ├── cases/
│   ├── challenges/
│   ├── labs/
│   └── lessons/
└── shared/
    └── components/
```

## 后续开发方向

- 引入真实 Content Registry 和 schema 校验
- 实现 Progress reducer 与本地持久化
- 增加 Docker/Compose manifest 导入向导
- 增加真实 Lab Runtime API
- 增加 Challenge verifier、Hint cost 和计分系统
- 扩展 Lesson Workspace 的证据采集和复盘模块
