// Gemini 修复:
// 遵循 SolidJS 的最佳实践，对于需要响应式更新的 props (如此处的 user),
// 必须通过 props.user 的方式访问，而不能在函数签名中解构。
export function SimpleProps(props) {
  return (
    <div>
      An example of how to pass a struct to SolidJS:
      {JSON.stringify(props.user)}
    </div>
  );
}
