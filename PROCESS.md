# Process Reflection

## What I Built

I built a simple MCP server called Dev Notes using Node.js and the MCP SDK. The server provides one tool called `save_note`, which allows Claude Code to save markdown notes to a local folder on my computer. The notes are stored in a `~/dev-notes` directory and persist between sessions.

## How Claude Code Helped

Claude Code helped generate the initial server structure, including the package.json and index.js files. I asked it to create a basic MCP server with one tool and clear comments explaining the code. It also helped clarify how the server communicates with Claude using stdio.

## What Broke

The main issue I encountered was configuring the `.mcp.json` file. At first, Claude showed the server as “failed” because the file path was incorrect and located in the wrong directory. After correcting the absolute Windows path and restarting Claude, the server connected successfully.

## What I Learned

I learned that MCP servers communicate with Claude Code through standard input and output. When a tool is called, Claude sends a request to the server, and the server returns a structured response. I also learned that the location of the `.mcp.json` file matters because Claude reads it from the current project directory.
