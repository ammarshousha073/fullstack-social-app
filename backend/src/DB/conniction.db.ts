import mongoose from "mongoose";
import express from 'express';
import { DB_URI } from "../config.js";
import { seedDemo } from "./seed.demo";

export const bootstrapDB = async (app:express.Application, port:number) => {
    try {
        await mongoose.connect(DB_URI, { serverSelectionTimeoutMS: 30000 });
        console.log("Database Name:", mongoose.connection.name);
        console.log("Database Host:", mongoose.connection.host);
        console.log("Database Port:", mongoose.connection.port);
        console.log(mongoose.connection.db?.databaseName);
        console.log(`database connected successfully 😍😍`);
        if (process.env.SEED_DEMO === "true") await seedDemo()

    } catch (error) {
        console.log(error);

        console.log(`faild to connect to DB ✖️✖️`);

    }
}