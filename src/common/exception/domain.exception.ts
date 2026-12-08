import { ApplicationException } from "./application.exception";


export class BadRequestException extends ApplicationException{
    constructor(message:string = "BadRequest", cause?: unknown){
        super(message ,400, cause)
    }
}

export class NotfoundException extends ApplicationException{
    constructor(message:string = "Notfound", cause?: unknown){
        super(message ,404, cause)
    }
}

export class UnauthorizedException extends ApplicationException {
    constructor(message: string = "Unauthorized", cause?: unknown) {
        super(message, 401, cause);
    }
}

export class ForbiddenException extends ApplicationException {
    constructor(message: string = "Forbidden", cause?: unknown) {
        super(message, 403, cause);
    }
}

export class MethodNotAllowedException extends ApplicationException {
    constructor(message: string = "MethodNotAllowed", cause?: unknown) {
        super(message, 405, cause);
    }
}

export class ConflictException extends ApplicationException {
    constructor(message: string = "Conflict", cause?: unknown) {
        super(message, 409, cause);
    }
}

export class UnsupportedMediaTypeException extends ApplicationException {
    constructor(message: string = "UnsupportedMediaType", cause?: unknown) {
        super(message, 415, cause);
    }
}

export class UnprocessableEntityException extends ApplicationException {
    constructor(message: string = "UnprocessableEntity", cause?: unknown) {
        super(message, 422, cause);
    }
}

export class TooManyRequestsException extends ApplicationException {
    constructor(message: string = "TooManyRequests", cause?: unknown) {
        super(message, 429, cause);
    }
}

export class InternalServerErrorException extends ApplicationException {
    constructor(message: string = "InternalServerError", cause?: unknown) {
        super(message, 500, cause);
    }
}

export class ServiceUnavailableException extends ApplicationException {
    constructor(message: string = "ServiceUnavailable", cause?: unknown) {
        super(message, 503, cause);
    }
}