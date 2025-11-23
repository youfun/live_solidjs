# 部署指南

[English](./deployment.md) | [中文](./deployment_zh.md)

使用 LiveSolidJS 部署应用与部署标准 Phoenix 应用类似，主要区别是需要在生产环境中安装 Node.js。

## 总体要求

1. **Node.js 20+** 在生产环境中安装
2. 标准 Phoenix 部署需求
3. 在部署前构建前端资源

## 环境变量

### 开发环境

在 `config/dev.exs` 中配置 Vite 主机（如需从其他机器访问）：

```elixir
config :live_solidjs, vite_host: "http://localhost:5173"
```

### 生产环境

确保以下环境变量已设置（通常由 Phoenix 自动处理）：

```bash
PHX_HOST=your-domain.com
MIX_ENV=prod
SECRET_KEY_BASE=<生成的密钥>
```

## Fly.io 部署

### 1. 生成 Dockerfile

```bash
mix phx.gen.release --docker
```

### 2. 修改 Dockerfile

更新生成的 Dockerfile 以在构建和生产阶段都包含 Node.js。

### 3. 启动到 Fly.io

```bash
fly launch
```

## Docker 部署

如果使用自己的 Docker 设置：

```dockerfile
FROM elixir:1.14-alpine

# 安装 Node.js
RUN apk add --no-cache nodejs npm

# 复制应用代码
COPY . /app
WORKDIR /app

# 安装依赖
RUN mix deps.get --only prod
RUN cd assets && npm install --omit=dev

# 构建资源
RUN mix assets.deploy

# 生成发行版
RUN mix release

# 运行
CMD ["_build/prod/rel/my_app/bin/my_app", "start"]
```

## 自定义服务器部署

对于裸机或 VM 部署：

### 1. 安装 Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
```

### 2. 构建 Phoenix 发行版

```bash
MIX_ENV=prod mix deps.get
MIX_ENV=prod mix assets.deploy
MIX_ENV=prod mix release
```

### 3. 运行应用

```bash
_build/prod/rel/my_app/bin/my_app start
```

## 生产检查清单

- [ ] Node.js 20+ 已安装
- [ ] 前端资源已构建 (`mix assets.deploy`)
- [ ] 数据库已配置
- [ ] 环境变量已设置
- [ ] SSL 证书已配置（如需）

## 故障排除

### 资源无法加载

**原因**：资源未正确构建或 Vite 配置不当

**解决**：
```bash
mix assets.deploy
```

### Node.js 找不到

**原因**：Node.js 未在生产环境中安装

**解决**：
```bash
# 检查 Node.js 版本
node --version

# 必须是 20 或更高
```

## 性能优化

1. **启用 GZIP 压缩**
   ```elixir
   config :plug_cowboy, :compress, true
   ```

2. **缓存策略**
   - 设置合适的 Cache-Control 头
   - 将资源指纹放在 CDN

3. **数据库连接池**
   - 根据应用负载调整 pool size

## 下一步

- 查看 [FAQ](./faq_zh.md) 了解常见部署问题
- 参考 [Phoenix 部署指南](https://hexdocs.pm/phoenix/deployment.html)
- 学习 [SolidJS 优化最佳实践](https://www.solidjs.com/guides/how-to-guides#performance)
