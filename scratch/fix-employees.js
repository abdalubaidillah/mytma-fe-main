const fs = require('fs');
const path = require('path');

const dir = 'd:\\FE\\mytma-fe-FE\\components\\hrms\\employees';

let modifiedCount = 0;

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

if (fs.existsSync(dir)) {
    const files = walkDir(dir);
    
    files.forEach(file => {
        let content = fs.readFileSync(file, 'utf8');
        const originalContent = content;
        
        // Replace slate with zinc
        content = content.replace(/dark:bg-slate-/g, 'dark:bg-zinc-');
        content = content.replace(/dark:border-slate-/g, 'dark:border-zinc-');
        content = content.replace(/dark:text-slate-/g, 'dark:text-zinc-');
        content = content.replace(/dark:hover:bg-slate-/g, 'dark:hover:bg-zinc-');
        
        // Fix background pure slate-50 when it should be zinc in dark mode?
        // Let's just fix the basic ones
        content = content.replace(/bg-slate-50 dark:bg-slate-900\/50\/80/g, 'bg-slate-50 dark:bg-zinc-900/50');
        content = content.replace(/bg-slate-50 dark:bg-zinc-900\/50\/80/g, 'bg-slate-50 dark:bg-zinc-900/50');
        
        if (content !== originalContent) {
            fs.writeFileSync(file, content, 'utf8');
            modifiedCount++;
            console.log(`Updated: ${file}`);
        }
    });
}

console.log(`Done! Modified ${modifiedCount} files in employees.`);
