"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchByHandle = exports.getUserByHandle = exports.uploadImage = exports.updateProfile = exports.getUser = exports.login = exports.createAccount = void 0;
const express_validator_1 = require("express-validator");
const slug_1 = __importDefault(require("slug"));
const formidable_1 = __importDefault(require("formidable"));
const uuid_1 = require("uuid");
const User_1 = __importDefault(require("../models/User"));
const auth_1 = require("../utils/auth");
const jwt_1 = require("../utils/jwt");
const cloudinary_1 = __importDefault(require("../config/cloudinary"));
const socket_1 = require("../socket");
const createAccount = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { email, password } = req.body;
    const userExists = yield User_1.default.findOne({ email });
    if (userExists) {
        const error = new Error('Un usuario con ese mail ya esta registrado');
        return res.status(409).json({ error: error.message });
    }
    const handle = (0, slug_1.default)(req.body.handle, '');
    const handleExists = yield User_1.default.findOne({ handle });
    if (handleExists) {
        const error = new Error('Nombre de usuario no disponible');
        return res.status(409).json({ error: error.message });
    }
    const user = new User_1.default(req.body);
    user.password = yield (0, auth_1.hashPassword)(password);
    user.handle = handle;
    yield user.save();
    res.status(201).send('Registro Creado Correctamente');
});
exports.createAccount = createAccount;
const login = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    // Manejar errores
    let errors = (0, express_validator_1.validationResult)(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    const { email, password } = req.body;
    // Revisar si el usuario esta registrado
    const user = yield User_1.default.findOne({ email });
    if (!user) {
        const error = new Error('El Usuario no existe');
        return res.status(404).json({ error: error.message });
    }
    // Comprobar el password
    const isPasswordCorrect = yield (0, auth_1.checkPassword)(password, user.password);
    if (!isPasswordCorrect) {
        const error = new Error('Password Incorrecto');
        return res.status(401).json({ error: error.message });
    }
    const token = (0, jwt_1.generateJWT)({ id: user._id });
    res.send(token);
});
exports.login = login;
const getUser = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    // No incrementar aquí: solo devolver datos del usuario autenticado
    res.json(req.user);
});
exports.getUser = getUser;
const updateProfile = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { description, links } = req.body;
        const handle = (0, slug_1.default)(req.body.handle, '');
        const handleExists = yield User_1.default.findOne({ handle });
        if (handleExists && handleExists.email !== req.user.email) {
            const error = new Error('Nombre de usuario no disponible');
            return res.status(409).json({ error: error.message });
        }
        // Actualizar el usuario
        req.user.description = description;
        req.user.handle = handle;
        req.user.links = links;
        yield req.user.save();
        res.send('Perfil Actualizado Correctamente');
    }
    catch (e) {
        const error = new Error('Hubo un error');
        return res.status(500).json({ error: error.message });
    }
});
exports.updateProfile = updateProfile;
const uploadImage = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const form = (0, formidable_1.default)({ multiples: false });
    try {
        form.parse(req, (error, fields, files) => {
            cloudinary_1.default.uploader.upload(files.file[0].filepath, { public_id: (0, uuid_1.v4)() }, function (error, result) {
                return __awaiter(this, void 0, void 0, function* () {
                    if (error) {
                        const error = new Error('Hubo un error al subir la imagen');
                        return res.status(500).json({ error: error.message });
                    }
                    if (result) {
                        req.user.image = result.secure_url;
                        yield req.user.save();
                        res.json({ image: result.secure_url });
                    }
                });
            });
        });
    }
    catch (e) {
        const error = new Error('Hubo un error');
        return res.status(500).json({ error: error.message });
    }
});
exports.uploadImage = uploadImage;
const getUserByHandle = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { handle } = req.params;
        // Buscar usuario completo para poder incrementar el contador
        const user = yield User_1.default.findOne({ handle });
        if (!user) {
            const error = new Error('El Usuario no existe');
            return res.status(404).json({ error: error.message });
        }
        // Incrementar contador de visitas al perfil público
        user.profileViews = (user.profileViews || 0) + 1;
        yield user.save();
        // Emitir evento en tiempo real a sockets suscritos a este handle
        const io = (0, socket_1.getIO)();
        if (io) {
            io.to(`handle:${user.handle}`).emit('profileViewsUpdated', {
                handle: user.handle,
                profileViews: user.profileViews
            });
        }
        // Devolver solo campos públicos
        const publicUser = {
            handle: user.handle,
            name: user.name,
            description: user.description,
            image: user.image,
            links: user.links,
            profileViews: user.profileViews
        };
        res.json(publicUser);
    }
    catch (e) {
        const error = new Error('Hubo un error');
        return res.status(500).json({ error: error.message });
    }
});
exports.getUserByHandle = getUserByHandle;
const searchByHandle = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { handle } = req.body;
        const userExists = yield User_1.default.findOne({ handle });
        if (userExists) {
            const error = new Error(`${handle} ya está registrado`);
            return res.status(409).json({ error: error.message });
        }
        res.send(`${handle} está disponible`);
    }
    catch (e) {
        const error = new Error('Hubo un error');
        return res.status(500).json({ error: error.message });
    }
});
exports.searchByHandle = searchByHandle;
