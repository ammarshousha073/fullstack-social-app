import express from 'express';
import cors from 'cors';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream';
import { cloudService } from './common/service';
import { createHandler } from 'graphql-http/lib/use/express';
import { schema } from './modules/graphql';
const s3ResponsePipe = promisify(pipeline)
import { authenticationController, chatController, commentController, postController, userController } from './modules';
import { realtimeGateway } from './modules/realtime';
import { authentication, globalErrorHandling } from './middleware';
import { PORT } from './config';
import { bootstrapDB } from './DB/conniction.db';
const app: express.Application = express();
app.use(cors(), express.json())
app.use("/assets", express.static(resolve("./assets")))

app.all("/graphql", authentication(), createHandler({ schema: schema, context: (req) => ({ req }) }))
app.get("/uploads/pre-signed/*path", async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const Key = (req.params.path as string[]).join("/")
    const { download = 'false', filename = (req.params.path as string[]).pop() } = req.query as { download?: 'true' | 'false', filename?: string }
    const url = await cloudService.createPreSignedFetchAssetLink({ Key, download, filename: filename as string })
    return res.status(200).json({ message: "Done", url })
})
app.get("/uploads/*path", async (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const Key = (req.params.path as string[]).join("/")
    const { download = 'false', filename = (req.params.path as string[]).pop() } = req.query as { download?: 'true' | 'false', filename?: string }
    const { Body, ContentType } = await cloudService.getAsset({ Key })
    res.set("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Content-Type", ContentType || "application/octet-stream")
    if (download == 'true') {
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`); // only apply it for download
    }
    return await s3ResponsePipe(Body as NodeJS.ReadableStream, res)
})

bootstrapDB(app , PORT)





app.all("/" ,async (req:express.Request , res : express.Response , next : express.NextFunction) : Promise<express.Response> =>{
   return res.status(200).json({ message: "done" })
})

app.use("/auth" , authenticationController)
app.use("/user" , userController)
app.use("/post" , postController)
app.use("/post/:postId/comment" , commentController)
app.use("/chat" , chatController)
app.use(globalErrorHandling)

const httpServer = app.listen(PORT, () => {
    console.log(`Server running on ${PORT}` );
});
realtimeGateway.initIo(httpServer)
