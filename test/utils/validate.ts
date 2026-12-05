import { ValidationPipe, type ArgumentMetadata } from "@nestjs/common";

/** Same options as the global pipe in main.ts */
const pipe = new ValidationPipe({
  whitelist: true,
  transform: true,
  forbidNonWhitelisted: true,
});

/** Validates like a request body / query would; resolves the transformed DTO or rejects. */
export function validate<T>(
  metatype: new () => T,
  value: unknown,
  type: ArgumentMetadata["type"] = "body",
): Promise<T> {
  return pipe.transform(value, { type, metatype }) as Promise<T>;
}

/** Collects the validation messages of a failed validate() call. */
export async function validationErrors<T>(
  metatype: new () => T,
  value: unknown,
  type: ArgumentMetadata["type"] = "body",
): Promise<string[]> {
  try {
    await validate(metatype, value, type);
    return [];
  } catch (e) {
    const message = (
      e as { getResponse(): { message: string | string[] } }
    ).getResponse().message;
    return Array.isArray(message) ? message : [message];
  }
}
