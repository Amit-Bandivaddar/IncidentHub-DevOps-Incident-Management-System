import dotenv from 'dotenv';
dotenv.config();

export const PORT = process.env.PORT || 5000;
export const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error(
    'JWT_SECRET is required. Create backend/.env from backend/.env.example and set a long, random JWT_SECRET value.'
  );
}

export const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/incidenthub';
export const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
