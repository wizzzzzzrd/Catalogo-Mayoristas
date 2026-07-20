import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

function friendlyUniqueMessage(target: string[]): string {
  const key = target.join(',');
  if (key.includes('sku'))
    return 'Ya existe un producto con ese SKU en tu tienda';
  if (key.includes('email')) return 'Ya existe una cuenta con ese correo';
  if (key.includes('slug')) return 'Ese nombre de tienda ya está en uso';
  return `Ya existe un registro con esos datos (${target.join(', ')})`;
}

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception.code === 'P2002') {
      const target = (exception.meta?.target as string[]) ?? [];
      response.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        message: friendlyUniqueMessage(target),
        error: 'Bad Request',
      });
      return;
    }

    if (exception.code === 'P2025') {
      response.status(HttpStatus.NOT_FOUND).json({
        statusCode: HttpStatus.NOT_FOUND,
        message: 'El registro no existe o ya fue eliminado',
        error: 'Not Found',
      });
      return;
    }

    response.status(HttpStatus.BAD_REQUEST).json({
      statusCode: HttpStatus.BAD_REQUEST,
      message: 'No se pudo completar la operación',
      error: 'Bad Request',
    });
  }
}
