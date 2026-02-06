# LiveSolidJS 示例适配与升级计划 (V2)

本计划旨在将 `live_solidjs_examples` 全面升级至 2026-02-06 重构后的架构。

## 1. 核心适配规则 (Breaking Changes & Enhancements)

### 1.1 事件绑定 (Events)
*   **动作**：将所有 `on:` 或 `on-` 前缀替换为 `s-on:`。
*   **优化**：优先使用 `JS.push` 代替纯字符串，以利用更好的序列化性能。

### 1.2 选项控制 (Control Props)
*   **动作**：将 `ssr={...}` 改为 `s-ssr={...}`，将 `diff={...}` 改为 `s-diff={...}`。
*   **动作**：或者将通用配置封装进 `solid_opts={%{...}}`。

### 1.3 插槽 (Slots)
*   **动作**：在 HEEx 中支持具名插槽 `<:header>`, `<:footer>`。
*   **动作 (JS)**：在 SolidJS 组件中，确保通过函数调用访问所有插槽内容：`props.children()`，`props.header()`。

---

## 2. 重点文件修改清单

### 2.1 核心布局与配置
*   **`layouts/app.html.heex`**: 如果有全局的 Solid 组件（如通知中心），更新其前缀。
*   **`router.ex`**: 检查是否需要为 SSR 显式配置 `LiveSolidJS.SSR.ViteJS`（现在支持 Manifest 了）。

### 2.2 基础组件示例 (`slot.ex`)
*   **修改目标**：从单插槽升级为布局型组件。
*   **代码建议**：
    ```heex
    <.solid name="LayoutDemo">
      <:header>顶部导航</:header>
      <div class="content">主体内容</div>
      <:footer>页脚信息</:footer>
    </.solid>
    ```

### 2.3 计数器与交互 (`counter_demos_live.ex`)
*   **修改目标**：演示 `JS` 指令的深度集成。
*   **代码建议**：
    ```heex
    <.solid 
      name="Counter" 
      count={@count} 
      s-on:inc={JS.push("inc")} 
      s-on:dec={JS.push("dec")}
    />
    ```

### 2.4 新功能演示 (`new_features_demo.ex`)
*   **修改目标**：适配重构后的属性追踪逻辑。
*   **说明**：由于现在基于 `__changed__` 追踪，你可以移除示例中为了触发更新而手动添加的一些“脏标识”。

---

## 3. 客户端 (SolidJS) 组件适配

需要检查 `live_solidjs_examples/assets/js/components/` 下的所有 `.tsx` 文件：

1.  **插槽调用**：
    ```tsx
    // 之前
    <div>{props.children}</div>
    // 现在 (响应式函数)
    <div>{props.children?.()}</div>
    ```

2.  **Props 访问**：
    由于我们现在使用了 SolidJS Store 的 `reconcile` 和 `applyPatch`，确保你没有在组件顶层对 `props` 进行结构（Destructuring），否则会丢失响应式。
    ```tsx
    // 错误 (丢失响应式)
    const { count } = props;
    // 正确
    return <div>{props.count}</div>
    ```

---

## 4. 验证与测试步骤

1.  **SSR 验证**：查看页面初始源代码，确认具名插槽内容已在 HTML 中。
2.  **Preload 验证**：在生产模式下检查 `<head>`，确认出现了针对组件 JS 的 `<link rel="modulepreload">`。
3.  **增量更新验证**：打开 LiveView Debug 工具，确认属性更新时发送的是 JSON Patch（`["replace", "/key", "val"]`）而不是全量数据。
4.  **事件回复验证**：测试 `useEventReply` 是否依然能正常处理服务器端的 `reply`。

---

## 5. 实施时间表

*   **Step 1**: 批量替换 `s-on:` 标识符。
*   **Step 2**: 升级 `Slots.ex` 及其对应的 JS 组件，改为多插槽模式。
*   **Step 3**: 升级 SSR 配置文件，引入 Manifest 路径。
*   **Step 4**: 全面测试所有交互 Demo。
