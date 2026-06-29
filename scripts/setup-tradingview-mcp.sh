#!/bin/bash

# TradingView MCP Setup Script
# This script clones and sets up the TradingView MCP server

set -e

echo "🔧 Setting up TradingView MCP Server..."

# Create mcp directory if it doesn't exist
mkdir -p mcp

# Check if tradingview-mcp directory already exists
if [ -d "mcp/tradingview-mcp" ]; then
    echo "⚠️  TradingView MCP already exists at mcp/tradingview-mcp"
    echo "   Updating to latest version..."
    cd mcp/tradingview-mcp
    git pull origin main
    cd ../..
else
    echo "📥 Cloning TradingView MCP repository..."
    git clone https://github.com/tradesdontlie/tradingview-mcp.git mcp/tradingview-mcp
fi

echo "📦 Installing dependencies..."
cd mcp/tradingview-mcp
npm install
npm run build
cd ../..

echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Start TradingView Desktop with: --remote-debugging-port=9222"
echo "2. Open Claude Code - it will automatically connect to the TradingView MCP server"
echo ""
echo "For more details, see TRADINGVIEW_MCP_SETUP.md"
