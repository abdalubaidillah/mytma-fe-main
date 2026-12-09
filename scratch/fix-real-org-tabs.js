const fs = require('fs');
const path = require('path');

const directories = [
    'd:\\FE\\mytma-fe-FE\\components\\hrms\\departments',
    'd:\\FE\\mytma-fe-FE\\components\\hrms\\branches',
    'd:\\FE\\mytma-fe-FE\\components\\hrms\\designations',
    'd:\\FE\\mytma-fe-FE\\components\\hrms\\employee-groups'
];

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

directories.forEach(dir => {
    if (!fs.existsSync(dir)) return;
    const files = walkDir(dir);
    
    files.forEach(file => {
        let content = fs.readFileSync(file, 'utf8');
        const originalContent = content;
        
        // Fix TableHeader if they use bg-muted/80
        content = content.replace(/className="bg-muted\/80"/g, 'className="bg-slate-50 dark:bg-zinc-900/50 border-b border-slate-200 dark:border-zinc-800"');
        
        // Fix table card background if they use pure bg-card
        content = content.replace(/className="border border-border rounded-xl overflow-hidden bg-card shadow-sm"/g, 'className="border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-sm"');
        
        // Fix input background
        content = content.replace(/className="pl-9 bg-card border-border"/g, 'className="pl-9 bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800"');
        
        // Fix Badge
        content = content.replace(/className="text-muted-foreground bg-muted gap-1\.5 px-3 py-1 shrink-0"/g, 'className="text-slate-500 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-900 gap-1.5 px-3 py-1 shrink-0 border-slate-200 dark:border-zinc-800"');

        // Fix invalid tailwind classes like /50/80 or /50/70
        content = content.replace(/\/50\/80/g, '/50');
        content = content.replace(/\/50\/70/g, '/50');
        content = content.replace(/\/50\/50/g, '/50');
        
        // Replace slate with zinc
        content = content.replace(/dark:bg-slate-/g, 'dark:bg-zinc-');
        content = content.replace(/dark:border-slate-/g, 'dark:border-zinc-');
        content = content.replace(/dark:text-slate-/g, 'dark:text-zinc-');
        content = content.replace(/dark:hover:bg-slate-/g, 'dark:hover:bg-zinc-');
        
        // Lingering bg-slate-50 without dark variant if needed, but only if they are not in a valid dark variant
        // Let's just catch some basic ones
        content = content.replace(/divide-slate-/g, 'divide-zinc-');

        if (content !== originalContent) {
            fs.writeFileSync(file, content, 'utf8');
            modifiedCount++;
            console.log(`Updated: ${file}`);
        }
    });
});

console.log(`Done! Modified ${modifiedCount} files in real org folders.`);
