# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Luban Admin是一个基于Go的管理后台系统,提供用户和模型管理功能。项目采用前后端分离架构,前端使用原生HTML/CSS/JavaScript,后端使用Go提供RESTful API。

## 技术栈

- **后端**: Go
- **前端**: 原生HTML/CSS/JavaScript（无框架）
- **认证**: JWT Token（Bearer Token）

## 运行项目

```bash
# 后端服务器目录
D:\space\luban
# 服务器默认监听8080端口
```

## 项目结构

```
luban-admin/
├── app.js              
├── index.html          # 管理后台主页面
├── login.html          # 管理员登录页面
├── .gitignore
└── .claude/
    └── settings.local.json
```

## API端点

### 认证相关
- `POST /api/admin/login` - 管理员登录（传递email和password）
- `GET /api/admin/me` - 获取当前管理员信息（需要Bearer Token）

### 用户管理
- `GET /api/admin/users` - 获取所有用户
- `POST /api/admin/users` - 创建新用户（name, email, password, status）
- `GET /api/admin/users/:id` - 获取单个用户
- `PUT /api/admin/users/:id` - 更新用户（name, email, status；密码可选）
- `DELETE /api/admin/users/:id` - 删除用户
- `PUT /api/admin/users/batch/status` - 批量更新用户状态（user_ids, status）
- `DELETE /api/admin/users/batch` - 批量删除用户（user_ids）

### 模型管理
- `GET /api/admin/models` - 获取所有模型
- `POST /api/admin/models` - 创建新模型（name, model_id, status, description）
- `GET /api/admin/models/:id` - 获取单个模型
- `PUT /api/admin/models/:id` - 更新模型
- `DELETE /api/admin/models/:id` - 删除模型
- `POST /api/admin/models/batch/activate` - 批量激活模型（model_ids）
- `POST /api/admin/models/batch/deactivate` - 批量禁用模型（model_ids）
- `POST /api/admin/models/batch/delete` - 批量删除模型（model_ids）

## 数据结构

### User对象
```javascript
{
  id: number,
  name: string,
  email: string,
  password_hash: string,
  status: 'active' | 'inactive',
  created_at: string,
  last_login_at: string
}
```

### Model对象
```javascript
{
  id: number,
  name: string,
  model_id: string,
  status: 'active' | 'inactive',
  description: string,
  created_at: string
}
```

## 前端架构

### 状态管理
前端使用全局`state`对象存储:
- `token`: JWT Token（存储在localStorage）
- `users`: 用户列表
- `models`: 模型列表
- `selectedUserIds`: 选中的用户ID集合
- `selectedModels`: 选中的模型ID集合
- `currentTab`: 当前标签页
- `theme`: 主题（light/dark）

### API调用
所有API调用通过`api()`函数统一处理:
- 自动添加Authorization header
- 自动提取响应中的`data`字段
- 统一错误处理（401自动登出）
- Base URL自动检测（localhost:8080或空字符串）

### 核心功能
- **用户管理**: 表格展示、添加/编辑/删除、批量激活/禁用/删除、单行选择
- **模型管理**: 表格展示、添加/编辑/删除、批量操作、单行选择
- **主题切换**: 支持深色/浅色模式
- **响应式设计**: 移动端侧边栏响应

### 表格事件处理
使用`cloneNode()`移除旧的事件监听器,然后添加新的事件委托。这解决了表格重新渲染时事件监听器堆积的问题。

## 开发注意事项

1. **Token验证**: 所有需要认证的API调用都必须在请求头中包含`Authorization: Bearer <token>`
2. **错误处理**: `api()`函数会捕获错误并重新抛出,前端需要try-catch处理
3. **数据格式**: API响应统一使用`{ success: boolean, data: any, message: string }`格式
4. **批量操作**: 批量操作前需要先选择数据,操作完成后自动清除选择并刷新列表
5. **主题持久化**: 主题设置存储在localStorage中
6. **日期格式化**: 所有日期字段都使用`formatDate()`函数格式化
7. **模态框**: 点击遮罩层或按ESC键可以关闭模态框
