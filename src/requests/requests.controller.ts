import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { RequestsService } from './requests.service';
import { WorkflowService } from './workflow.service';
import { FeedbackService } from './feedback.service';
import { CreateRequestDto } from './dto/create-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { ListRequestsQueryDto } from './dto/list-requests-query.dto';
import { AssignDto } from './dto/assign.dto';
import { ResolveDto } from './dto/resolve.dto';
import { ReopenDto } from './dto/reopen.dto';
import { FeedbackDto } from './dto/feedback.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../common/types/authenticated-user';
import { PositiveIntPipe } from '../common/pipes/positive-int.pipe';
import { NonEmptyBodyPipe } from '../common/pipes/non-empty-body.pipe';
import { logTrace } from '../common/utils/lifecycle-trace';
import { currentRequestId } from '../common/utils/request-context';

@Controller('requests')
export class RequestsController {
  constructor(
    private readonly requestsService: RequestsService,
    private readonly workflowService: WorkflowService,
    private readonly feedbackService: FeedbackService,
  ) {}

  @Roles(Role.REQUESTER)
  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateRequestDto) {
    logTrace(currentRequestId(), 'controller');
    return this.requestsService.create(user, dto);
  }

  @Get()
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListRequestsQueryDto) {
    logTrace(currentRequestId(), 'controller');
    return this.requestsService.list(user, query);
  }

  @Get(':id')
  details(@CurrentUser() user: AuthenticatedUser, @Param('id', PositiveIntPipe) id: number) {
    logTrace(currentRequestId(), 'controller');
    return this.requestsService.getDetails(user, id);
  }

  @Roles(Role.REQUESTER)
  @HttpCode(200)
  @Patch(':id')
  edit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', PositiveIntPipe) id: number,
    @Body(NonEmptyBodyPipe) dto: UpdateRequestDto,
  ) {
    logTrace(currentRequestId(), 'controller');
    return this.requestsService.edit(user, id, dto);
  }

  @Roles(Role.REQUESTER)
  @HttpCode(200)
  @Post(':id/cancel')
  cancel(@CurrentUser() user: AuthenticatedUser, @Param('id', PositiveIntPipe) id: number) {
    logTrace(currentRequestId(), 'controller');
    return this.requestsService.cancel(user, id);
  }

  @Roles(Role.DISPATCHER)
  @HttpCode(200)
  @Post(':id/assign')
  assign(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', PositiveIntPipe) id: number,
    @Body() dto: AssignDto,
  ) {
    logTrace(currentRequestId(), 'controller');
    return this.workflowService.assign(user, id, dto.technicianId);
  }

  @Roles(Role.TECHNICIAN)
  @HttpCode(200)
  @Post(':id/start')
  start(@CurrentUser() user: AuthenticatedUser, @Param('id', PositiveIntPipe) id: number) {
    logTrace(currentRequestId(), 'controller');
    return this.workflowService.start(user, id);
  }

  @Roles(Role.TECHNICIAN)
  @HttpCode(200)
  @Post(':id/resolve')
  resolve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', PositiveIntPipe) id: number,
    @Body() dto: ResolveDto,
  ) {
    logTrace(currentRequestId(), 'controller');
    return this.workflowService.resolve(user, id, dto.resolutionNote);
  }

  @Roles(Role.REQUESTER)
  @HttpCode(200)
  @Post(':id/close')
  close(@CurrentUser() user: AuthenticatedUser, @Param('id', PositiveIntPipe) id: number) {
    logTrace(currentRequestId(), 'controller');
    return this.workflowService.close(user, id);
  }

  @Roles(Role.REQUESTER)
  @HttpCode(200)
  @Post(':id/reopen')
  reopen(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', PositiveIntPipe) id: number,
    @Body() dto: ReopenDto,
  ) {
    logTrace(currentRequestId(), 'controller');
    return this.workflowService.reopen(user, id, dto.reason);
  }

  @Roles(Role.REQUESTER)
  @HttpCode(200)
  @Post(':id/feedback')
  feedback(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', PositiveIntPipe) id: number,
    @Body() dto: FeedbackDto,
  ) {
    logTrace(currentRequestId(), 'controller');
    return this.feedbackService.submit(user, id, dto);
  }
}
