# Dev Notes MCP Server

This is a simple MCP server built with Node.js that adds a custom tool to Claude Code. The server includes one tool called `save_note`, which allows Claude to save a markdown note with a title and content to a local `~/dev-notes` directory.

## What It Does

The `save_note` tool creates a markdown file using the provided title and stores the content inside it. If the `dev-notes` folder does not exist, the server creates it automatically.

## Installation

1. Run `npm install`
2. Start the server with `node index.js`
3. Configure Claude Code using the `.mcp.json` file

## Example Usage

Use save_note to store a note titled "week-4-test" with any content.
