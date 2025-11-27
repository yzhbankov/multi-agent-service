import { BaseAgent } from './base-agent.js';
import {
  AgentType,
  AgentResponse,
  TestGenerationInput,
  TestGenerationOutput,
  TestResult,
} from '../types/index.js';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { spawn } from 'child_process';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

export class TestGeneratorAgent extends BaseAgent {
  private tempDir: string;

  constructor() {
    super(AgentType.TEST_GENERATOR, config.agents.testAgentTemperature);
    this.tempDir = join(process.cwd(), 'generated', 'tests');
    if (!existsSync(this.tempDir)) {
      mkdirSync(this.tempDir, { recursive: true });
    }
  }

  async execute(input: TestGenerationInput): Promise<AgentResponse> {
    logger.info(`[${this.agentType}] Generating tests for: ${input.description}`);

    const systemPrompt = `You are an expert QA engineer specializing in test generation.
Your task is to generate comprehensive unit tests for the provided code.

Rules:
1. Generate thorough test cases covering edge cases
2. Use Jest testing framework for JavaScript/TypeScript
3. Include both positive and negative test cases
4. Test should be runnable as-is
5. Return the response in the following JSON format:
{
  "testCode": "the generated test code here"
}`;

    const userPrompt = `Generate comprehensive unit tests for the following code:

\`\`\`${input.language || 'typescript'}
${input.code}
\`\`\`

Description: ${input.description}

Return your response as valid JSON.`;

    const response = await this.callOpenAI(systemPrompt, userPrompt);

    if (!response.success) {
      return response;
    }

    try {
      const parsedData = JSON.parse(response.data as string);
      logger.success(`[${this.agentType}] Tests generated successfully`);

      // Execute the tests
      const testResults = await this.executeTests(parsedData.testCode, input.code);

      const output: TestGenerationOutput = {
        testCode: parsedData.testCode,
        testResults,
      };

      return {
        ...response,
        data: output,
      };
    } catch (error) {
      logger.error(`[${this.agentType}] Failed to parse OpenAI response`, { error });
      return {
        success: false,
        error: 'Failed to parse test generation response',
      };
    }
  }

  private async executeTests(testCode: string, originalCode: string): Promise<TestResult[]> {
    logger.info(`[${this.agentType}] Executing generated tests`);

    try {
      // Save code and test files
      const timestamp = Date.now();
      const codeFilePath = join(this.tempDir, `code-${timestamp}.ts`);
      const testFilePath = join(this.tempDir, `test-${timestamp}.test.ts`);

      writeFileSync(codeFilePath, originalCode);
      writeFileSync(testFilePath, testCode);

      // Run tests using Jest
      return await this.runJest(testFilePath);
    } catch (error) {
      logger.error(`[${this.agentType}] Failed to execute tests`, { error });
      return [
        {
          name: 'Test Execution',
          passed: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      ];
    }
  }

  private runJest(testFilePath: string): Promise<TestResult[]> {
    return new Promise((resolve) => {
      const jest = spawn('npx', ['jest', testFilePath, '--json'], {
        cwd: process.cwd(),
      });

      let output = '';
      let errorOutput = '';

      jest.stdout.on('data', (data) => {
        output += data.toString();
      });

      jest.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      jest.on('close', (code) => {
        try {
          const results: TestResult[] = [];

          if (output) {
            const jsonOutput = JSON.parse(output);
            if (jsonOutput.testResults && jsonOutput.testResults[0]) {
              const testResult = jsonOutput.testResults[0];
              testResult.assertionResults.forEach((assertion: any) => {
                results.push({
                  name: assertion.title,
                  passed: assertion.status === 'passed',
                  error: assertion.failureMessages?.[0],
                  duration: assertion.duration,
                });
              });
            }
          }

          if (results.length === 0) {
            results.push({
              name: 'Test Execution',
              passed: code === 0,
              error: code !== 0 ? errorOutput : undefined,
            });
          }

          resolve(results);
        } catch (error) {
          resolve([
            {
              name: 'Test Execution',
              passed: false,
              error: 'Failed to parse test results',
            },
          ]);
        }
      });
    });
  }
}
