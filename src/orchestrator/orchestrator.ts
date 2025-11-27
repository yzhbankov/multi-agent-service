import {
  CodeGeneratorAgent,
  TestGeneratorAgent,
  CodeExecutorAgent,
} from '../agents/index.js';
import {
  Task,
  TaskStatus,
  AgentType,
  CodeGenerationInput,
  TestGenerationInput,
  CodeExecutionInput,
  AgentResponse,
} from '../types/index.js';
import { logger } from '../utils/logger.js';
import { randomUUID } from 'crypto';

export interface OrchestratorResult {
  success: boolean;
  tasks: Task[];
  finalOutput?: {
    code?: string;
    testResults?: any;
    executionResults?: any;
  };
  error?: string;
}

export class Orchestrator {
  private codeAgent: CodeGeneratorAgent;
  private testAgent: TestGeneratorAgent;
  private executorAgent: CodeExecutorAgent;
  private tasks: Map<string, Task>;

  constructor() {
    this.codeAgent = new CodeGeneratorAgent();
    this.testAgent = new TestGeneratorAgent();
    this.executorAgent = new CodeExecutorAgent();
    this.tasks = new Map();
  }

  async processTask(description: string, options?: {
    runTests?: boolean;
    executeCode?: boolean;
    language?: string;
  }): Promise<OrchestratorResult> {
    logger.info('Orchestrator: Starting task processing');
    logger.info(`Description: ${description}`);

    const {
      runTests = true,
      executeCode = true,
      language = 'typescript',
    } = options || {};

    try {
      // Step 1: Generate code
      const codeGenTask = this.createTask(
        'Generate code',
        AgentType.CODE_GENERATOR
      );
      const codeResult = await this.executeCodeGeneration(
        codeGenTask,
        description,
        language
      );

      if (!codeResult.success || !codeResult.data) {
        return {
          success: false,
          tasks: Array.from(this.tasks.values()),
          error: codeResult.error || 'Code generation failed',
        };
      }

      const generatedCode = codeResult.data.code;
      logger.success('Code generation completed');

      // Step 2: Generate and run tests (if requested)
      let testResults;
      if (runTests) {
        const testTask = this.createTask(
          'Generate and execute tests',
          AgentType.TEST_GENERATOR
        );
        const testResult = await this.executeTestGeneration(
          testTask,
          generatedCode,
          description,
          language
        );

        if (testResult.success && testResult.data) {
          testResults = testResult.data;
          logger.success('Test generation and execution completed');
        } else {
          logger.warn('Test generation failed, continuing...');
        }
      }

      // Step 3: Execute code (if requested)
      let executionResults;
      if (executeCode) {
        const execTask = this.createTask(
          'Execute generated code',
          AgentType.CODE_EXECUTOR
        );
        const execResult = await this.executeCode(
          execTask,
          generatedCode,
          language
        );

        if (execResult.success && execResult.data) {
          executionResults = execResult.data;
          logger.success('Code execution completed');
        } else {
          logger.warn('Code execution failed');
        }
      }

      logger.success('Orchestrator: Task processing completed successfully');

      return {
        success: true,
        tasks: Array.from(this.tasks.values()),
        finalOutput: {
          code: generatedCode,
          testResults,
          executionResults,
        },
      };
    } catch (error) {
      logger.error('Orchestrator: Task processing failed', { error });
      return {
        success: false,
        tasks: Array.from(this.tasks.values()),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private createTask(description: string, type: AgentType): Task {
    const task: Task = {
      id: randomUUID(),
      description,
      type,
      status: TaskStatus.PENDING,
      createdAt: new Date(),
    };

    this.tasks.set(task.id, task);
    logger.debug(`Task created: ${task.id} - ${description}`);

    return task;
  }

  private async executeCodeGeneration(
    task: Task,
    description: string,
    language: string
  ): Promise<AgentResponse> {
    this.updateTaskStatus(task.id, TaskStatus.IN_PROGRESS);

    const input: CodeGenerationInput = {
      description,
      language,
    };

    const result = await this.codeAgent.execute(input);

    this.updateTaskStatus(
      task.id,
      result.success ? TaskStatus.COMPLETED : TaskStatus.FAILED,
      result.data,
      result.error
    );

    return result;
  }

  private async executeTestGeneration(
    task: Task,
    code: string,
    description: string,
    language: string
  ): Promise<AgentResponse> {
    this.updateTaskStatus(task.id, TaskStatus.IN_PROGRESS);

    const input: TestGenerationInput = {
      code,
      description,
      language,
    };

    const result = await this.testAgent.execute(input);

    this.updateTaskStatus(
      task.id,
      result.success ? TaskStatus.COMPLETED : TaskStatus.FAILED,
      result.data,
      result.error
    );

    return result;
  }

  private async executeCode(
    task: Task,
    code: string,
    language: string
  ): Promise<AgentResponse> {
    this.updateTaskStatus(task.id, TaskStatus.IN_PROGRESS);

    const input: CodeExecutionInput = {
      code,
      language,
    };

    const result = await this.executorAgent.execute(input);

    this.updateTaskStatus(
      task.id,
      result.success ? TaskStatus.COMPLETED : TaskStatus.FAILED,
      result.data,
      result.error
    );

    return result;
  }

  private updateTaskStatus(
    taskId: string,
    status: TaskStatus,
    output?: any,
    error?: string
  ): void {
    const task = this.tasks.get(taskId);
    if (task) {
      task.status = status;
      task.output = output;
      task.error = error;

      if (status === TaskStatus.COMPLETED || status === TaskStatus.FAILED) {
        task.completedAt = new Date();
      }

      this.tasks.set(taskId, task);
      logger.debug(`Task updated: ${taskId} - ${status}`);
    }
  }

  getTasks(): Task[] {
    return Array.from(this.tasks.values());
  }

  getTask(taskId: string): Task | undefined {
    return this.tasks.get(taskId);
  }
}
