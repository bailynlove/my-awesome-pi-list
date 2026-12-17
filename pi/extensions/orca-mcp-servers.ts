// @orca-managed-pi-extension
const KEPT = Symbol.for('orca.ORCA_PI_MCP_SERVERS')
export default function (pi) {
  globalThis[KEPT] ??= process.env.ORCA_PI_MCP_SERVERS
  delete process.env.ORCA_PI_MCP_SERVERS
  const raw = globalThis[KEPT]
  if (!raw || typeof pi.registerMcpServer !== 'function') return
  for (const [name, config] of Object.entries(JSON.parse(raw))) {
    try {
      pi.registerMcpServer(name, config)
    } catch (error) {
      console.error(`Orca could not add the tool ${name}:`, error)
    }
  }
}
