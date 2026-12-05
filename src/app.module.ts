import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GroupModule } from './group/group.module.js';
import { ProductsModule } from './products/products.module.js';
import { AttributesModule } from './attributes/attributes.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // NODE_ENV=test → .env.test, then .env for anything not set there.
      // Real environment variables always win over both files.
      envFilePath: [...(process.env.NODE_ENV ? [`.env.${process.env.NODE_ENV}`] : []), '.env'],
    }),
    // PostgreSQL connection
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',

        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT', 5432),

        username: configService.get<string>('DB_USERNAME'),
        password: configService.get<string>('DB_PASSWORD'),
        database: configService.get<string>('DB_DATABASE'),
        autoLoadEntities: true,
        synchronize: true,
        retryAttempts: 3,
        retryDelay: 3000,
      }),
    }),
    GroupModule,
    AttributesModule,
    ProductsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
