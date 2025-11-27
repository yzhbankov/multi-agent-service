import OpenAI from 'openai';
import { config } from '../config/index.js';
import { AgentResponse, AgentType } from '../types/index.js';
import { logger } from '../utils/logger.js';

export abstract class BaseAgent {
  protected client: OpenAI;
  protected agentType: AgentType;
  protected temperature: number;

  constructor(agentType: AgentType, temperature?: number) {
    this.client = new OpenAI({
      apiKey: config.openai.apiKey,
    });
    this.agentType = agentType;
    this.temperature = temperature || 0.7;
  }

  protected async callOpenAI(
    systemPrompt: string,
    userPrompt: string
  ): Promise<AgentResponse> {
    const startTime = Date.now();

    try {
      logger.debug(`[${this.agentType}] Calling OpenAI API`);

      const response = await this.client.chat.completions.create({
        model: config.openai.model,
        temperature: this.temperature,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      });

      const executionTime = Date.now() - startTime;
      const content = response.choices[0]?.message?.content || '';

      logger.debug(`[${this.agentType}] OpenAI API call completed`, {
        executionTime,
        tokensUsed: response.usage?.total_tokens,
      });

      return {
        success: true,
        data: content,
        metadata: {
          tokensUsed: response.usage?.total_tokens,
          executionTime,
          model: response.model,
        },
      };
    } catch (error) {
      const executionTime = Date.now() - startTime;
      logger.error(`[${this.agentType}] OpenAI API call failed`, { error });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        metadata: {
          executionTime,
        },
      };
    }
  }

  abstract execute(input: any): Promise<AgentResponse>;
}
