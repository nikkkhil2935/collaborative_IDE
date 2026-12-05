import { useEffect, useMemo, useRef, useState } from "react"
import { Editor } from "@monaco-editor/react"
import { MonacoBinding } from "y-monaco"
import * as Y from "yjs"
import { SocketIOProvider } from "y-socket.io"
import StageShow from "./StageShow.jsx"
import {
  ArrowRight,
  Braces,
  ChevronDown,
  Code,
  Copy,
  Dices,
  Download,
  Link2,
  LogOut,
  Moon,
  Sparkles,
  Sun,
  Users,
  Zap,
} from "lucide-react"
import "./App.css"


const LANGUAGES = [
  { value: "javascript", label: "JavaScript", ext: "js" },
  { value: "typescript", label: "TypeScript", ext: "ts" },
  { value: "json", label: "JSON", ext: "json" },
  { value: "html", label: "HTML", ext: "html" },
  { value: "css", label: "CSS", ext: "css" },
  { value: "markdown", label: "Markdown", ext: "md" },
  { value: "python", label: "Python", ext: "py" },
  { value: "go", label: "Go", ext: "go" },
  { value: "java", label: "Java", ext: "java" },
  { value: "cpp", label: "C++", ext: "cpp" },
  { value: "sql", label: "SQL", ext: "sql" },
  { value: "yaml", label: "YAML", ext: "yml" },
  { value: "shell", label: "Shell", ext: "sh" },
  { value: "plaintext", label: "Plain text", ext: "txt" },
]

const AVATAR_COLORS = [
  "#b4491f",
  "#b0873c",
  "#5f7f6a",
  "#8a6f9e",
  "#4f7f95",
  "#a35d5d",
  "#7a8b4a",
  "#9a6a45",
]

const ROOM_WORDS = [
  "aurora", "cobalt", "delta", "ember", "flux", "gamma", "helix", "ion",
  "lumen", "matrix", "nebula", "orbit", "pixel", "quantum", "rocket", "sigma",
  "tundra", "vertex", "warp", "zenith",
]

const FEATURES = [
  { Icon: Zap, title: "Live typing", text: "Keystrokes land instantly." },
  { Icon: Users, title: "Presence", text: "See who is in the room." },
  { Icon: Code, title: "14 languages", text: "Highlighting built in." },
  { Icon: Link2, title: "One-link rooms", text: "Share a room in a click." },
]




function languageMeta(value) {
  return LANGUAGES.find((language) => language.value === value) || LANGUAGES[0]
}

function slugify(value) {
  const slug = String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-_ ]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 32)

  return slug || "room"
}

function randomRoom() {
  const word = ROOM_WORDS[Math.floor(Math.random() * ROOM_WORDS.length)]
  const number = Math.floor(100 + Math.random() * 900)

  return word + "-" + number
}

function colorFor(seed) {
  let hash = 0
  const value = String(seed)

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0
  }

  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

function initials(name) {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) return "?"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()

  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function readUsers(awareness) {
  const byName = new Map()

  awareness.getStates().forEach((state, clientId) => {
    if (!state?.user?.username) return

    const username = String(state.user.username)
    const key = username.toLowerCase()
    const existing = byName.get(key)
    const isSelf = clientId === awareness.clientID

    // One person can hold several sockets (reconnects, stale entries, tabs);
    // show them once and prefer this tab's own entry.
    if (!existing || (isSelf && !existing.isSelf)) {
      byName.set(key, {
        clientId,
        username,
        color: state.user.color || colorFor(username),
        isSelf,
      })
    }
  })

  return Array.from(byName.values()).sort(
    (a, b) => Number(b.isSelf) - Number(a.isSelf) || a.username.localeCompare(b.username),
  )
}


function defineEditorThemes(monaco) {
  monaco.editor.defineTheme("collab-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "7d746a", fontStyle: "italic" },
      { token: "keyword", foreground: "e0a075" },
      { token: "string", foreground: "b7c7a8" },
      { token: "number", foreground: "d8b26a" },
      { token: "type", foreground: "8fb0bf" },
      { token: "function", foreground: "a9c0d0" },
      { token: "variable", foreground: "ded5c8" },
      { token: "constant", foreground: "c98a7a" },
      { token: "tag", foreground: "c98a7a" },
      { token: "attribute.name", foreground: "d8b26a" },
    ],
    colors: {
      "editor.background": "#12100d",
      "editor.foreground": "#ded5c8",
      "editorLineNumber.foreground": "#4a443c",
      "editorLineNumber.activeForeground": "#9c9286",
      "editor.selectionBackground": "#e67a4c38",
      "editor.inactiveSelectionBackground": "#e67a4c1f",
      "editor.lineHighlightBackground": "#f0ebe308",
      "editorCursor.foreground": "#e67a4c",
      "editorIndentGuide.background1": "#f0ebe30d",
      "editorIndentGuide.activeBackground1": "#f0ebe320",
      "editorWidget.background": "#171410",
      "editorGutter.background": "#12100d",
      "editorBracketMatch.background": "#e67a4c26",
      "editorBracketMatch.border": "#e67a4c4d",
      "scrollbarSlider.background": "#f0ebe314",
      "scrollbarSlider.hoverBackground": "#f0ebe324",
      "scrollbarSlider.activeBackground": "#f0ebe333",
    },
  })

  monaco.editor.defineTheme("collab-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "8a8074", fontStyle: "italic" },
      { token: "keyword", foreground: "a8431c" },
      { token: "string", foreground: "5f7f5a" },
      { token: "number", foreground: "9a6b1f" },
      { token: "type", foreground: "4f7f95" },
      { token: "function", foreground: "4f7a8a" },
    ],
    colors: {
      "editor.background": "#fbf9f5",
      "editor.foreground": "#171512",
      "editorLineNumber.foreground": "#cec3b4",
      "editorLineNumber.activeForeground": "#72685c",
      "editor.selectionBackground": "#b4491f26",
      "editor.lineHighlightBackground": "#f1eade",
      "editorCursor.foreground": "#b4491f",
      "editorIndentGuide.background1": "#e5dccd",
      "editorWidget.background": "#fbf9f5",
      "scrollbarSlider.background": "#1715121a",
      "scrollbarSlider.hoverBackground": "#1715122a",
    },
  })
}


export default function App() {
  const [theme, setTheme] = useState(() => {
    const stored = localStorage.getItem("collab:theme")
    return stored === "light" || stored === "dark" ? stored : "dark"
  })

  const [session, setSession] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const username = (params.get("username") || "").trim()
    const room = (params.get("room") || "").trim()

    if (!username || !room) return null

    return { username: username.slice(0, 24), room: slugify(room) }
  })

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark")
    localStorage.setItem("collab:theme", theme)
  }, [theme])

  const toggleTheme = () => setTheme((current) => (current === "dark" ? "light" : "dark"))

  const handleJoin = (username, room) => {
    const cleanRoom = slugify(room)
    localStorage.setItem("collab:username", username)
    localStorage.setItem("collab:room", cleanRoom)

    const url = new URL(window.location.href)
    url.searchParams.set("room", cleanRoom)
    url.searchParams.set("username", username)
    window.history.pushState({}, "", url)

    setSession({ username, room: cleanRoom })
  }

  const handleLeave = () => {
    const url = new URL(window.location.href)
    url.searchParams.delete("username")
    window.history.pushState({}, "", url)
    setSession(null)
  }

  return (
    <div className="cc-page relative flex min-h-screen flex-col transition-colors duration-300">
      <div className="cc-grid-bg" aria-hidden="true" />

      {session ? (
        <Workspace
          key={session.room + ":" + session.username}
          username={session.username}
          room={session.room}
          theme={theme}
          onToggleTheme={toggleTheme}
          onLeave={handleLeave}
        />
      ) : (
        <JoinScreen theme={theme} onToggleTheme={toggleTheme} onJoin={handleJoin} />
      )}
    </div>
  )
}


function JoinScreen({ theme, onToggleTheme, onJoin }) {
  const [username, setUsername] = useState(() => localStorage.getItem("collab:username") || "")
  const [room, setRoom] = useState(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("room")
    return fromUrl ? slugify(fromUrl) : localStorage.getItem("collab:room") || randomRoom()
  })
  const [rooms, setRooms] = useState([])
  const [error, setError] = useState("")

  useEffect(() => {
    let active = true

    const loadRooms = async () => {
      try {
        const response = await fetch("/api/rooms")
        if (!response.ok) return
        const data = await response.json()
        if (active) setRooms(Array.isArray(data.rooms) ? data.rooms : [])
      } catch {
        // Room discovery is optional; the app still works without it.
      }
    }

    loadRooms()
    const timer = window.setInterval(loadRooms, 15000)

    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  const submit = (event) => {
    event.preventDefault()
    const name = username.trim()

    if (!name) {
      setError("Pick a display name so people can see who is typing.")
      return
    }

    setError("")
    onJoin(name.slice(0, 24), room)
  }

  return (
    <div className="relative z-10 flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <span className="cc-logo">
            <Braces className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight">CollabCode</p>
            <p className="text-[11px] font-medium text-[color:var(--cc-muted)]">
              Real-time collaborative editor
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="cc-icon-btn"
          title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          aria-label="Toggle color theme"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 px-6 pb-16 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="cc-fade-up">
          <span className="cc-badge">
            <span className="cc-live-dot" />
            Live document sync
          </span>

          <h1 className="cc-display mt-6">
            Code together,
            <br />
            <em>in perfect sync.</em>
          </h1>

          <p className="mt-5 max-w-md text-sm leading-relaxed text-[color:var(--cc-muted)]">
            A shared Monaco editor with presence, live cursors and room links. No sign-up —
            open a room, share the link and start typing.
          </p>

          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-md border border-[color:var(--cc-line)] text-[color:var(--cc-accent)]">
                  <feature.Icon className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-[13px] font-bold">{feature.title}</span>
                  <span className="block text-[11px] text-[color:var(--cc-muted)]">
                    {feature.text}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-10 hidden sm:block">
            <StageShow />
          </div>
        </section>

        <section className="cc-card cc-fade-up p-6 sm:p-7">
          <h2 className="text-xl font-semibold tracking-tight">Join a workspace</h2>
          <p className="mt-1 text-xs text-[color:var(--cc-muted)]">
            Pick a room name or spin up a fresh one.
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="cc-label">Display name</span>
              <input
                className="cc-input"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="e.g. Ada Lovelace"
                maxLength={24}
                autoFocus
              />
            </label>

            <label className="block">
              <span className="cc-label">Room</span>
              <span className="flex gap-2">
                <span className="relative flex-1">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-[13px] text-[color:var(--cc-muted)]">
                    #
                  </span>
                  <input
                    className="cc-input cc-room-input"
                    value={room}
                    onChange={(event) => setRoom(event.target.value)}
                    placeholder="team-room"
                    maxLength={32}
                  />
                </span>
                <button
                  type="button"
                  onClick={() => setRoom(randomRoom())}
                  className="cc-btn px-3"
                  title="Generate a room name"
                  aria-label="Generate a room name"
                >
                  <Dices className="h-4 w-4" />
                </button>
              </span>
            </label>

            {error ? <p className="text-xs font-semibold text-rose-500">{error}</p> : null}

            <button type="submit" className="cc-btn cc-btn-primary w-full justify-center py-2.5 text-[13px]">
              Join room
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {rooms.length > 0 ? (
            <div className="mt-6 border-t border-[color:var(--cc-line)] pt-5">
              <p className="cc-label">Active right now</p>
              <div className="flex flex-wrap gap-2">
                {rooms.map((activeRoom) => (
                  <button
                    key={activeRoom.name}
                    type="button"
                    onClick={() => setRoom(activeRoom.name)}
                    className="cc-chip"
                  >
                    <span className="text-[color:var(--cc-muted)]">#</span>
                    {activeRoom.name}
                    <span className="cc-chip-count">{activeRoom.users}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <p className="mt-5 text-center text-[11px] text-[color:var(--cc-muted)]">
            Anyone with the room link can edit with you.
          </p>
        </section>
      </main>
    </div>
  )
}


function Workspace({ username, room, theme, onToggleTheme, onLeave }) {
  const ydoc = useMemo(() => new Y.Doc(), [])
  const yText = useMemo(() => ydoc.getText("monaco"), [ydoc])
  const meta = useMemo(() => ydoc.getMap("meta"), [ydoc])

  const toastTimer = useRef(null)
  const [provider, setProvider] = useState(null)
  const [editor, setEditor] = useState(null)
  const [users, setUsers] = useState([])
  const [status, setStatus] = useState("connecting")
  const [language, setLanguage] = useState("javascript")
  const [position, setPosition] = useState({ line: 1, column: 1 })
  const [stats, setStats] = useState({ chars: 0, words: 0, lines: 1 })
  const [toast, setToast] = useState("")

  const notify = (message) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(""), 2400)
  }

  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  // Connect this tab to the room's shared document.
  useEffect(() => {
    const socketProvider = new SocketIOProvider("/", room, ydoc, { autoConnect: true })
    const awareness = socketProvider.awareness
    const color = colorFor(username)

    awareness.setLocalStateField("user", { username, color, colorLight: color + "33" })
    setUsers(readUsers(awareness))
    setProvider(socketProvider)

    const handleAwareness = () => setUsers(readUsers(awareness))
    awareness.on("change", handleAwareness)

    const handleConnect = () => setStatus("online")
    const handleDisconnect = () => setStatus("offline")

    socketProvider.socket.on("connect", handleConnect)
    socketProvider.socket.on("disconnect", handleDisconnect)
    socketProvider.socket.on("connect_error", handleDisconnect)
    if (socketProvider.socket.connected) handleConnect()

    const handleBeforeUnload = () => awareness.setLocalStateField("user", null)
    window.addEventListener("beforeunload", handleBeforeUnload)

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload)
      awareness.off("change", handleAwareness)
      socketProvider.destroy()
      setProvider(null)
    }
  }, [room, username, ydoc])

  // Bind the editor model to the shared text once both are ready.
  useEffect(() => {
    if (!provider || !editor) return

    const binding = new MonacoBinding(yText, editor.getModel(), new Set([editor]), provider.awareness)

    return () => binding.destroy()
  }, [provider, editor, yText])

  // The chosen language is shared with everyone in the room.
  useEffect(() => {
    const applyRemote = () => {
      const remote = meta.get("language")
      if (typeof remote === "string") setLanguage(remote)
    }

    applyRemote()
    meta.observe(applyRemote)

    return () => meta.unobserve(applyRemote)
  }, [meta])

  // Live document statistics.
  useEffect(() => {
    const update = () => {
      const text = yText.toString()

      setStats({
        chars: text.length,
        words: text.trim() ? text.trim().split(/\s+/).length : 0,
        lines: text ? text.split("\n").length : 1,
      })
    }

    update()
    yText.observe(update)

    return () => yText.unobserve(update)
  }, [yText])

  const handleMount = (mountedEditor) => {
    setEditor(mountedEditor)

    const updateCursor = () => {
      const current = mountedEditor.getPosition()
      setPosition({ line: current?.lineNumber ?? 1, column: current?.column ?? 1 })
    }

    updateCursor()
    mountedEditor.onDidChangeCursorPosition(updateCursor)
  }

  const changeLanguage = (nextLanguage) => {
    setLanguage(nextLanguage)
    meta.set("language", nextLanguage)
  }

  const copyLink = async () => {
    const url = new URL(window.location.href)
    url.searchParams.set("room", room)
    url.searchParams.delete("username")

    try {
      await navigator.clipboard.writeText(url.toString())
      notify("Invite link copied")
    } catch {
      const field = document.createElement("textarea")
      field.value = url.toString()
      document.body.appendChild(field)
      field.select()
      document.execCommand("copy")
      field.remove()
      notify("Invite link copied")
    }
  }

  const exportFile = () => {
    const extension = languageMeta(language).ext
    const blob = new Blob([yText.toString()], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")

    anchor.href = url
    anchor.download = room + "." + extension
    anchor.click()
    URL.revokeObjectURL(url)
    notify("Exported " + anchor.download)
  }

  const fileExtension = languageMeta(language).ext
  const statusLabel = status === "online" ? "Live" : status === "connecting" ? "Connecting" : "Offline"

  return (
    <div className="relative z-10 flex h-screen flex-col overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="cc-logo">
            <Braces className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div className="hidden min-w-0 sm:block">
            <p className="text-[13px] font-semibold leading-tight tracking-tight">CollabCode</p>
            <p className="truncate font-mono text-[11px] text-[color:var(--cc-muted)]">
              #{room}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={"cc-status cc-status-" + status}>
            <span className="cc-status-dot" />
            {statusLabel}
          </span>
          <span className="cc-pill hidden sm:inline-flex">
            <Users className="h-3.5 w-3.5" />
            {users.length}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button type="button" onClick={copyLink} className="cc-icon-btn" title="Copy invite link" aria-label="Copy invite link">
            <Link2 className="h-4 w-4" />
          </button>
          <button type="button" onClick={exportFile} className="cc-icon-btn" title="Download the document" aria-label="Download the document">
            <Download className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="cc-icon-btn"
            title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            aria-label="Toggle color theme"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button type="button" onClick={onLeave} className="cc-icon-btn" title="Leave room" aria-label="Leave room">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-4 px-4 pb-4 sm:px-6 sm:pb-6">
        <aside className="hidden w-72 shrink-0 flex-col gap-4 lg:flex">
          <div className="cc-card flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-[color:var(--cc-line)] px-4 py-3">
              <span className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[color:var(--cc-muted)]">
                <Users className="h-3.5 w-3.5" />
                In this room
              </span>
              <span className="cc-count">{users.length}</span>
            </div>

            <ul className="cc-scroll min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
              {users.length === 0 ? (
                <li className="px-3 py-8 text-center text-xs text-[color:var(--cc-muted)]">
                  Connecting to the room…
                </li>
              ) : null}

              {users.map((user) => (
                <li
                  key={user.clientId}
                  className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-[color:var(--cc-hover)]"
                >
                  <span className="relative flex-none">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-extrabold text-white"
                      style={{ backgroundColor: user.color }}
                    >
                      {initials(user.username)}
                    </span>
                    <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[color:var(--cc-bg)] bg-[color:var(--cc-ok)]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold">
                      {user.username}
                      {user.isSelf ? <span className="cc-you">you</span> : null}
                    </span>
                    <span className="block text-[11px] text-[color:var(--cc-muted)]">
                      Editing document
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="cc-card p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[color:var(--cc-muted)]">
                Share
              </p>
              <Link2 className="h-3.5 w-3.5 text-[color:var(--cc-muted)]" />
            </div>

            <p className="mt-2 truncate font-mono text-[13px] font-semibold">#{room}</p>

            <button type="button" onClick={copyLink} className="cc-btn mt-3 w-full justify-center">
              <Copy className="h-3.5 w-3.5" />
              Copy invite link
            </button>

            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                ["Chars", stats.chars],
                ["Words", stats.words],
                ["Lines", stats.lines],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-[color:var(--cc-line)] bg-[color:var(--cc-field)] px-1 py-2"
                >
                  <dt className="text-[9px] font-bold uppercase tracking-wider text-[color:var(--cc-muted)]">
                    {label}
                  </dt>
                  <dd className="text-sm font-extrabold tabular-nums">{value.toLocaleString()}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="cc-card p-4">
            <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[color:var(--cc-muted)]">
              <Sparkles className="h-3.5 w-3.5" />
              Good to know
            </p>
            <ul className="mt-2.5 space-y-2 text-[11px] leading-relaxed text-[color:var(--cc-muted)]">
              <li className="flex gap-2">
                <Zap className="mt-0.5 h-3 w-3 flex-none text-[color:var(--cc-accent)]" />
                Every keystroke syncs instantly and survives a server restart.
              </li>
              <li className="flex gap-2">
                <Users className="mt-0.5 h-3 w-3 flex-none text-[color:var(--cc-accent)]" />
                Invite someone with the link — no accounts needed.
              </li>
              <li className="flex gap-2">
                <Code className="mt-0.5 h-3 w-3 flex-none text-[color:var(--cc-accent)]" />
                The language picker is shared, so everyone sees the same highlighting.
              </li>
            </ul>
          </div>
        </aside>

        <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex -space-x-2">
              {users.slice(0, 5).map((user) => (
                <span
                  key={user.clientId}
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[color:var(--cc-bg)] text-[9px] font-semibold text-white"
                  style={{ backgroundColor: user.color }}
                  title={user.username}
                >
                  {initials(user.username)}
                </span>
              ))}
            </div>
            <span className="text-[11px] font-medium text-[color:var(--cc-muted)]">
              {users.length} {users.length === 1 ? "person" : "people"} in #{room}
            </span>
            <button type="button" onClick={copyLink} className="cc-icon-btn ml-auto" title="Copy invite link" aria-label="Copy invite link">
              <Link2 className="h-4 w-4" />
            </button>
          </div>

          <div className="cc-card flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex items-center gap-3 border-b border-[color:var(--cc-line)] px-3 py-2">
              <span className="flex items-center gap-2 rounded-md border border-[color:var(--cc-line)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--cc-ink)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--cc-accent)]" />
                {room}.{fileExtension}
              </span>

              <span className="relative ml-auto">
                <select
                  value={language}
                  onChange={(event) => changeLanguage(event.target.value)}
                  className="cc-select"
                  aria-label="Editor language"
                >
                  {LANGUAGES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--cc-muted)]" />
              </span>
            </div>

            <div className="min-h-0 flex-1">
              <Editor
                height="100%"
                language={language}
                theme={theme === "dark" ? "collab-dark" : "collab-light"}
                beforeMount={defineEditorThemes}
                onMount={handleMount}
                loading={
                  <div className="flex h-full items-center justify-center text-xs font-medium text-[color:var(--cc-muted)]">
                    Loading editor…
                  </div>
                }
                options={{
                  automaticLayout: true,
                  fontFamily: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
                  fontSize: 13.5,
                  fontLigatures: true,
                  lineHeight: 1.7,
                  padding: { top: 18, bottom: 18 },
                  minimap: { enabled: false },
                  smoothScrolling: true,
                  cursorBlinking: "smooth",
                  cursorSmoothCaretAnimation: "on",
                  renderLineHighlight: "all",
                  scrollBeyondLastLine: false,
                  tabSize: 2,
                  wordWrap: "on",
                  bracketPairColorization: { enabled: true },
                  guides: { bracketPairs: true },
                  stickyScroll: { enabled: false },
                  scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10 },
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[color:var(--cc-line)] px-3 py-1.5 text-[11px] font-medium text-[color:var(--cc-muted)]">
              <span>
                Ln {position.line}, Col {position.column}
              </span>
              <span className="hidden sm:inline">Spaces: 2</span>
              <span className="hidden sm:inline">UTF-8</span>
              <span className="ml-auto tabular-nums">{stats.chars.toLocaleString()} chars</span>
              <span className="tabular-nums">{stats.words.toLocaleString()} words</span>
              <span className="hidden sm:inline tabular-nums">{stats.lines.toLocaleString()} lines</span>
              <span className="flex items-center gap-1.5">
                <span
                  className={
                    "h-1.5 w-1.5 rounded-full " +
                    (status === "online"
                      ? "bg-[color:var(--cc-ok)]"
                      : status === "connecting"
                        ? "bg-[color:var(--cc-warn)]"
                        : "bg-[color:var(--cc-err)]")
                  }
                />
                {status === "online" ? "Synced" : "Not synced"}
              </span>
            </div>
          </div>
        </section>
      </div>

      {toast ? <div className="cc-toast">{toast}</div> : null}
    </div>
  )
}
