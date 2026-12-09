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
    
    // Fix invalid tailwind classes like /50/80 or /50/70
    content = content.replace(/\/50\/80/g, '/50');
    content = content.replace(/\/50\/70/g, '/50');
    content = content.replace(/\/50\/50/g, '/50');
    
    // Also replace lingering bg-slate-50 if it's supposed to be bg-zinc-something
    content = content.replace(/bg-slate-50/g, 'bg-zinc-50');
    content = content.replace(/text-slate-/g, 'text-zinc-');
    content = content.replace(/border-slate-/g, 'border-zinc-');

    if (content !== originalContent) {
        fs.writeFileSync(file, content, 'utf8');
        modifiedCount++;
        console.log(`Updated: ${file}`);
    }
});

console.log(`Done! Modified ${modifiedCount} files.`);
