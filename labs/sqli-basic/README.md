# SQL 注入基础靶场

该目录是本地安装型靶场模块的第一版文件结构。前端教程、挑战和 Manifest 通过统一 ID 绑定到该模块；Local API 负责读取 Manifest、生成 Compose 命令计划、执行安全审查，并在后续阶段接管真实启动、停止、重置和日志读取。

当前阶段的 Compose 文件作为本地运行契约保留，不会在 `npm run verify` 中启动容器。

## 生命周期

```bash
docker compose -p relum-next -f labs/sqli-basic/compose.yml up -d
docker compose -p relum-next -f labs/sqli-basic/compose.yml stop
docker compose -p relum-next -f labs/sqli-basic/compose.yml down --volumes --remove-orphans
```

所有服务默认只绑定本机地址，禁止 host network、privileged 和 Docker socket 挂载。
