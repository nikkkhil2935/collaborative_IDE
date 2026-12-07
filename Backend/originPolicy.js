export function isSameOrigin(origin, host) {
    if (typeof origin !== "string" || typeof host !== "string") return false
    try {
        const url = new URL(origin)
        return (url.protocol === "http:" || url.protocol === "https:") && url.origin === origin && url.host === host
    } catch { return false }
}
