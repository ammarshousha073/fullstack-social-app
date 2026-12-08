
import { NextFunction, Request, Response } from "express";
import { LanguageEnum } from "../common/enum";
import { BadRequestException, GQLException } from "../common/exception";
import {
    getValidationCode,
    getValidationMessage,
} from "../common/utils";
import { z, ZodObject } from "zod";

type validationSchemaType =
    | ZodObject<any>
    | ((lang: LanguageEnum) => ZodObject<any>);

export const validation = (schema: validationSchemaType) => {
    return (
        req: Request , 
        res: Response,
        next: NextFunction
    ): void => {

        // const validateReq=req as Request &{validate:any} 
        const lang = Number(
            req.headers["accept-language"] ?? LanguageEnum.EN
        ) as LanguageEnum;

        const currentSchema =
            typeof schema === "function"
                ? schema(lang)
                : schema;

        const requestData = {
            body: req.body,
            query: req.query,
            params: req.params,
            file: req.file,
            files: req.files,
        };

        const validationData = Object.fromEntries(
            Object.keys(currentSchema.shape).map((key) => [
                key,
                requestData[key as keyof typeof requestData],
            ])
        );

        const validationResult =
            currentSchema.safeParse(validationData);

        if (!validationResult.success) {
            const issues = validationResult.error.issues.map(
                (issue) => {
                    const code = getValidationCode(issue);

                    return {
                        code,
                        path: issue.path,
                        message: getValidationMessage(code, lang),
                    };
                }
            );

            throw new BadRequestException(
                getValidationMessage(111, lang)
            );
        }

        req.validate= validationResult.data;

        return next();
    };
};


export const graphValidation = async <S extends ZodObject<any>>(schema: S, args: unknown): Promise<z.infer<S>> => {
    const validationResult = await schema.safeParseAsync(args);
    if (!validationResult.success) {
        throw new GQLException("Validation Error", 400, {
            issues: validationResult.error.issues.map((issue) => {
                return { path: issue.path, message: issue.message }
            })
        })
    }
    return validationResult.data
}
