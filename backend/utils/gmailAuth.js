import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { google } from 'googleapis';
import dotenv from 'dotenv';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CREDENTIALS_PATH = path.join(__dirname, '../config/gmail/credentials.json');
const TOKEN_PATH = path.join(__dirname, '../', process.env.GOOGLE_TOKEN_PATH);

export const getOAuthClient = () => {
  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH));
  const { client_id, client_secret, redirect_uris } = credentials.web;

  return new google.auth.OAuth2(
    client_id,
    client_secret,
    process.env.GOOGLE_REDIRECT_URI
  );
};

export const generateAuthUrl = () => {
  const oAuth2Client = getOAuthClient();
  return oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.modify',
      'https://www.googleapis.com/auth/gmail.send'
    ],
  });
};

export const saveToken = (token) => {
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(token));
};

export const loadToken = () => {
  if (fs.existsSync(TOKEN_PATH)) {
    return JSON.parse(fs.readFileSync(TOKEN_PATH));
  }
  return null;
};
