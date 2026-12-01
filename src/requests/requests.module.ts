import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module';
import { UsersModule } from '../users/users.module';
import { CategoriesModule } from '../categories/categories.module';
import { RequestsService } from './requests.service';
import { WorkflowService } from './workflow.service';
import { FeedbackService } from './feedback.service';
import { RequestAccessPolicy } from './request-access.policy';
import { RequestsController } from './requests.controller';

@Module({
  imports: [StorageModule, UsersModule, CategoriesModule],
  providers: [RequestsService, WorkflowService, FeedbackService, RequestAccessPolicy],
  controllers: [RequestsController],
})
export class RequestsModule {}
