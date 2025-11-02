## ClinIQ 架构与设计说明

本文件补充 README，不在日常使用中必读，但帮助理解核心设计与扩展方向。

### 系统概览

ClinIQ 由三个 Workspace 组成：

1. **Backend (`apps/backend`)**：Express + TypeScript，负责预约/可用时段的 REST 接口与持久化逻辑。
2. **Frontend (`apps/frontend`)**：React + Vite + TanStack Query，提供预约页面和医生控制台。
3. **Shared (`packages/shared`)**：存放预约、时段等领域模型的 TypeScript 类型，保证前后端结构一致。

### 数据流

```
Frontend SPA → fetch → Backend REST API → JSON 文件数据库
                                              ↑
                                    Shared Types 保证数据契约
```

- 前端所有请求通过 `apps/frontend/src/api/client.ts`，统一附加 `Content-Type` 头并在需要时带上 `x-cliniq-admin-token`。
- 后端在 `apps/backend/src/db.ts` 使用简单的 JSON 文件 (`data/db.json`) 持久化，`db.read()` 在每次请求时刷新内存数据，`db.write()` 在修改后落盘。
- 预约与可用时段的服务层 (`services/*.ts`) 负责业务规则，例如预约同一个 slot 只允许一个“Scheduled”状态。

### 关键模块

#### 后端

- `server.ts`：注册中间件、健康检查、公开与医生路由。
- `middleware/requireDoctorToken.ts`：校验医生端请求头 `x-cliniq-admin-token`。
- `services/availabilityService.ts`：CRUD 可用时段，包含时间字符串的基本验证。
- `services/appointmentService.ts`：创建预约、更新状态并维护预约与时段的关联。
- `schemas/*.ts`：使用 Zod 进行请求体验证，阻止非法 payload。
- `tests/*.test.ts`：针对 availability 与 appointment 服务的 Jest 测试，使用 `resetDatabase()` 保证隔离。

#### 前端

- `App.tsx`：React Router 配置 `/book` 与 `/doctor`。
- `pages/BookAppointmentPage.tsx`：公开预约流程；使用 `useQuery` 获取时段，`useMutation` 提交预约并在成功后刷新缓存。
- `pages/DoctorDashboardPage.tsx`：医生控制台；多个 `useMutation` 处理可用时段 CRUD 与预约状态更新，并通过 `QueryClient.invalidateQueries` 同步列表。
- `routes/publicRoutes.ts`：将医生发布的可用时间窗口拆分成 30 分钟的段供公众预约，防止同一窗口被重复预订。
- `styles/*.module.css`：CSS Modules 实现局部样式。
- `test/utils/renderWithClient.tsx`：测试时提供独立的 React Query 客户端，避免缓存串扰。

### 状态管理策略

- 只使用 React 局部 `useState` 管理表单输入／界面反馈。
- 服务器状态全部交给 TanStack Query，统一缓存键：
  - `publicAvailability`
  - `doctorAvailability`
  - `doctorAppointments`
- 每次突变成功后调用 `queryClient.invalidateQueries` 触发重新获取，确保数据与后端同步。

### 错误处理

- 后端：`asyncHandler` 捕获异步异常，统一交给 `errorHandler` 返回 JSON `{ message, status }`。自定义错误使用 `HttpError`。
- 前端：API 请求失败时抛出 `Error`，React Query 将错误传给组件，以文本反馈形式展示给用户（可根据需要进一步美化）。

### 脚本与自动化

- 顶层 `npm run dev` 使用 `concurrently` 同时启动前后端。
- `npm run build --workspace=@cliniq/frontend` 先运行 `tsc`（仅类型检查，`noEmit`）再执行 `vite build` 生成静态资源。
- `npm run build --workspace=@cliniq/backend` 通过 `tsc -p tsconfig.build.json` 输出到 `dist`，可直接运行 `node dist/index.js`。
- 测试脚本默认启用 watch（Vitest），如需 CI 场景请附带 `-- --run`。

### 可扩展点

- **身份认证**：目前医生端仅依赖单一 token，可替换为 JWT 或 OAuth。
- **持久层**：将 `db.ts` 抽象成接口后，可以迁移到 SQLite/PostgreSQL 等数据库。
- **通知系统**：在预约创建成功后触发短信/邮件通知，可在 `bookAppointment` 服务中插入钩子。
- **国际化**：所有文案集中在前端页面，可接入 i18n 库支持多语言。

### 部署建议

- 将后端部署到 Node 20 的容器或服务器，挂载 `apps/backend/data` 目录保证持久化。
- 前端打包后放置在任何静态托管平台（Netlify、Vercel、S3 + CloudFront 等），并通过环境变量指向后端 API。
- 若需要同域部署，可让后端提供静态资源，并在生产配置中为 Vite 构建产物设置反向代理。

### 进一步的文档

- `README.md`：日常操作指南、环境变量、脚本总览。
- 本文件更多关注架构理念与后续扩展方向，更新时请同步 README。

