"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExcelReader = void 0;
const ExcelJS = __importStar(require("exceljs"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const Logger_1 = require("./Logger");
class ExcelReader {
    static async readUsersFromExcel(filePath) {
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
        const users = [];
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
            }
            else if (value === 'currentpassword' || value === 'oldpassword') {
                currentPasswordColIdx = colNumber;
            }
            else if (value === 'newpassword') {
                newPasswordColIdx = colNumber;
            }
        });
        if (usernameColIdx === -1 || currentPasswordColIdx === -1 || newPasswordColIdx === -1) {
            throw new Error(`Invalid Excel headers. Required columns: "Username", "CurrentPassword", and "NewPassword". Found indices: Username=${usernameColIdx}, CurrentPassword=${currentPasswordColIdx}, NewPassword=${newPasswordColIdx}`);
        }
        worksheet.eachRow((row, rowNumber) => {
            if (rowNumber === 1)
                return; // Skip header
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
        Logger_1.logger.debug(`Successfully parsed ${users.length} users from Excel sheet: ${absolutePath}`);
        return users;
    }
}
exports.ExcelReader = ExcelReader;
