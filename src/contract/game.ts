import { initContract, ZodErrorSchema } from "@ts-rest/core";
import z from "zod";
import { apiError, apiSuccess } from "../types.js";
import {
    errorServerNotFoundSchema,
    errorServerStatusSchema,
    errorGameUnavailableSchema,
    errorGamePlayerNotFoundSchema,
    errorGameNotSupportedSchema,
    serverPublicIdSchema,
    gameInfoSchema,
    gamePlayerSchema,
    gamePlayerInfoSchema,
    gamePlayerActionSchema,
    gameMessageSchema,
    gameListSchema,
    gameListPlayerSchema,
    gameListsSchema,
    gameItemIdSchema,
    gameSpriteSchema,
    errorGameIconNotFoundSchema,
    GAME_MESSAGE_MAX_LENGTH,
} from "../types/index.js";

const c = initContract();

const errors = {
    400: ZodErrorSchema,
    401: apiError(z.literal("UNAUTHORIZED"), z.literal("Unauthorized")),
    403: apiError(z.literal("FORBIDDEN"), z.literal("Forbidden")),
    404: z.union([errorServerNotFoundSchema, errorGamePlayerNotFoundSchema]),
    500: apiError(z.literal("INTERNAL_SERVER_ERROR"), z.string()),
    501: errorGameNotSupportedSchema,
    503: errorGameUnavailableSchema,
};

/** A picture of the game: v is only for the browser cache, it changes with the version and the mods */
const iconResponses = {
    200: c.otherResponse({
        contentType: "image/png",
        body: c.type<Blob>(),
    }),
    400: errors[400],
    401: errors[401],
    403: errors[403],
    404: z.union([errorServerNotFoundSchema, errorGameIconNotFoundSchema]),
    500: errors[500],
    503: errors[503],
};

/** Reads need SERVER_METRICS, actions SERVER_CONSOLE (they could be done with console commands) */
export default c.router({
    info: {
        method: "GET",
        path: "/servers/:serverPublicId/game",
        description:
            "Get what the game supports, its status and its online players",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
        }),
        responses: {
            200: apiSuccess(gameInfoSchema),
            ...errors,
        },
    },

    player: {
        method: "GET",
        path: "/servers/:serverPublicId/game/players/:player",
        description: "Get an online player",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
            player: gamePlayerSchema,
        }),
        responses: {
            200: apiSuccess(z.object({ player: gamePlayerInfoSchema })),
            ...errors,
        },
    },

    playerAction: {
        method: "POST",
        path: "/servers/:serverPublicId/game/players/:player/action",
        description:
            "Kick an online player, set their gamemode or send them a message",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
            player: gamePlayerSchema,
        }),
        body: gamePlayerActionSchema,
        responses: {
            200: apiSuccess(z.object({})),
            ...errors,
            409: errorServerStatusSchema,
        },
    },

    lists: {
        method: "GET",
        path: "/servers/:serverPublicId/game/lists",
        description: "Get the whitelist, the bans and the operators",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
        }),
        responses: {
            200: apiSuccess(gameListsSchema),
            ...errors,
        },
    },

    setWhitelist: {
        method: "POST",
        path: "/servers/:serverPublicId/game/lists/whitelist",
        description: "Turn the whitelist on or off",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
        }),
        body: z.object({
            enabled: z.boolean(),
        }),
        responses: {
            200: apiSuccess(gameListsSchema),
            ...errors,
            409: errorServerStatusSchema,
        },
    },

    listAdd: {
        method: "PUT",
        path: "/servers/:serverPublicId/game/lists/:list/:player",
        description:
            "Whitelist, ban (kicks them if online) or op a player, who may have never joined. PLAYER_NOT_FOUND when the game knows no account by this name",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
            list: gameListSchema,
            player: gameListPlayerSchema,
        }),
        body: z.object({
            /** Bans only, the game's default when missing */
            reason: z.string().trim().max(GAME_MESSAGE_MAX_LENGTH).optional(),
        }),
        responses: {
            200: apiSuccess(gameListsSchema),
            ...errors,
            409: errorServerStatusSchema,
        },
    },

    listRemove: {
        method: "DELETE",
        path: "/servers/:serverPublicId/game/lists/:list/:player",
        description: "Remove a player from the whitelist, the bans or the operators",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
            list: gameListSchema,
            player: gameListPlayerSchema,
        }),
        body: z.undefined(),
        responses: {
            200: apiSuccess(gameListsSchema),
            ...errors,
            409: errorServerStatusSchema,
        },
    },

    itemIcon: {
        method: "GET",
        path: "/servers/:serverPublicId/game/icons/item",
        description: "Get the picture of an item, from the game files of the server's version and its mods",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
        }),
        query: z.object({
            id: gameItemIdSchema,
            v: z.string().max(64).optional(),
        }),
        responses: iconResponses,
    },

    sprite: {
        method: "GET",
        path: "/servers/:serverPublicId/game/icons/sprite",
        description: "Get a heart, food or empty gear slot picture of the game",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
        }),
        query: z.object({
            name: gameSpriteSchema,
            v: z.string().max(64).optional(),
        }),
        responses: iconResponses,
    },

    skin: {
        method: "GET",
        path: "/servers/:serverPublicId/game/icons/skin",
        description:
            "Get the skin of an online player: their Mojang skin, else the game's default skin for them",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
        }),
        query: z.object({
            player: gameListPlayerSchema,
            v: z.string().max(64).optional(),
        }),
        responses: iconResponses,
    },

    broadcast: {
        method: "POST",
        path: "/servers/:serverPublicId/game/broadcast",
        description: "Send a message to every player",
        pathParams: z.object({
            serverPublicId: serverPublicIdSchema,
        }),
        body: z.object({
            message: gameMessageSchema,
        }),
        responses: {
            200: apiSuccess(z.object({})),
            ...errors,
            409: errorServerStatusSchema,
        },
    },
});
