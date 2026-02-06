# Platform CLI — PowerShell ↔ Bash (common commands)

This guide collects common PowerShell and Bash equivalents, shell-detection snippets, and recommended Phoenix `watchers` examples so contributors can run the project consistently across platforms.

## When to read this
- You're on Windows (PowerShell / cmd.exe) or macOS/Linux/WSL and need the equivalent CLI commands.
- You maintain CI, devcontainers, or documentation and want a single canonical reference for `watchers` and cross-platform scripts.

## Quick command equivalences
| Operation | PowerShell (example) | Bash (example) |
|---|---:|---|
| List files (hidden, long) | `Get-ChildItem -Path . -Force` or `ls -la` | `ls -la` |
| Recursive list | `Get-ChildItem -Recurse` | `ls -R` / `find .` |
| Print working dir | `Get-Location` | `pwd` |
| Read env var | `$env:NODE_ENV` | `echo $NODE_ENV` |
| Set env var (session) | `$env:FOO = 'bar'` | `export FOO=bar` |
| Copy files/dirs | `Copy-Item -Path src -Destination dest -Recurse` | `cp -r src dest` |
| Move / rename | `Move-Item src dest` | `mv src dest` |
| Remove (force, recursive) | `Remove-Item -Recurse -Force path` | `rm -rf path` |
| Search text in files | `Select-String -Pattern 'foo' -Path file` | `grep -n 'foo' file` |
| List processes | `Get-Process -Name node` | `ps aux | grep node` |
| Run in background (example) | `Start-Process npm -ArgumentList 'run','dev' -NoNewWindow` | `nohup npm run dev &` |

> Tip: PowerShell exposes many Unix-style aliases (e.g. `ls`, `cat`) but their parameter semantics may differ — prefer the native PowerShell cmdlet when scripting for PowerShell.

## Detecting the shell (copy-paste)
PowerShell:

```powershell
if (Test-Path variable:PSVersionTable) {
  Write-Output "Running in PowerShell"
}
```

Bash:

```bash
if [ -n "$BASH_VERSION" ]; then
  echo "Running in Bash"
fi
```

Node (platform only):

```js
if (process.platform === 'win32') console.log('Windows');
```

## Recommended Phoenix `watchers` (drop-in)
- Windows (cmd / PowerShell):

```elixir
# config/dev.exs — Windows
watchers: [
  cmd: ["/c", "cd assets && npm run dev"]
]
```

- Unix (macOS / Linux / WSL):

```elixir
# config/dev.exs — Unix
watchers: [
  sh: ["-c", "cd assets && npm run dev"]
]
```

If your team uses mixed platforms, consider documenting both options in your README or using cross-platform helpers (`cross-env`, `npm --prefix`, small Node wrapper scripts, or Makefiles).

## Common pitfalls
- Quoting differences: PowerShell single quotes are literal, double quotes allow interpolation — in Bash double quotes allow expansion. Test scripts in the target shell.
- Path separators: Windows uses `\`, Unix uses `/` — prefer Node path utilities in JS scripts.
- package.json scripts that rely on shell-specific syntax may fail on Windows; prefer JS-based scripts or small shell wrappers.

## See also
- Examples and troubleshooting: `guides/troubleshooting.md`
- Platform-specific install notes: `guides/installation.md`

---

If you maintain other docs (README/QUICK_START/example READMEs), link to this page so there's a single source of truth for platform CLI differences.