# Deployment Guide

[English](./deployment.md) | [中文](./deployment_zh.md)

Deploying applications with LiveSolidJS is similar to deploying standard Phoenix applications, with the main difference being that Node.js needs to be installed in the production environment.

## General Requirements

1. **Node.js 20+** installed in production environment
2. Standard Phoenix deployment requirements
3. Build frontend assets before deployment

## Environment Variables

### Development Environment

Configure Vite host in `config/dev.exs` (if you need to access from other machines):

```elixir
config :live_solidjs, vite_host: "http://localhost:5173"
```

### Production Environment

Ensure the following environment variables are set (usually automatically handled by Phoenix):

```bash
PHX_HOST=your-domain.com
MIX_ENV=prod
SECRET_KEY_BASE=<generated key>
```

## Fly.io Deployment

### 1. Generate Dockerfile

```bash
mix phx.gen.release --docker
```

### 2. Modify Dockerfile

Update the generated Dockerfile to include Node.js in both build and production stages.

### 3. Launch to Fly.io

```bash
fly launch
```

## Docker Deployment

If using your own Docker setup:

```dockerfile
FROM elixir:1.14-alpine

# Install Node.js
RUN apk add --no-cache nodejs npm

# Copy application code
COPY . /app
WORKDIR /app

# Install dependencies
RUN mix deps.get --only prod
RUN cd assets && npm install --omit=dev

# Build assets
RUN mix assets.deploy

# Generate release
RUN mix release

# Run
CMD ["_build/prod/rel/my_app/bin/my_app", "start"]
```

## Custom Server Deployment

For bare metal or VM deployment:

### 1. Install Node.js

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs
```

### 2. Build Phoenix Release

```bash
MIX_ENV=prod mix deps.get
MIX_ENV=prod mix assets.deploy
MIX_ENV=prod mix release
```

### 3. Run Application

```bash
_build/prod/rel/my_app/bin/my_app start
```

## Production Checklist

- [ ] Node.js 20+ is installed
- [ ] Frontend assets are built (`mix assets.deploy`)
- [ ] Database is configured
- [ ] Environment variables are set
- [ ] SSL certificates are configured (if needed)

## Troubleshooting

### Resources Not Loading

**Cause**: Resources not properly built or Vite configuration incorrect

**Solution**:
```bash
mix assets.deploy
```

### Node.js Not Found

**Cause**: Node.js not installed in production environment

**Solution**:
```bash
# Check Node.js version
node --version

# Must be 20 or higher
```

## Performance Optimization

1. **Enable GZIP Compression**
   ```elixir
   config :plug_cowboy, :compress, true
   ```

2. **Caching Strategy**
   - Set appropriate Cache-Control headers
   - Place resources on CDN with fingerprinting

3. **Database Connection Pool**
   - Adjust pool size based on application load

## Next Steps

- Check out [FAQ](./faq.md) for common deployment questions
- Refer to [Phoenix Deployment Guide](https://hexdocs.pm/phoenix/deployment.html)
- Learn [SolidJS Optimization Best Practices](https://www.solidjs.com/guides/how-to-guides#performance)
