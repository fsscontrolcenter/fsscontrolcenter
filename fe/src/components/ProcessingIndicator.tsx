export default function ProcessingIndicator({ size = 17 }: { size?: number }) {
  return <span className="processing-indicator" style={{ width: size, height: size }} aria-hidden="true" />
}
