export interface AppConfiguration {
  port: number;
  jwt: {
    secret: string;
    expiresIn: string;
  };
  seedOnBoot: boolean;
  lifecycleTrace: boolean;
}

export default (): AppConfiguration => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  jwt: {
    secret: process.env.JWT_SECRET ?? '',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
  },
  seedOnBoot: (process.env.SEED_ON_BOOT ?? 'true').toLowerCase() === 'true',
  lifecycleTrace: (process.env.LIFECYCLE_TRACE ?? 'true').toLowerCase() === 'true',
});
