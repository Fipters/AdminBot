export async function writeAuditToSheet(sheetsClient, spreadsheetId, auditRecords, meta) {
  const rows = auditRecords.map(r => ([
    r.userId,
    r.name,
    r.k,
    r.d,
    r.a,
    r.n ?? null,
  ]));

  return sheetsClient.spreadsheets.values.append({
    spreadsheetId,
    range: 'Audit',
    valueInputOption: 'USER_ENTERED',
    insertDataOption: 'INSERT_ROWS',
    requestBody: {
      values: rows,
    },
  });
}