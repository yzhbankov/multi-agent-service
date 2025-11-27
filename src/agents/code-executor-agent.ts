import { BaseAgent } from './base-agent.js';
import {
  AgentType,
  AgentResponse,
  CodeExecutionInput,
  CodeExecutionOutput,
} from '../types/index.js';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { spawn } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

export class CodeExecutorAgent extends BaseAgent {
  private tempDir: string;

  constructor() {
    super(AgentType.CODE_EXECUTOR, 0.0); // No temperature needed for executor
    this.tempDir = join(process.cwd(), 'generated', 'execution');
    if (!existsSync(this.tempDir)) {
      mkdirSync(this.tempDir, { recursive: true });
    }
  }

  async execute(input: CodeExecutionInput): Promise<AgentResponse> {
    logger.info(`[${this.agentType}] Executing ${input.language} code`);

    try {
      const result = await this.executeCode(input);

      if (result.exitCode === 0) {
        logger.success(`[${this.agentType}] Code executed successfully`);
      } else {
        logger.warn(`[${this.agentType}] Code execution completed with errors`);
      }

      return {
        success: result.exitCode === 0,
        data: result,
      };
    } catch (error) {
      logger.error(`[${this.agentType}] Code execution failed`, { error });
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private async executeCode(input: CodeExecutionInput): Promise<CodeExecutionOutput> {
    const timestamp = Date.now();
    const timeout = input.timeout || config.agents.executionTimeout;

    switch (input.language.toLowerCase()) {
      case 'typescript':
      case 'ts':
        return await this.executeTypeScript(input.code, timestamp, timeout);
      case 'javascript':
      case 'js':
        return await this.executeJavaScript(input.code, timestamp, timeout);
      case 'python':
      case 'py':
        return await this.executePython(input.code, timestamp, timeout);
      default:
        throw new Error(`Unsupported language: ${input.language}`);
    }
  }

  private executeTypeScript(
    code: string,
    timestamp: number,
    timeout: number
  ): Promise<CodeExecutionOutput> {
    const filePath = join(this.tempDir, `exec-${timestamp}.ts`);
    writeFileSync(filePath, code);

    return this.runCommand('npx', ['tsx', filePath], timeout);
  }

  private executeJavaScript(
    code: string,
    timestamp: number,
    timeout: number
  ): Promise<CodeExecutionOutput> {
    const filePath = join(this.tempDir, `exec-${timestamp}.js`);
    writeFileSync(filePath, code);

    return this.runCommand('node', [filePath], timeout);
  }

  private executePython(
    code: string,
    timestamp: number,
    timeout: number
  ): Promise<CodeExecutionOutput> {
    const filePath = join(this.tempDir, `exec-${timestamp}.py`);
    writeFileSync(filePath, code);

    return this.runCommand('python3', [filePath], timeout);
  }

  private runCommand(
    command: string,
    args: string[],
    timeout: number
  ): Promise<CodeExecutionOutput> {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const process = spawn(command, args, {
        cwd: this.tempDir,
      });

      let output = '';
      let errorOutput = '';
      let timedOut = false;

      const timeoutId = setTimeout(() => {
        timedOut = true;
        process.kill();
      }, timeout);

      process.stdout.on('data', (data) => {
        output += data.toString();
      });

      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      process.on('close', (code) => {
        clearTimeout(timeoutId);
        const executionTime = Date.now() - startTime;

        resolve({
          output: output || errorOutput,
          error: timedOut
            ? `Execution timed out after ${timeout}ms`
            : code !== 0
            ? errorOutput
            : undefined,
          exitCode: timedOut ? -1 : code || 0,
          executionTime,
        });
      });

      process.on('error', (error) => {
        clearTimeout(timeoutId);
        const executionTime = Date.now() - startTime;

        resolve({
          output: '',
          error: error.message,
          exitCode: -1,
          executionTime,
        });
      });
    });
  }
}
