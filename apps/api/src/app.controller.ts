import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Public } from './common/decorators/public.decorator';

@ApiTags('System')
@Controller()
export class AppController {
  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Platform health status check' })
  getHealth() {
    return {
      status: 'ok',
      service: 'MarketLens ET API',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
    };
  }
}
