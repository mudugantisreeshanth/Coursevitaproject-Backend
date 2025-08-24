import { google } from 'googleapis';
import path from 'path';

function getKeyFile() {
  const keyFile = process.env.GOOGLE_APPLICATION_CREDENTIALS
    ? (process.env.GOOGLE_APPLICATION_CREDENTIALS.startsWith('./')
        ? path.join(process.cwd(), process.env.GOOGLE_APPLICATION_CREDENTIALS.replace('./', ''))
        : process.env.GOOGLE_APPLICATION_CREDENTIALS)
    : path.join(process.cwd(), 'credentials', 'google-service-account.json');
  return keyFile;
}

export function getSheetsClient() {
  const auth = new google.auth.GoogleAuth({
    keyFile: getKeyFile(),
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly']
  });
  return google.sheets({ version: 'v4', auth });
}

/**
 * Reads a full worksheet and returns { headers, rows, rawCount }
 * rows is an array of objects keyed by header titles.
 */
export async function readWorksheet(spreadsheetId, worksheetName) {
  const sheets = getSheetsClient();
  const range = `${worksheetName}!A:Z`; // wide enough

  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range
    });

    const values = res.data.values || [];
    if (values.length === 0) {
      console.log(`📭 No data found in sheet "${worksheetName}"`);
      return { headers: [], rows: [], rawCount: 0 };
    }

    const headers = values[0] || [];
    const rows = values.slice(1).map(r => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = (r[i] ?? '').toString().trim();
      });
      return obj;
    });

    return { headers, rows, rawCount: values.length };
  } catch (err) {
    console.error(`⚠️ Error reading worksheet "${worksheetName}":`, err.message);
    return { headers: [], rows: [], rawCount: 0, error: err.message };
  }
}
