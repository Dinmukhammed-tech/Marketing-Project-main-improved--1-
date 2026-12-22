export type Redaction = { label: string; original: string; replacement: string; start: number; end: number };

const email = /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g;
const phone = /(?:\+?7|8)\s?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/g;
const iin = /\b\d{12}\b/g;
const profile = /(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com|instagram\.com)\/[\w./-]+/gi;

export function redactText(text: string, customWords: string[] = []) {
  const matches: Redaction[] = [];
  const add = (regex: RegExp, label: string) => {
    regex.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text))) {
      matches.push({ label, original: match[0], replacement: `[${label.toLowerCase()} hidden]`, start: match.index, end: match.index + match[0].length });
    }
  };
  add(email, 'Email'); add(phone, 'Phone'); add(iin, 'IIN'); add(profile, 'Profile link');
  const firstBlock = text.split(/\n\s*\n/)[0]?.split('\n')[0]?.trim() || '';
  if (firstBlock && firstBlock.length >= 3 && firstBlock.length < 70 && !/[|@]/.test(firstBlock) && !/^(cv|resume|резюме|түйіндеме)$/i.test(firstBlock)) {
    const start = text.indexOf(firstBlock); matches.push({ label: 'Name', original: firstBlock, replacement: '', start, end: start + firstBlock.length });
  }
  for (const word of customWords.filter(Boolean)) {
    let at = text.toLowerCase().indexOf(word.toLowerCase());
    while (at >= 0) { matches.push({ label: 'Custom word', original: text.slice(at, at + word.length), replacement: '[custom hidden]', start: at, end: at + word.length }); at = text.toLowerCase().indexOf(word.toLowerCase(), at + word.length); }
  }
  const unique = matches.sort((a,b)=>a.start-b.start).filter((item,index,all)=>index===0 || item.start>=all[index-1].end);
  let output = ''; let cursor = 0;
  for (const item of unique) { output += text.slice(cursor, item.start) + item.replacement; cursor = item.end; }
  return { text: output + text.slice(cursor), matches: unique };
}
