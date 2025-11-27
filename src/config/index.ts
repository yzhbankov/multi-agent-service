import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const configSchema = z.object({
  openai: z.object({
    apiKey: z.string().min(1, 'OPENAI_API_KEY is required'),
    model: z.string().default('gpt-4-turbo-preview'),
  }),
  agents: z.object({
    codeAgentTemperature: z.number().min(0).max(2).default(0.7),
    testAgentTemperature: z.number().min(0).max(2).default(0.5),
    executionTimeout: z.number().positive().default(30000),
  }),
  logging: z.object({
    level: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  }),
});

export type Config = z.infer<typeof configSchema>;

function loadConfig(): Config {
  const rawConfig = {
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    },
    agents: {
      codeAgentTemperature: parseFloat(process.env.CODE_AGENT_TEMPERATURE || '0.7'),
      testAgentTemperature: parseFloat(process.env.TEST_AGENT_TEMPERATURE || '0.5'),
      executionTimeout: parseInt(process.env.EXECUTION_TIMEOUT || '30000', 10),
    },
    logging: {
      level: (process.env.LOG_LEVEL || 'info') as 'debug' | 'info' | 'warn' | 'error',
    },
  };

  return configSchema.parse(rawConfig);
}

export const config = loadConfig();
