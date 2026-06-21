import * as ExcelJS from 'exceljs';
import * as path from 'path';
import * as fs from 'fs';
import { logger } from './Logger';

export interface UserCredentials {
  username: string;
  currentPassword: string;
  newPassword: string;
}

export class ExcelReader {
  public static async readUsersFromExcel(filePath: string): Promise<UserCredentials[]> {
    const absolutePath = path.resolve(filePath);
    if (!fs.existsSync(absolutePath)) {
      throw new Error(`Excel file not found at path: ${absolutePath}`);
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(absolutePath);
    const worksheet = workbook.worksheets[0];
    
    if (!worksheet) {
      throw new Error(`No worksheet found in Excel file: ${absolutePath}`);
    }

    const users: UserCredentials[] = [];
    
    // Assume first row is header
    let usernameColIdx = -1;
    let currentPasswordColIdx = -1;
    let newPasswordColIdx = -1;

    // Read header row (row 1)
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
      const value = cell.value?.toString().trim().toLowerCase();
      if (value === 'username') {
        usernameColIdx = colNumber;
      } else if (value === 'currentpassword' || value === 'oldpassword') {
        currentPasswordColIdx = colNumber;
      } else if (value === 'newpassword') {
        newPasswordColIdx = colNumber;
      }
    });

    if (usernameColIdx === -1 || currentPasswordColIdx === -1 || newPasswordColIdx === -1) {
      throw new Error(
        `Invalid Excel headers. Required columns: "Username", "CurrentPassword", and "NewPassword". Found indices: Username=${usernameColIdx}, CurrentPassword=${currentPasswordColIdx}, NewPassword=${newPasswordColIdx}`
      );
    }

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Skip header

      const username = row.getCell(usernameColIdx).value?.toString().trim();
      const currentPassword = row.getCell(currentPasswordColIdx).value?.toString().trim();
      const newPassword = row.getCell(newPasswordColIdx).value?.toString().trim();

      if (username && currentPassword && newPassword) {
        users.push({
          username,
          currentPassword,
          newPassword
        });
      }
    });

    logger.debug(`Successfully parsed ${users.length} users from Excel sheet: ${absolutePath}`);
    return users;
  }
}
