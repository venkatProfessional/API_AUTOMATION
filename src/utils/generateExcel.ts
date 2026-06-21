import * as ExcelJS from 'exceljs';
import * as path from 'path';
import * as fs from 'fs';

async function generate() {
  const dir = path.resolve(__dirname, '../data');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const filePath = path.join(dir, 'users.xlsx');
  
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Users');
  
  worksheet.columns = [
    { header: 'Username', key: 'username', width: 15 },
    { header: 'CurrentPassword', key: 'currentPassword', width: 20 },
    { header: 'NewPassword', key: 'newPassword', width: 20 }
  ];

  worksheet.addRow({ username: 'user1', currentPassword: 'Old@123', newPassword: 'New@123' });
  worksheet.addRow({ username: 'user2', currentPassword: 'Old@456', newPassword: 'New@456' });

  await workbook.xlsx.writeFile(filePath);
  console.log(`Successfully generated sample users.xlsx at ${filePath}`);
}

generate().catch(console.error);
