// Gemini 修复:
// 遵循 SolidJS 的最佳实践，对于需要响应式更新的 props (如此处的 text),
// 必须通过 props.text 的方式访问，而不能在函数签名中解构。
export function SSR(props) {
  return <div class="p-4 rounded-xl bg-card shadow">{props.text}</div>;
}
