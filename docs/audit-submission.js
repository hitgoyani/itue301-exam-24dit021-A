const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const staged = process.argv.includes('--staged');
const checkpoint = process.argv.includes('--source-checkpoint');
const required = [
  '.gitignore', '.env.example', 'README.md', '24DIT021_SetB_Report.pdf',
  'backend/package.json', 'backend/package-lock.json', 'backend/.env.example', 'backend/server.js',
  'frontend/package.json', 'frontend/package-lock.json', 'frontend/index.html',
  'docs/backend-handoff.md', 'evidence/backend/evidence-manifest.md',
  'evidence/backend/MediSlot.postman_collection.json',
];
const roots = new Set(checkpoint ? ['backend', 'frontend'] : ['backend', 'docs', 'evidence', 'frontend']);
const rootFiles = new Set(checkpoint ? ['.gitignore', '.env.example'] : required.filter(name => !name.includes('/')));
const allowed = file => rootFiles.has(file) || roots.has(file.split('/')[0]);
const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 32 * 1024 * 1024 });
const read = file => staged ? git('show', `:${file}`) : fs.readFileSync(path.join(root, file));
const candidates = git('ls-files', '-z', ...(staged ? ['--cached'] : ['--cached','--others','--exclude-standard']))
  .toString().split('\0').filter(Boolean);

const patterns = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{12,}/,
  /mongodb(?:\+srv)?:\/\/[^:\s/]+:[^@\s]+@/,
  /(?:gh[pousr]_|github_pat_)[a-zA-Z0-9_]{20,}/,
  /(?:AKIA|ASIA)[A-Z0-9]{16}/,
];
const disallowed = /(^|\/)(?:dist|node_modules|secrets|browser-profiles?|playwright-report|test-results|private|sensitive)(?:\/|$)|(^|\/)\.env(?:$|\.(?!example$))|\.(?:pem|key|har|tmp|log|zip|nupkg|exe|msi)$|\.postman_environment\.json$/i;
const secretValues = ['backend/.env','backend/secrets/evidence-patient.env'].flatMap(file => {
  const real = path.join(root,file);
  if (!fs.existsSync(real)) return [];
  return fs.readFileSync(real,'utf8').split(/\r?\n/).flatMap(line => {
    const match = line.match(/^[A-Z_]*(?:SECRET|PASSWORD)\s*=\s*([^\r\n]+)$/);
    const value = match?.[1].trim().replace(/^['"]|['"]$/g,'');
    return value?.length >= 8 ? [value] : [];
  });
});
function scan(text, file) {
  const compact = text.replace(/\s+/g,'');
  if (secretValues.some(value=>text.includes(value) || compact.includes(value)) ||
      patterns.some(pattern=>pattern.test(text))) throw Error(`Potential secret in ${file}. Inspect it privately.`);
}
const run = (program, args) => execFileSync(program,args,{cwd:root,maxBuffer:10*1024*1024,encoding:'utf8',windowsHide:true});
function ocr(file) {
  return run('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',path.join(__dirname,'ocr-evidence.ps1'),'-Path',file]);
}
function main() {
  const files = [...new Set(candidates)].sort();
  if (staged && files.some(file=>!allowed(file))) throw Error('The Git index contains a path outside the submission allowlist');
  const selected = files.filter(allowed);
  for (const file of required.filter(allowed)) {
    if (!selected.includes(file)) throw Error(`Missing submission file: ${file}`);
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'medislot-audit-'));
  let screenshotCount = 0;
  try {
    for (const file of selected) {
      if (disallowed.test(file)) throw Error(`Do not submit ${file}`);
      const data = read(file);
      if (data.length > 15*1024*1024) throw Error(`Review unexpected file size for ${file}`);
      if (/\.(png|jpe?g)$/i.test(file) && file.startsWith('evidence/')) {
        const image = path.join(tmp,'evidence'+path.extname(file));
        fs.writeFileSync(image,data);
        scan(ocr(image),file);
        screenshotCount++;
      } else if (file === '24DIT021_SetB_Report.pdf') {
        const pdf = path.join(tmp,'report.pdf');
        fs.writeFileSync(pdf,data);
        const info = run('pdfinfo',[pdf]);
        if (!/^Pages:\s+[1-9]\d*\s*$/m.test(info)) throw Error('Final PDF is empty or unreadable');
        const extracted = run('python',['-X','utf8','-c','import fitz,sys; doc=fitz.open(sys.argv[1]); print("\\n".join(page.get_text() for page in doc))',pdf]);
        scan(extracted,file);
        const prefix=path.join(tmp,'report-page');
        run('pdftoppm',['-scale-to','1600','-png',pdf,prefix]);
        const pages=fs.readdirSync(tmp).filter(name=>/^report-page-\d+\.png$/.test(name));
        if (!pages.length) throw Error('PDF renderer did not produce a page');
        for (const page of pages) scan(ocr(path.join(tmp,page)),file+' '+page);
        console.log(`[PDF] Parsed text and OCR checked for ${pages.length} rendered page(s)`);
      } else if (!data.includes(0)) {
        scan(data.toString('utf8'),file);
      }
    }
    if (!checkpoint) {
      const postman = JSON.parse(read('evidence/backend/MediSlot.postman_collection.json'));
      if (postman.variable.some(({ key, value }) => /(?:password|token)$/i.test(key) && value)) {
        throw Error('Postman contains a populated password or token default');
      }
    }
    console.log(`[AUDIT] ${selected.length} ${staged ? 'staged' : 'candidate'} paths, ${screenshotCount} evidence image(s) OCR checked, no matches for known secrets or credential patterns`);
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}
try { main(); } catch(error) { console.error(error.message); process.exitCode=1; }
