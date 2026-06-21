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
exports.ReportManager = void 0;
const ExcelJS = __importStar(require("exceljs"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const Logger_1 = require("./Logger");
class ReportManager {
    static results = [];
    static reportsDir = path.resolve(__dirname, '../../reports');
    static addResult(result) {
        this.results.push(result);
        Logger_1.logger.info(`Test result added: [${result.status}] ${result.testCaseName} for user: ${result.username}`);
    }
    static async generateExcelReport() {
        if (!fs.existsSync(this.reportsDir)) {
            fs.mkdirSync(this.reportsDir, { recursive: true });
        }
        const filePath = path.join(this.reportsDir, `execution_report_${Date.now()}.xlsx`);
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Execution Results');
        worksheet.columns = [
            { header: 'Username', key: 'username', width: 15 },
            { header: 'Test Case Name', key: 'testCaseName', width: 30 },
            { header: 'Execution Status', key: 'status', width: 15 },
            { header: 'API Response Time (ms)', key: 'responseTimeMs', width: 25 },
            { header: 'Status Code', key: 'statusCode', width: 15 },
            { header: 'Error Message', key: 'errorMessage', width: 40 },
            { header: 'Timestamp', key: 'timestamp', width: 25 }
        ];
        // Format headers
        const headerRow = worksheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFF' } };
        headerRow.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: '4F81BD' } // Premium blue
        };
        // Add rows and format status cells
        for (const res of this.results) {
            const row = worksheet.addRow(res);
            const statusCell = row.getCell('status');
            if (res.status === 'PASSED') {
                statusCell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'C6EFCE' } // Soft green
                };
                statusCell.font = { color: { argb: '006100' }, bold: true };
            }
            else {
                statusCell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFC7CE' } // Soft red
                };
                statusCell.font = { color: { argb: '9C0006' }, bold: true };
            }
        }
        await workbook.xlsx.writeFile(filePath);
        Logger_1.logger.info(`Excel result report successfully written to ${filePath}`);
        // Also log summary to console
        this.printConsoleSummary();
        return filePath;
    }
    static printConsoleSummary() {
        const total = this.results.length;
        const passed = this.results.filter(r => r.status === 'PASSED').length;
        const failed = this.results.filter(r => r.status === 'FAILED').length;
        console.log('\n==================================================');
        console.log('            EXECUTION SUMMARY REPORT              ');
        console.log('==================================================');
        console.log(`Total Scenarios Executed : ${total}`);
        console.log(`Passed Scenarios         : ${passed}`);
        console.log(`Failed Scenarios         : ${failed}`);
        console.log('--------------------------------------------------');
        for (const res of this.results) {
            console.log(`[${res.status}] - ${res.testCaseName} (${res.username || 'N/A'}) - ${res.responseTimeMs}ms (HTTP ${res.statusCode})`);
        }
        console.log('==================================================\n');
    }
}
exports.ReportManager = ReportManager;
