import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module';
import { ReportsService } from './reports.service';
import { ReportsController } from './reports.controller';

@Module({
  imports: [StorageModule],
  providers: [ReportsService],
  controllers: [ReportsController],
})
export class ReportsModule {}
