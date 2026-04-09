// Deterministic pastel color from a uid string
const COLORS = [
  "#F28B82", "#FBBC04", "#34A853", "#4285F4",
  "#A142F4", "#FA7B17", "#24C1E0", "#FF63B8",
]

export function colorFromUid(uid: string): string {
  let hash = 0
  for (let i = 0; i < uid.length; i++) {
    hash = uid.charCodeAt(i) + ((hash << 5) - hash)
  }
  return COLORS[Math.abs(hash) % COLORS.length]
}
