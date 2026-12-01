import { Global, Module } from '@nestjs/common';
import { FIXFLOW_STORE } from './storage.tokens';
import { InMemoryStore } from './in-memory.store';

/**
 * Provides the storage implementation under the FIXFLOW_STORE token and exports
 * it so any module importing StorageModule can inject the store by token.
 */
@Global()
@Module({
  providers: [{ provide: FIXFLOW_STORE, useClass: InMemoryStore }],
  exports: [FIXFLOW_STORE],
})
export class StorageModule {}
