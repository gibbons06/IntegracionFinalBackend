"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const colors_1 = __importDefault(require("colors"));
const http_1 = __importDefault(require("http"));
const server_1 = __importDefault(require("./server"));
const socket_1 = require("./socket");
const port = process.env.PORT || "4001";
const httpServer = http_1.default.createServer(server_1.default);
const io = (0, socket_1.initSocket)(httpServer);
httpServer.listen(port, () => {
    console.log(colors_1.default.blue.bold(`Servidor Funcionando en el puerto: ${port} `));
});
