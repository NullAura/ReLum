# SQL 注入基础靶场

该目录是本地安装型靶场模块的第一版文件结构。前端教程、挑战和 Manifest 通过统一 ID 绑定到该模块；Local API 负责读取 Manifest、生成 Compose 命令计划、执行安全审查，并以受控方式启动、停止、重置和读取日志。

当前靶场使用 `python:3.12-alpine`、Python 标准库 HTTP 服务和 SQLite seed 数据。仓库内包含 `app/server.py` 与 `seed/001-init.sql`，不依赖外部 ReLum 私有镜像。

## 生命周期

```bash
docker compose -p relum-next -f labs/sqli-basic/compose.yml up -d
docker compose -p relum-next -f labs/sqli-basic/compose.yml stop
docker compose -p relum-next -f labs/sqli-basic/compose.yml down --volumes --remove-orphans
```

启动后访问：

```text
http://127.0.0.1:18080/login
```

登录绕过后用于影响范围验证的页面：

```text
http://127.0.0.1:18080/dashboard
http://127.0.0.1:18080/admin/users
```

训练账号：

- `alice` / `alice-password`
- `bob` / `bob-password`

普通账号只能进入 Dashboard；通过字符型 SQL 注入绕过为 admin 后，才能进入 `/admin/users` 查看样例 users 表。管理员 Flag 保存在本地 seed 数据中，仅供本靶场校验使用。所有服务默认只绑定本机地址，禁止 host network、privileged 和 Docker socket 挂载。
