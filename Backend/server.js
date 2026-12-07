import express from "express"
import { createServer } from "http"
import { Server } from "socket.io"
import { YSocketIO } from "y-socket.io/dist/server"
import { dirname, join } from "path"
import { fileURLToPath } from "url"
import { isSameOrigin } from "./originPolicy.js"


const __dirname = dirname(fileURLToPath(import.meta.url))
const publicDir = join(__dirname, "public")
const dataDir = process.env.YJS_DATA_DIR || join(__dirname, "data")

const app = express()
app.use(express.static(publicDir))


const httpServer = createServer(app)

const allowedOrigins = new Set((process.env.ALLOWED_ORIGINS || "").split(",").map(value => value.trim()).filter(Boolean))
const io = new Server(httpServer, {
    allowRequest: (req, callback) => {
        const origin = req.headers.origin
        if (!origin) return callback(null, true)
        const sameOrigin = isSameOrigin(origin, req.headers.host)
        callback(null, sameOrigin || allowedOrigins.has(origin))
    },
    cors: { origin: [...allowedOrigins], methods: ["GET", "POST"] }
})


// LevelDB persistence keeps every room's document across server restarts.
const ySocketIO = new YSocketIO(io, {
    levelPersistenceDir: dataDir
})
ySocketIO.initialize()


const STARTER_DOCUMENT = [
    "// Welcome to CollabCode \u{1F44B}",
    "// Share the invite link and start typing \u2014 every keystroke syncs live.",
    "//",
    "// Tip: use the language menu to switch syntax highlighting.",
    "",
    "function greet(name) {",
    "  return \"Hello, \" + name + \"!\"",
    "}",
    "",
    "console.log(greet(\"world\"))"
].join("\n")

ySocketIO.on("document-loaded", (doc) => {
    const text = doc.getText("monaco")

    if (text.length === 0) {
        text.insert(0, STARTER_DOCUMENT)
    }
})


app.get('/health', (req, res) => {
    res.status(200).json({
        message: "ok",
        success: true
    })
})


app.get('/api/rooms', (req, res) => {
    const rooms = Array.from(ySocketIO.documents.values())
        .map((doc) => ({
            name: doc.name,
            users: doc.awareness.getStates().size
        }))
        .sort((a, b) => b.users - a.users || a.name.localeCompare(b.name))
        .slice(0, 8)

    res.status(200).json({ rooms })
})


// Single page app: hand every non-API GET back to the React bundle.
app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api") || req.path.startsWith("/socket.io")) {
        return next()
    }

    res.sendFile(join(publicDir, "index.html"))
})


const PORT = process.env.PORT || 3000

httpServer.listen(PORT, process.env.HOST || "0.0.0.0", () => {
    console.log("Server is running on port " + PORT)
})
