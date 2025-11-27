import { BaseAgent } from './base-agent.js';
import {
  AgentType,
  AgentResponse,
  CodeGenerationInput,
  CodeGenerationOutput,
} from '../types/index.js';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

export class CodeGeneratorAgent extends BaseAgent {
  constructor() {
    super(AgentType.CODE_GENERATOR, config.agents.codeAgentTemperature);
  }

  async execute(input: CodeGenerationInput): Promise<AgentResponse> {
    logger.info(`[${this.agentType}] Generating code for: ${input.description}`);

    const systemPrompt = `You are an expert software engineer specializing in code generation.
Your task is to generate clean, efficient, and well-documented code based on user requirements.

Rules:
1. Generate production-ready code
2. Include helpful comments
3. Follow best practices and coding standards
4. Use the specified language or default to TypeScript if not specified
5. Return the response in the following JSON format:
{
  "code": "the generated code here",
  "explanation": "brief explanation of the code",
  "dependencies": ["list of required dependencies if any"]
}`;

    const requirements = input.requirements
      ? `\nAdditional requirements:\n${input.requirements.join('\n')}`
      : '';

    const userPrompt = `Generate ${input.language || 'TypeScript'} code for the following task:
${input.description}${requirements}

Return your response as valid JSON.`;

    const response = await this.callOpenAI(systemPrompt, userPrompt);

    if (!response.success) {
      return response;
    }

    try {
      const parsedData: CodeGenerationOutput = JSON.parse(response.data as string);
      logger.success(`[${this.agentType}] Code generated successfully`);

      return {
        ...response,
        data: parsedData,
      };
    } catch (error) {
      logger.error(`[${this.agentType}] Failed to parse OpenAI response`, { error });
      return {
        success: false,
        error: 'Failed to parse code generation response',
      };
    }
  }
}
