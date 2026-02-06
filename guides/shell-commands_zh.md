# 平台命令（PowerShell ↔ Bash）—— 常用等价命令与 watchers 示例

本页汇总了 PowerShell 与 Bash 的常用等价命令、在脚本中检测当前 shell 的片段，以及 Phoenix `watchers` 的推荐配置。将这份文档作为跨平台命令的单一参考可以减少新开发者的环境差异问题。

## 何时查看本页
- 在 Windows（PowerShell / cmd.exe）或 macOS / Linux / WSL 上工作，需要查找等效命令。
- 需要统一 `watchers`、CI 或 devcontainer 的启动脚本。

## 常用命令对照（速查）
| 操作 | PowerShell 示例 | Bash 示例 |
|---|---:|---|
| 列出文件（含隐藏） | `Get-ChildItem -Path . -Force` 或 `ls -la` | `ls -la` |
| 递归列出 | `Get-ChildItem -Recurse` | `ls -R` / `find .` |
| 当前目录 | `Get-Location` | `pwd` |
| 读取环境变量 | `$env:NODE_ENV` | `echo $NODE_ENV` |
| 设置环境变量（会话） | `$env:FOO = 'bar'` | `export FOO=bar` |
| 复制文件/目录 | `Copy-Item -Path src -Destination dest -Recurse` | `cp -r src dest` |
| 删除（递归） | `Remove-Item -Recurse -Force path` | `rm -rf path` |

## 在脚本中检测 shell（可复制）
PowerShell：

```powershell
if (Test-Path variable:PSVersionTable) {
  Write-Output "Running in PowerShell"
}
```

Bash：

```bash
if [ -n "$BASH_VERSION" ]; then
  echo "Running in Bash"
fi
```

## 推荐：Phoenix `config/dev.exs` watchers
- Windows：

```elixir
watchers: [ cmd: ["/c", "cd assets && npm run dev"] ]
```

- Unix (macOS / WSL / Linux)：

```elixir
watchers: [ sh: ["-c", "cd assets && npm run dev"] ]
```

## 常见坑 & 快速提示
- 若 PowerShell 中启动 Vite 出问题，优先尝试 `cmd /c`。
- 引号与路径分隔符在不同 shell 中行为不同 — 在脚本中尽量使用平台无关的实现或在文档中列出两种写法。

---

建议：将此文档作为所有平台相关说明的单一来源，并在 `README.md`、`QUICK_START.md`、示例项目 README 中统一引用。