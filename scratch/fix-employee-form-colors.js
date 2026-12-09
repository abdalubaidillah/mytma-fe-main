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
        
        // Replace custom hex with zinc
        content = content.replace(/dark:bg-\[\#0b0b0b\]/g, 'dark:bg-zinc-950');
        content = content.replace(/dark:bg-\[\#111111\]/g, 'dark:bg-zinc-900/50');
        content = content.replace(/dark:bg-\[\#2a2a2a\]/g, 'dark:bg-zinc-800');
        content = content.replace(/dark:hover:bg-\[\#2a2a2a\]/g, 'dark:hover:bg-zinc-800');
        content = content.replace(/dark:border-\[\#242424\]/g, 'dark:border-zinc-800');
        content = content.replace(/dark:text-\[\#f5f5f5\]/g, 'dark:text-zinc-50');
        content = content.replace(/dark:text-\[\#bdbdbd\]/g, 'dark:text-zinc-400');
        content = content.replace(/dark:placeholder:text-\[\#8f8f8f\]/g, 'dark:placeholder:text-zinc-500');
        content = content.replace(/dark:data-\[state=active\]:bg-\[\#241313\]/g, 'dark:data-[state=active]:bg-red-950/30');

        // Replace any remaining slates
        content = content.replace(/bg-slate-/g, 'bg-zinc-');
        content = content.replace(/text-slate-/g, 'text-zinc-');
        content = content.replace(/border-slate-/g, 'border-zinc-');
        content = content.replace(/ring-slate-/g, 'ring-zinc-');
        
        if (content !== originalContent) {
            fs.writeFileSync(file, content, 'utf8');
            modifiedCount++;
            console.log(`Updated: ${file}`);
        }
    });
}

console.log(`Done! Modified ${modifiedCount} files in employees.`);
