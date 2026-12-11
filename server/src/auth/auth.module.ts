import { Module } from "@nestjs/common";
import { AuthServer } from "./auth.server.js";
import { AuthGuard } from "./auth.guard.js";
import { AuthController } from "./auth.controller.js";


@Module({
    controllers: [AuthController],
    providers: [AuthServer, AuthGuard],
    exports:  [AuthServer, AuthGuard],
})

export class AuthModule { }