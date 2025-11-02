## ClinIQ Monorepo

ClinIQ 是一个面向单人诊所的预约管理系统，包含 Express 后端 API、React 前端 SPA 以及共享类型定义。此仓库采用 npm workspaces 组织，前后端共享同一份 `@cliniq/shared` 包中的实体类型。

### 仓库结构

- `apps/backend`：基于 Express 的 REST API，提供公开预约和医生管理接口，数据持久化存储在 `apps/backend/data/db.json`。
- `apps/frontend`：基于 Vite + React + TanStack Query 的单页应用，包含预约页面和医生控制台。
- `packages/shared`：TypeScript 类型定义，供前后端引用。

### 前置条件

- Node.js >= 20（建议使用 `corepack enable` 并保持 npm 同步更新）。

### 安装依赖

```bash
npm install
```

所有 Workspace 的依赖会一次性装好。

### 环境变量

**后端 (`apps/backend/.env`)**

- `PORT`（可选，默认 `4000`）：HTTP 监听端口。
- `DOCTOR_ACCESS_TOKEN`（可选，默认 `doctor-secret`）：医生端访问令牌，前端需要携带在 `x-cliniq-admin-token` 头中。
- `CORS_ORIGIN`（可选，默认 `*`）：允许的跨域来源。

**前端 (`apps/frontend/.env.local`)**

- `VITE_API_BASE_URL`：指向后端服务的基础地址，例如 `http://localhost:4000`。
- `VITE_DOCTOR_TOKEN`：与后端 `DOCTOR_ACCESS_TOKEN` 保持一致，用于医生控制台请求带上正确的令牌；未设置时医生操作会被禁用。

### 常用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 并行启动后端（监听 `PORT`）和前端 Vite 开发服务器。|
| `npm run test` | 依次运行所有 Workspace 的测试。前端使用 Vitest，后端使用 Jest。|
| `npm run test -- --run` | 仅在前端跑一次 Vitest（避免 watch 模式悬挂）。|
| `npm run build` | 为所有 Workspace 执行构建，前端输出到 `apps/frontend/dist`。|
| `npm run lint` | 通过根目录 ESLint 配置 lint 所有子项目。|

各子工程还有独立脚本，可通过 `npm run <script> --workspace=@cliniq/<name>` 调用。

### 运行开发环境

1. 在后端和前端目录分别准备 `.env` 文件（见上）。
2. 执行 `npm run dev`。后端默认提供 `http://localhost:4000/health` 健康检查，前端默认在 `http://localhost:5173` 启动。
3. 打开浏览器体验：
   - `/book`：公开预约表单，按日期和时间段列出可预约的空档。
   - `/doctor`：医生控制台，可创建/编辑/删除可用时段，并管理预约状态（需要 `VITE_DOCTOR_TOKEN`）。

> 医生端可以发布任意以 30 分钟为单位的时间窗口（例如 10:00-15:00），公开预约页面会将其拆分成一个个 30 分钟的可预约段供患者选择。

### 构建与部署

```bash
npm run build
```

- 后端 TypeScript 会编译到 `apps/backend/dist`（由 `tsc` 处理），产出的 JavaScript 可由任意 Node 20 环境直接运行： `node dist/index.js`。
- 前端打包结果在 `apps/frontend/dist`，可以部署到任意静态资源服务。

### 测试

- 后端：`npm run test --workspace=@cliniq/backend`（Jest，内置内存数据库并在 `tests/` 下覆盖预约与时段逻辑）。
- 前端：`npm run test --workspace=@cliniq/frontend -- --run`（Vitest + @testing-library/react，目前覆盖预约成功流程）。

建议在修改 API、状态管理或 UI 后扩充对应测试用例，再运行 `npm run test` 确认全部通过。

### API 概览

所有响应均为 JSON。

**公共接口** (`/api/public`)

- `GET /availability`：列出可预约时段（会过滤掉已被“Scheduled”预约占用的 slot）。
- `POST /appointments`：创建预约，body 需包含 `slotId`, `patientName`, `patientPhone`。

**医生接口** (`/api/doctor`，需要 `x-cliniq-admin-token` 请求头)

- `GET /availability`：列出全部可用时段。
- `POST /availability`：创建时段。
- `PUT /availability/:id`：更新时段。
- `DELETE /availability/:id`：删除时段。
- `GET /appointments`：列出全部预约及关联时段。
- `PATCH /appointments/:id/status`：更新预约状态（`Scheduled` / `Completed` / `No-show`）。

### 数据存储

后端使用 `apps/backend/data/db.json` 作为轻量持久化文件。首次运行会自动创建目录与文件；在测试中会自动重置。部署时可替换为持久卷或改造成数据库驱动。

### 后续改进建议

- 扩展前端测试覆盖更多状态（loading、错误处理、医生控制台 CRUD）。
- 将数据层抽象成可替换接口，便于迁移到真正的数据库。
- 增加端到端测试（Playwright/Cypress）验证完整预约流程。

