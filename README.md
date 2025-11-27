# Multi-Agent Service

A TypeScript-based multi-agent system that orchestrates AI agents to generate code, create tests, and execute code using OpenAI's API.

## Features

- **Code Generation Agent**: Generates production-ready code based on natural language descriptions
- **Test Generation Agent**: Creates comprehensive unit tests and executes them
- **Code Execution Agent**: Safely executes generated code in isolated environments
- **Orchestrator**: Coordinates the workflow between agents
- **CLI Interface**: Easy-to-use command-line interface

## Architecture

```
┌─────────────┐
│     CLI     │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│  Orchestrator   │
└────────┬────────┘
         │
    ┌────┴────┬──────────────┬─────────────┐
    ▼         ▼              ▼             ▼
┌────────┐ ┌──────┐ ┌──────────────┐ ┌──────────┐
│ Code   │ │ Test │ │   Code       │ │ OpenAI   │
│ Gen    │ │ Gen  │ │   Executor   │ │   API    │
│ Agent  │ │ Agent│ │   Agent      │ │          │
└────────┘ └──────┘ └──────────────┘ └──────────┘
```

## Prerequisites

- Node.js 18+ or higher
- npm or yarn
- OpenAI API key
- TypeScript knowledge

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd multi-agent-service
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file from the example:
```bash
cp .env.example .env
```

4. Add your OpenAI API key to `.env`:
```
OPENAI_API_KEY=your_api_key_here
```

## Usage

### Build the project

```bash
npm run build
```

### Run in development mode

```bash
npm run dev
```

### Use the CLI

Generate code with all features enabled:
```bash
npm run cli generate "Create a function that calculates fibonacci numbers"
```

Generate code without tests:
```bash
npm run cli generate "Create a hello world function" --no-tests
```

Generate code without execution:
```bash
npm run cli generate "Create a sorting algorithm" --no-execute
```

Specify a different programming language:
```bash
npm run cli generate "Create a hello world program" --language python
```

View current configuration:
```bash
npm run cli config
```

### Programmatic Usage

```typescript
import { Orchestrator } from './orchestrator';

const orchestrator = new Orchestrator();

const result = await orchestrator.processTask(
  'Create a function that reverses a string',
  {
    language: 'typescript',
    runTests: true,
    executeCode: true,
  }
);

if (result.success) {
  console.log('Generated code:', result.finalOutput?.code);
  console.log('Test results:', result.finalOutput?.testResults);
  console.log('Execution results:', result.finalOutput?.executionResults);
}
```

## Project Structure

```
multi-agent-service/
├── src/
│   ├── agents/              # AI agent implementations
│   │   ├── base-agent.ts
│   │   ├── code-generator-agent.ts
│   │   ├── test-generator-agent.ts
│   │   ├── code-executor-agent.ts
│   │   └── index.ts
│   ├── orchestrator/        # Orchestrator service
│   │   ├── orchestrator.ts
│   │   └── index.ts
│   ├── cli/                 # CLI interface
│   ├── types/               # TypeScript type definitions
│   │   ├── agent.types.ts
│   │   └── index.ts
│   ├── utils/               # Utility functions
│   │   └── logger.ts
│   ├── config/              # Configuration management
│   │   └── index.ts
│   ├── cli.ts               # CLI entry point
│   └── index.ts             # Main entry point
├── generated/               # Generated files (created at runtime)
│   ├── tests/
│   └── execution/
├── dist/                    # Compiled JavaScript
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## Configuration

Configuration is managed through environment variables in `.env`:

- `OPENAI_API_KEY`: Your OpenAI API key (required)
- `OPENAI_MODEL`: OpenAI model to use (default: gpt-4-turbo-preview)
- `CODE_AGENT_TEMPERATURE`: Temperature for code generation (default: 0.7)
- `TEST_AGENT_TEMPERATURE`: Temperature for test generation (default: 0.5)
- `EXECUTION_TIMEOUT`: Timeout for code execution in ms (default: 30000)
- `LOG_LEVEL`: Logging level (default: info)

## Development

### Run tests

```bash
npm test
```

### Lint code

```bash
npm run lint
```

### Fix linting issues

```bash
npm run lint:fix
```

### Clean build directory

```bash
npm run clean
```

## Agents

### Code Generator Agent
- Uses OpenAI API to generate code based on natural language descriptions
- Supports multiple programming languages
- Returns code with explanations and dependencies

### Test Generator Agent
- Generates comprehensive unit tests for generated code
- Executes tests using Jest
- Returns test results with pass/fail status

### Code Executor Agent
- Executes code in isolated environments
- Supports TypeScript, JavaScript, and Python
- Implements timeout protection
- Returns execution output and error information

## License

MIT
