// =============================================================
// Dev Notes MCP Server
// =============================================================
// This is a Model Context Protocol (MCP) server that lets
// Claude Code save, list, and read markdown notes in ~/dev-notes/.
//
// MCP servers communicate over stdin/stdout using JSON-RPC.
// Claude Code launches this process and calls our "tools."
// =============================================================

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import fs from "fs/promises";
import path from "path";
import os from "os";

// ---------------------
// Configuration
// ---------------------

// All notes are stored in ~/dev-notes/
const NOTES_DIR = path.join(os.homedir(), "dev-notes");

// ---------------------
// Helper functions
// ---------------------

// Turn a human-readable title into a safe filename.
// "Project Ideas" → "project-ideas.md"
function slugify(title) {
  return (
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-") // replace non-alphanumeric chars with hyphens
      .replace(/^-+|-+$/g, "") + // trim leading/trailing hyphens
    ".md"
  );
}

// Make sure the ~/dev-notes/ directory exists before we try to use it.
async function ensureNotesDir() {
  await fs.mkdir(NOTES_DIR, { recursive: true });
}

// ---------------------
// Create the MCP server
// ---------------------

// McpServer is the high-level helper from the SDK.
// We give it a name and version so Claude Code can identify it.
const server = new McpServer({
  name: "dev-notes",
  version: "1.0.0",
});

// ---------------------
// Tool 1: save_note
// ---------------------
// Saves a markdown file to ~/dev-notes/ using a slugified title.
// Creates the directory if it doesn't exist yet.

server.tool(
  "save_note", // tool name
  "Save a markdown note to ~/dev-notes/", // description shown to Claude
  {
    // Input schema — the SDK uses Zod for validation
    title: z.string().describe("The title of the note"),
    content: z.string().describe("The markdown content of the note"),
  },
  async ({ title, content }) => {
    await ensureNotesDir();

    const filename = slugify(title);
    const filepath = path.join(NOTES_DIR, filename);

    // Write the file (creates or overwrites)
    await fs.writeFile(filepath, content, "utf-8");

    // MCP tools return a "content" array with text/image blocks.
    return {
      content: [
        {
          type: "text",
          text: `Saved note "${title}" to ${filepath}`,
        },
      ],
    };
  }
);

// ---------------------
// Tool 2: list_notes
// ---------------------
// Lists all .md files in ~/dev-notes/ with their last-modified dates.
// Takes no parameters.

server.tool(
  "list_notes",
  "List all saved notes in ~/dev-notes/",
  {}, // no parameters
  async () => {
    await ensureNotesDir();

    // Read the directory contents
    const files = await fs.readdir(NOTES_DIR);

    // Filter to only .md files
    const mdFiles = files.filter((f) => f.endsWith(".md"));

    if (mdFiles.length === 0) {
      return {
        content: [{ type: "text", text: "No notes found in ~/dev-notes/" }],
      };
    }

    // Get the title and last-modified date for each file
    const notes = await Promise.all(
      mdFiles.map(async (file) => {
        const filepath = path.join(NOTES_DIR, file);
        const stats = await fs.stat(filepath);

        // Convert the filename back to a readable title
        // "project-ideas.md" → "project-ideas"
        const title = file.replace(/\.md$/, "");

        return `- ${title} (modified: ${stats.mtime.toLocaleDateString()})`;
      })
    );

    return {
      content: [
        {
          type: "text",
          text: `Notes in ~/dev-notes/:\n\n${notes.join("\n")}`,
        },
      ],
    };
  }
);

// ---------------------
// Tool 3: read_note
// ---------------------
// Reads the contents of a note by title.
// Tries to match the slugified title to a file in ~/dev-notes/.

server.tool(
  "read_note",
  "Read a note's contents from ~/dev-notes/",
  {
    title: z.string().describe("The title of the note to read"),
  },
  async ({ title }) => {
    await ensureNotesDir();

    const filename = slugify(title);
    const filepath = path.join(NOTES_DIR, filename);

    try {
      const content = await fs.readFile(filepath, "utf-8");
      return {
        content: [{ type: "text", text: content }],
      };
    } catch (err) {
      // If the file doesn't exist, return a helpful error.
      // Setting isError: true tells Claude the tool call failed.
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Note "${title}" not found (looked for ${filename} in ~/dev-notes/)`,
          },
        ],
      };
    }
  }
);

// ---------------------
// Start the server
// ---------------------
// StdioServerTransport connects the server to stdin/stdout,
// which is how Claude Code communicates with MCP servers.

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // The server is now running and waiting for requests from Claude Code.
  // It will keep running until the parent process (Claude Code) stops it.
}

main().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
