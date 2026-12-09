const fs = require('fs');
const path = require('path');

const dirPath = 'd:\\FE\\mytma-fe-FE\\components\\hrms\\settings';

function walkDir(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) { 
            results = results.concat(walkDir(file));
        } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
            results.push(file);
        }
    });
    return results;
}

const files = walkDir(dirPath);
let modifiedCount = 0;

files.forEach(file => {
    let content = fs.readFileSync(file, 'utf8');
    const originalContent = content;
    
    content = content.replace(/dark:bg-slate-/g, 'dark:bg-zinc-');
    content = content.replace(/dark:border-slate-/g, 'dark:border-zinc-');
    content = content.replace(/dark:text-slate-/g, 'dark:text-zinc-');
    content = content.replace(/dark:hover:bg-slate-/g, 'dark:hover:bg-zinc-');
    content = content.replace(/dark:hover:text-slate-/g, 'dark:hover:text-zinc-');
    content = content.replace(/dark:ring-slate-/g, 'dark:ring-zinc-');
    
    if (content !== originalContent) {
        fs.writeFileSync(file, content, 'utf8');
        modifiedCount++;
        console.log(`Updated: ${file}`);
    }
});

console.log(`Done! Modified ${modifiedCount} files.`);
