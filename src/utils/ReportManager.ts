import * as ExcelJS from 'exceljs';
import * as path from 'path';
import * as fs from 'fs';
import { logger } from './Logger';

export interface TestExecutionResult {
  username: string;
  testCaseName: string;
  status: 'PASSED' | 'FAILED';
  statusCode: number;
  responseTimeMs: number;
  errorMessage?: string;
  timestamp: string;
}

export class ReportManager {
  private static results: TestExecutionResult[] = [];
  private static reportsDir = path.resolve(__dirname, '../../reports');

  public static addResult(result: TestExecutionResult): void {
    this.results.push(result);
    logger.info(`Test result added: [${result.status}] ${result.testCaseName} for user: ${result.username}`);
  }

  public static async generateExcelReport(): Promise<string> {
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
      } else {
        statusCell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFC7CE' } // Soft red
        };
        statusCell.font = { color: { argb: '9C0006' }, bold: true };
      }
    }

    await workbook.xlsx.writeFile(filePath);
    logger.info(`Excel result report successfully written to ${filePath}`);
    
    // Also log summary to console
    this.printConsoleSummary();
    
    return filePath;
  }

  private static printConsoleSummary(): void {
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
