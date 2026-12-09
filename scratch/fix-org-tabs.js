const fs = require('fs');
const path = require('path');

const dirPath = 'd:\\FE\\mytma-fe-FE\\components\\hrms\\settings\\organization';
const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.tsx'));

let modifiedCount = 0;

files.forEach(file => {
    const filePath = path.join(dirPath, file);
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;
    
    // Fix TableHeader
    content = content.replace(/className="bg-muted\/80"/g, 'className="bg-slate-50 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800"');
    
    // Fix table card background
    content = content.replace(/className="border border-border rounded-xl overflow-hidden bg-card shadow-sm"/g, 'className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm"');
    
    // Fix input background
    content = content.replace(/className="pl-9 bg-card border-border"/g, 'className="pl-9 bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800"');
    
    // Fix Badge
    content = content.replace(/className="text-muted-foreground bg-muted gap-1\.5 px-3 py-1 shrink-0"/g, 'className="text-slate-500 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-900 gap-1.5 px-3 py-1 shrink-0 border-slate-200 dark:border-zinc-800"');

    // Also replace any remaining slate
    content = content.replace(/dark:bg-slate-/g, 'dark:bg-zinc-');
    content = content.replace(/dark:border-slate-/g, 'dark:border-zinc-');
    content = content.replace(/dark:text-slate-/g, 'dark:text-zinc-');

    if (content !== originalContent) {
        fs.writeFileSync(filePath, content, 'utf8');
        modifiedCount++;
        console.log(`Updated: ${file}`);
    }
});

console.log(`Done! Modified ${modifiedCount} files in organization.`);
