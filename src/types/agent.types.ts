export enum AgentType {
  CODE_GENERATOR = 'code_generator',
  TEST_GENERATOR = 'test_generator',
  CODE_EXECUTOR = 'code_executor',
}

export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export interface Task {
  id: string;
  description: string;
  type: AgentType;
  status: TaskStatus;
  createdAt: Date;
  completedAt?: Date;
  input?: any;
  output?: any;
  error?: string;
}

export interface AgentResponse {
  success: boolean;
  data?: any;
  error?: string;
  metadata?: {
    tokensUsed?: number;
    executionTime?: number;
    model?: string;
  };
}

export interface CodeGenerationInput {
  description: string;
  language?: string;
  requirements?: string[];
}

export interface CodeGenerationOutput {
  code: string;
  explanation: string;
  dependencies?: string[];
}

export interface TestGenerationInput {
  code: string;
  description: string;
  language?: string;
}

export interface TestGenerationOutput {
  testCode: string;
  testResults?: TestResult[];
}

export interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  duration?: number;
}

export interface CodeExecutionInput {
  code: string;
  language: string;
  timeout?: number;
}

export interface CodeExecutionOutput {
  output: string;
  error?: string;
  exitCode: number;
  executionTime: number;
}
