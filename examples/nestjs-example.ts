import { Controller, Get, Param, Injectable, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { RequestIdInterceptor, LoggerService } from '../src';

// Service
@Injectable()
class UsersService {
  constructor(private readonly logger: LoggerService) {}

  async findAll() {
    this.logger.debug('Querying database for all users');
    
    // Simulate async operation
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const users = [
      { id: '1', name: 'John Doe' },
      { id: '2', name: 'Jane Smith' },
    ];
    
    this.logger.debug('Database query completed', { userCount: users.length });
    return users;
  }

  async findOne(id: string) {
    this.logger.debug('Querying database for user', { userId: id });
    
    await new Promise(resolve => setTimeout(resolve, 50));
    
    const user = { id, name: 'John Doe' };
    
    this.logger.debug('Database query completed');
    return user;
  }
}

// Controller
@Controller('users')
class UsersController {
  constructor(
    private readonly logger: LoggerService,
    private readonly usersService: UsersService,
  ) {}

  @Get()
  async findAll() {
    this.logger.info('Received request to fetch all users');
    
    const users = await this.usersService.findAll();
    
    this.logger.info('Successfully returned users', { count: users.length });
    return { users };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    this.logger.info('Fetching user by ID', { userId: id });
    
    const user = await this.usersService.findOne(id);
    
    if (!user) {
      this.logger.warn('User not found', { userId: id });
      throw new Error('User not found');
    }
    
    this.logger.info('Successfully returned user', { userId: id });
    return { user };
  }
}

// Module
@Module({
  controllers: [UsersController],
  providers: [LoggerService, UsersService],
})
class AppModule {}

// Bootstrap
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Add request ID interceptor globally
  app.useGlobalInterceptors(new RequestIdInterceptor());
  
  const PORT = 3001;
  await app.listen(PORT);
  
  console.log(`NestJS server running on http://localhost:${PORT}`);
  console.log(`Try: curl http://localhost:${PORT}/users`);
}

bootstrap();
