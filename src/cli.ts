#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { Orchestrator } from './orchestrator/index.js';
import { logger } from './utils/logger.js';
import { TaskStatus } from './types/index.js';

const program = new Command();

program
  .name('multi-agent')
  .description('Multi-agent service for code generation, testing, and execution')
  .version('1.0.0');

program
  .command('generate')
  .description('Generate code using AI agents')
  .argument('<description>', 'Description of the code to generate')
  .option('-l, --language <language>', 'Programming language', 'typescript')
  .option('--no-tests', 'Skip test generation and execution')
  .option('--no-execute', 'Skip code execution')
  .action(async (description: string, options) => {
    const spinner = ora('Initializing orchestrator...').start();

    try {
      const orchestrator = new Orchestrator();
      spinner.text = 'Processing task...';

      const result = await orchestrator.processTask(description, {
        language: options.language,
        runTests: options.tests,
        executeCode: options.execute,
      });

      spinner.stop();

      if (result.success) {
        console.log(chalk.green('\n✓ Task completed successfully!\n'));

        // Display tasks
        console.log(chalk.bold('Tasks:'));
        result.tasks.forEach((task, index) => {
          const statusIcon =
            task.status === TaskStatus.COMPLETED
              ? chalk.green('✓')
              : task.status === TaskStatus.FAILED
              ? chalk.red('✗')
              : chalk.yellow('•');
          console.log(`${statusIcon} ${index + 1}. ${task.description} - ${task.status}`);
        });

        // Display generated code
        if (result.finalOutput?.code) {
          console.log(chalk.bold('\nGenerated Code:'));
          console.log(chalk.gray('─'.repeat(80)));
          console.log(result.finalOutput.code);
          console.log(chalk.gray('─'.repeat(80)));
        }

        // Display test results
        if (result.finalOutput?.testResults) {
          console.log(chalk.bold('\nTest Results:'));
          const testResults = result.finalOutput.testResults.testResults || [];
          testResults.forEach((test: any) => {
            const icon = test.passed ? chalk.green('✓') : chalk.red('✗');
            console.log(`${icon} ${test.name}`);
            if (test.error) {
              console.log(chalk.red(`  Error: ${test.error}`));
            }
          });
        }

        // Display execution results
        if (result.finalOutput?.executionResults) {
          console.log(chalk.bold('\nExecution Results:'));
          const exec = result.finalOutput.executionResults;
          console.log(`Exit Code: ${exec.exitCode}`);
          console.log(`Execution Time: ${exec.executionTime}ms`);
          if (exec.output) {
            console.log(chalk.bold('\nOutput:'));
            console.log(exec.output);
          }
          if (exec.error) {
            console.log(chalk.red('\nError:'));
            console.log(chalk.red(exec.error));
          }
        }
      } else {
        console.log(chalk.red('\n✗ Task failed!\n'));
        console.log(chalk.red(`Error: ${result.error}`));

        // Display failed tasks
        console.log(chalk.bold('\nTasks:'));
        result.tasks.forEach((task, index) => {
          const statusIcon =
            task.status === TaskStatus.COMPLETED
              ? chalk.green('✓')
              : task.status === TaskStatus.FAILED
              ? chalk.red('✗')
              : chalk.yellow('•');
          console.log(`${statusIcon} ${index + 1}. ${task.description} - ${task.status}`);
          if (task.error) {
            console.log(chalk.red(`  Error: ${task.error}`));
          }
        });
      }
    } catch (error) {
      spinner.stop();
      console.error(chalk.red('\n✗ An error occurred:'));
      console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
      process.exit(1);
    }
  });

program
  .command('config')
  .description('Display current configuration')
  .action(() => {
    try {
      const { config } = require('./config/index.js');
      console.log(chalk.bold('Current Configuration:\n'));
      console.log(chalk.blue('OpenAI:'));
      console.log(`  Model: ${config.openai.model}`);
      console.log(`  API Key: ${config.openai.apiKey ? '***' + config.openai.apiKey.slice(-4) : 'Not set'}`);
      console.log(chalk.blue('\nAgents:'));
      console.log(`  Code Agent Temperature: ${config.agents.codeAgentTemperature}`);
      console.log(`  Test Agent Temperature: ${config.agents.testAgentTemperature}`);
      console.log(`  Execution Timeout: ${config.agents.executionTimeout}ms`);
      console.log(chalk.blue('\nLogging:'));
      console.log(`  Level: ${config.logging.level}`);
    } catch (error) {
      console.error(chalk.red('Failed to load configuration:'));
      console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
      process.exit(1);
    }
  });

program.parse();
