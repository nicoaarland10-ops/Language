# TradingView MCP Server Setup

This project is configured to use the TradingView MCP (Model Context Protocol) server, which provides AI-assisted TradingView chart analysis capabilities.

## Prerequisites

- **TradingView Desktop** (paid subscription)
- **Node.js** 18 or higher
- **macOS, Windows, or Linux**

## Installation Instructions

### Step 1: Clone the TradingView MCP Repository

```bash
git clone https://github.com/tradesdontlie/tradingview-mcp.git mcp/tradingview-mcp
cd mcp/tradingview-mcp
npm install
npm run build
```

### Step 2: Start TradingView with Debugging Enabled

Launch TradingView Desktop with the remote debugging port:

**macOS/Linux:**
```bash
/path/to/TradingView --remote-debugging-port=9222
```

**Windows:**
```bash
C:\Program Files\TradingView\tradingview.exe --remote-debugging-port=9222
```

### Step 3: Verify Configuration

The MCP server is configured in `.claude/mcp.json`. The configuration specifies:
- Server command: `node`
- Script path: `mcp/tradingview-mcp/build/index.js`

## Features Available

The TradingView MCP provides 78 tools including:

- **Pine Script Development**: Compilation and debugging
- **Chart Navigation**: Symbol/timeframe switching
- **Visual Data Reading**: Read indicators and custom drawings
- **Chart Annotations**: Draw on charts
- **Alert Management**: Create and manage alerts
- **Replay Mode**: Backtest strategies
- **Screenshots**: Capture multi-pane layouts

## Usage

Once the MCP server is configured and running:

1. Open Claude Code
2. The tradingview MCP server will automatically connect to your locally running TradingView instance
3. You can use natural language prompts to interact with TradingView charts and indicators

## Important Notes

- All processing occurs locally on your machine
- The server uses Chrome DevTools Protocol (standard debugging interface)
- No data is reverse-engineered or sent externally
- **Ensure your usage complies with TradingView's Terms of Service**

## Troubleshooting

If the MCP server doesn't connect:

1. Verify TradingView is running with `--remote-debugging-port=9222`
2. Check that Node.js 18+ is installed: `node --version`
3. Ensure dependencies are installed: `cd mcp/tradingview-mcp && npm install`
4. Verify the build was created: `cd mcp/tradingview-mcp && npm run build`
5. Check that port 9222 is available

## References

- TradingView MCP Repository: https://github.com/tradesdontlie/tradingview-mcp
- MCP Protocol Documentation: https://modelcontextprotocol.io/
