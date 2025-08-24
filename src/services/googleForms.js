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

export function getFormsClient() {
  const auth = new google.auth.GoogleAuth({
    keyFile: getKeyFile(),
    scopes: [
      'https://www.googleapis.com/auth/forms',
      'https://www.googleapis.com/auth/drive',
      'https://www.googleapis.com/auth/spreadsheets'
    ]
  });
  return google.forms({ version: 'v1', auth });
}

export function getDriveClient() {
  const auth = new google.auth.GoogleAuth({
    keyFile: getKeyFile(),
    scopes: [
      'https://www.googleapis.com/auth/drive',
      'https://www.googleapis.com/auth/spreadsheets'
    ]
  });
  return google.drive({ version: 'v3', auth });
}

export function getSheetsClient() {
  const auth = new google.auth.GoogleAuth({
    keyFile: getKeyFile(),
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });
  return google.sheets({ version: 'v4', auth });
}

/**
 * Creates a Google Form for ticket booking
 */
export async function createTicketForm(event) {
  try {
    const forms = getFormsClient();
    const drive = getDriveClient();
    
    // Create the form
    const form = await forms.forms.create({
      requestBody: {
        info: {
          title: `Ticket Booking - ${event.name}`,
          documentTitle: `Ticket Booking Form - ${event.name}`,
          description: `Book your tickets for ${event.name}. Event Date: ${event.startsAt.toLocaleDateString()}`,
        },
        items: [
          {
            itemId: 'name',
            title: 'Full Name',
            questionItem: {
              question: {
                required: true,
                textQuestion: {
                  placeholder: 'Enter your full name'
                }
              }
            }
          },
          {
            itemId: 'email',
            title: 'Email Address',
            questionItem: {
              question: {
                required: true,
                textQuestion: {
                  placeholder: 'Enter your email address'
                }
              }
            }
          },
          {
            itemId: 'phone',
            title: 'Phone Number',
            questionItem: {
              question: {
                required: false,
                textQuestion: {
                  placeholder: 'Enter your phone number (optional)'
                }
              }
            }
          },
          {
            itemId: 'ticketType',
            title: 'Ticket Type',
            questionItem: {
              question: {
                required: true,
                choiceQuestion: {
                  type: 'RADIO',
                  options: event.ticketTypes.map(type => ({
                    value: type.name
                  }))
                }
              }
            }
          },
          {
            itemId: 'quantity',
            title: 'Number of Tickets',
            questionItem: {
              question: {
                required: true,
                choiceQuestion: {
                  type: 'RADIO',
                  options: [
                    { value: '1' },
                    { value: '2' },
                    { value: '3' },
                    { value: '4' },
                    { value: '5' }
                  ]
                }
              }
            }
          },
          {
            itemId: 'eventId',
            title: 'Event ID',
            questionItem: {
              question: {
                required: true,
                textQuestion: {
                  placeholder: event._id.toString()
                }
              }
            }
          }
        ]
      }
    });

    const formId = form.data.formId;
    const formUrl = `https://docs.google.com/forms/d/${formId}/viewform`;

    // Create response sheet
    const sheet = await createResponseSheet(event, formId);
    
    // Link form to sheet
    await linkFormToSheet(formId, sheet.spreadsheetId);

    console.log(`✅ Created ticket form for ${event.name}: ${formUrl}`);
    
    return {
      formId,
      formUrl,
      spreadsheetId: sheet.spreadsheetId,
      worksheetName: sheet.worksheetName
    };

  } catch (error) {
    console.error('❌ Error creating ticket form:', error);
    throw error;
  }
}

/**
 * Creates a Google Sheet to collect form responses
 */
async function createResponseSheet(event, formId) {
  try {
    const sheets = getSheetsClient();
    const drive = getDriveClient();
    
    // Create new spreadsheet
    const spreadsheet = await sheets.spreadsheets.create({
      requestBody: {
        properties: {
          title: `Ticket Responses - ${event.name}`,
        },
        sheets: [
          {
            properties: {
              title: 'Form Responses',
              gridProperties: {
                rowCount: 1000,
                columnCount: 7
              }
            }
          }
        ]
      }
    });

    const spreadsheetId = spreadsheet.data.spreadsheetId;
    const worksheetName = 'Form Responses';

    // Set up headers
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${worksheetName}!A1:G1`,
      valueInputOption: 'RAW',
      requestBody: {
        values: [
          ['Timestamp', 'Full Name', 'Email Address', 'Phone Number', 'Ticket Type', 'Number of Tickets', 'Event ID']
        ]
      }
    });

    // Format headers
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            repeatCell: {
              range: {
                sheetId: 0,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 0,
                endColumnIndex: 7
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.2, green: 0.6, blue: 0.9 },
                  textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } }
                }
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat)'
            }
          }
        ]
      }
    });

    // Make sheet accessible to service account
    await drive.permissions.create({
      fileId: spreadsheetId,
      requestBody: {
        role: 'writer',
        type: 'user',
        emailAddress: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
      }
    });

    console.log(`✅ Created response sheet: ${spreadsheetId}`);
    
    return { spreadsheetId, worksheetName };

  } catch (error) {
    console.error('❌ Error creating response sheet:', error);
    throw error;
  }
}

/**
 * Links Google Form to response sheet
 */
async function linkFormToSheet(formId, spreadsheetId) {
  try {
    const forms = getFormsClient();
    
    // Get form to check if it has a linked sheet
    const form = await forms.forms.get({ formId });
    
    // If no linked sheet, create one
    if (!form.data.linkedSheetId) {
      await forms.forms.responses.create({
        formId,
        requestBody: {
          linkedSheetId: spreadsheetId
        }
      });
      console.log(`✅ Linked form ${formId} to sheet ${spreadsheetId}`);
    }
    
  } catch (error) {
    console.error('❌ Error linking form to sheet:', error);
    throw error;
  }
}

/**
 * Gets form responses from linked sheet
 */
export async function getFormResponses(spreadsheetId, worksheetName = 'Form Responses') {
  try {
    const sheets = getSheetsClient();
    
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${worksheetName}!A:Z`
    });

    const values = response.data.values || [];
    if (values.length === 0) {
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

  } catch (error) {
    console.error('❌ Error getting form responses:', error);
    throw error;
  }
}
