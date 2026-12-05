import {
  ValidationPipe,
  type INestApplication,
  type Type,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";

/** Boots only the given controllers (with mocked providers) behind the real global ValidationPipe. */
export async function createHttpApp(
  controllers: Type[],
  providers: { provide: unknown; useValue: unknown }[],
): Promise<INestApplication> {
  const module = await Test.createTestingModule({
    controllers,
    providers: providers as never,
  }).compile();

  const app = module.createNestApplication({ logger: false });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  await app.init();
  return app;
}
