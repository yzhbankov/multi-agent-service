# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A TypeScript-based multi-agent system that orchestrates AI agents to generate code, create tests, and execute code using OpenAI's API. The system consists of:

- **Orchestrator**: Coordinates workflow between agents and manages task execution
- **Code Generator Agent**: Uses OpenAI to generate code from natural language descriptions
- **Test Generator Agent**: Creates unit tests using Jest and executes them
- **Code Executor Agent**: Safely executes code in isolated environments (supports TypeScript, JavaScript, Python)
- **CLI**: Command-line interface for interacting with the system

## Development Commands

### Setup
```bash
npm install                  # Install dependencies
cp .env.example .env        # Create environment file
# Add OPENAI_API_KEY to .env
```

### Build and Run
```bash
npm run build               # Compile TypeScript to JavaScript
npm run dev                 # Run in development mode with hot reload
npm start                   # Run compiled code from dist/
npm run clean              # Remove dist/ directory
```

### Testing and Linting
```bash
npm test                    # Run Jest tests
npm run lint               # Check code with ESLint
npm run lint:fix           # Auto-fix linting issues
```

### CLI Usage
```bash
npm run cli generate "description"              # Generate code with all features
npm run cli generate "description" --no-tests   # Skip test generation
npm run cli generate "description" --no-execute # Skip code execution
npm run cli generate "description" -l python    # Specify language
npm run cli config                              # View current configuration
```

## Architecture

### Agent System

All agents extend `BaseAgent` (src/agents/base-agent.ts) which provides:
- OpenAI client initialization
- Common `callOpenAI()` method for API calls
- Standardized error handling
- Metadata tracking (tokens, execution time)

**Agent Communication Flow:**
```
CLI → Orchestrator → [Code Agent → Test Agent → Executor Agent] → Results
```

Each agent returns `AgentResponse` with success status, data, error, and metadata.

### Orchestrator Pattern

The Orchestrator (src/orchestrator/orchestrator.ts) manages:
1. Task creation and tracking (using Task type with unique IDs)
2. Sequential agent execution (code → tests → execution)
3. Status updates (PENDING → IN_PROGRESS → COMPLETED/FAILED)
4. Result aggregation

**Key Method:**
- `processTask(description, options)` - Main entry point that orchestrates the entire workflow

### Type System

Core types in src/types/agent.types.ts:
- `AgentType`: Enum identifying agent types
- `TaskStatus`: Enum for task lifecycle states
- `Task`: Task definition with status tracking
- `AgentResponse`: Standardized response format
- Input/Output types for each agent (e.g., `CodeGenerationInput`, `TestGenerationOutput`)

### Configuration

Config loaded from environment variables via Zod schema validation (src/config/index.ts):
- OpenAI settings (API key, model)
- Agent-specific settings (temperatures, timeouts)
- Logging configuration

**Important:** Always validate config at startup. Missing OPENAI_API_KEY will throw error.

### File Generation

Agents create temporary files in `generated/` directory:
- `generated/tests/` - Test files created by TestGeneratorAgent
- `generated/execution/` - Code files created by CodeExecutorAgent

These directories are created at runtime and excluded from git.

## Code Patterns

### Adding a New Agent

1. Create agent class extending `BaseAgent` in src/agents/
2. Implement `execute(input)` method
3. Define input/output types in src/types/agent.types.ts
4. Add agent type to `AgentType` enum
5. Export from src/agents/index.ts
6. Integrate into Orchestrator if needed

### Error Handling

- Agents return `AgentResponse` with `success: false` on errors
- Orchestrator continues with available results even if some agents fail
- Logger utility logs all errors with context
- CLI displays errors with chalk colors

### OpenAI Integration

- All agents use the same OpenAI client from config
- System prompts define agent behavior
- User prompts contain task-specific information
- Temperature varies by agent (0.7 for code, 0.5 for tests, 0.0 for executor)
- Responses parsed as JSON when structured output needed

### Testing Strategy

- Use Jest for unit tests
- Test agents in isolation using mocked OpenAI responses
- Test orchestrator with mocked agents
- Integration tests should use test API keys

## Module System

Project uses ES modules (type: "module" in package.json):
- All imports must use .js extension (even for .ts files)
- Use `import` not `require()`
- Dynamic imports: `await import()`

## Important Conventions

- All TypeScript files use strict mode
- Use explicit return types for public methods
- Logger levels: debug, info, warn, error, success
- Task IDs generated with `randomUUID()` from crypto
- Timestamps use `Date.now()` for performance measurement
- File paths use `join()` from path module

## Dependencies

### Runtime
- `openai`: OpenAI API client
- `commander`: CLI framework
- `chalk`: Terminal colors
- `ora`: Spinners for CLI
- `dotenv`: Environment variables
- `zod`: Schema validation

### Development
- `typescript`: TypeScript compiler
- `tsx`: TypeScript execution for dev mode
- `jest`: Testing framework
- `eslint`: Linting
