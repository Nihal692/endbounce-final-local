import express from 'express';
import { getOAuthClient, generateAuthUrl, saveToken } from '../utils/gmailAuth.js';
import { google } from 'googleapis';

const router = express.Router();

router.get('/auth', (req, res) => {
  const url = generateAuthUrl();
  res.redirect(url);
});

router.get('/gmail/callback', async (req, res) => {
  const oAuth2Client = getOAuthClient();
  const { code } = req.query;

  try {
    const { tokens } = await oAuth2Client.getToken(code);
    saveToken(tokens);
    res.send('✅ Gmail successfully connected! You can close this tab.');
  } catch (err) {
    console.error('Error exchanging code for token:', err);
    res.status(500).send('❌ Authentication failed.');
  }
});

export default router;
