import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { validateEnv } from "./config/env.validation.js";
import { AdminAuthModule } from "./modules/admin-auth/admin-auth.module.js";
import { AdminProfileModule } from "./modules/admin-profile/admin-profile.module.js";
import { CustomerAuthModule } from "./modules/customer-auth/customer-auth.module.js";
import { DealersModule } from "./modules/dealers/dealers.module.js";
import { GroupModule } from "./modules/group/group.module.js";
import { ColorsModule } from './modules/colors/colors.module.js';
import { SizesModule } from './modules/sizes/sizes.module.js';
import { MaterialsModule } from './modules/materials/materials.module.js';
import { ProductsModule } from './modules/products/products.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: "postgres",
        host: configService.get<string>("DB_HOST"),
        port: Number(configService.get<string>("DB_PORT", "5432")),
        username: configService.get<string>("DB_USERNAME"),
        password: configService.get<string>("DB_PASSWORD"),
        database: configService.get<string>("DB_DATABASE"),
        autoLoadEntities: true,
        synchronize:
          configService.get<string>("NODE_ENV", "development") !== "production",
        retryAttempts: 3,
        retryDelay: 3000,
      }),
    }),
    AdminAuthModule,
    AdminProfileModule,
    CustomerAuthModule,
    DealersModule,
    GroupModule,
    ColorsModule,
    SizesModule,
    MaterialsModule,
    ProductsModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
