const fs = require('fs');
let content = fs.readFileSync('d:\\FE\\mytma-fe-FE\\components\\hrms\\employees\\create\\page.tsx', 'utf8');

content = content.replace(/Data Personal/g, 'Data Pribadi');
content = content.replace(/<Label className="font-semibold text-zinc-700 dark:text-zinc-200">Gender<\/Label>/g, '<Label className="font-semibold text-zinc-700 dark:text-zinc-200">Jenis Kelamin</Label>');
content = content.replace(/Pilih gender/g, 'Pilih Jenis Kelamin');
content = content.replace(/Jabatan \(Designation\)/g, 'Jabatan');

fs.writeFileSync('d:\\FE\\mytma-fe-FE\\components\\hrms\\employees\\create\\page.tsx', content);
