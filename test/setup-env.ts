// Runs before any test module is imported, so ConfigModule validation sees env.
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-jwt-secret-value-1234567890';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '1h';
process.env.SEED_ON_BOOT = 'false';
process.env.LIFECYCLE_TRACE = process.env.LIFECYCLE_TRACE ?? 'false';
