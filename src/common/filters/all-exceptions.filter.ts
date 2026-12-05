import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Response } from "express";

interface ErrorBody {
  statusCode: number;
  code: string;
  message: string;
  details?: string[];
}

function codeForStatus(status: number): string {
  switch (status) {
    case HttpStatus.BAD_REQUEST:
      return "BAD_REQUEST";
    case HttpStatus.UNAUTHORIZED:
      return "UNAUTHORIZED";
    case HttpStatus.FORBIDDEN:
      return "FORBIDDEN";
    case HttpStatus.NOT_FOUND:
      return "NOT_FOUND";
    case HttpStatus.CONFLICT:
      return "CONFLICT";
    default:
      return status >= 500 ? "INTERNAL_ERROR" : "REQUEST_ERROR";
  }
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let message = "Something went wrong. Please try again.";
    let code = codeForStatus(status);
    let details: string[] | undefined;

    if (exception instanceof HttpException) {
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === "string") {
        message = exceptionResponse;
      } else if (exceptionResponse && typeof exceptionResponse === "object") {
        const body = exceptionResponse as {
          message?: unknown;
          error?: unknown;
        };

        if (Array.isArray(body.message)) {
          details = body.message.map((item) => String(item));
          message = details[0] ?? "Validation failed";
        } else if (typeof body.message === "string") {
          message = body.message;
        }

        if (typeof body.error === "string") {
          code = body.error.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
        }
      }
    } else {
      this.logger.error(exception);
    }

    const body: { success: false; error: ErrorBody } = {
      success: false,
      error: { statusCode: status, code, message, details },
    };

    response.status(status).json(body);
  }
}
