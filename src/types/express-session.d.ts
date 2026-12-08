import "express-session";

declare module "express-session" {
  interface SessionData {
    userId?: string;
  }
}

// MemoryStore (backend)
// KEY — SESSION ID

// abc123xyz789

// VALUE — SESSION DATA
// {
//   "cookie": {
//     "httpOnly": true,
//     "originalMaxAge": 86400000
//   },
//   "userId": "USER_123"
// }

#TODO;
