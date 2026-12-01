import { Logger } from '@nestjs/common';

/**
 * Fail fast if critical environment configuration is missing.
 * Nest calls this after loading configuration files but before the app boots.
 */
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const secret = config.JWT_SECRET;
  if (typeof secret !== 'string' || secret.trim().length < 16) {
    Logger.error(
      'JWT_SECRET is missing or too short. Set a strong JWT_SECRET in your environment (.env).',
      'EnvValidation',
    );
    process.exit(1);
  }
  return config;
}
