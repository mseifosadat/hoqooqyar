import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = process.env.LEXIFINA_ROOT || path.resolve(".cache/iran-law");
const OUT = path.resolve("legal-monitoring/corpus/generated/core-laws.json");
const families = [
  { id:"constitution", aliases:["قانون-اساسی"], priority:1 },
  { id:"civil", aliases:["قانون-مدنی"], priority:2 },
  { id:"commercial", aliases:["قانون-تجارت"], priority:3 },
  { id:"civil-procedure", aliases:["آیین-دادرسی-دادگاههای-عمومی-و-انقلاب-در-امور-مدنی"], priority:4 },
  { id:"penal", aliases:["قانون-مجازات-اسلامی"], priority:5 },
  { id:"criminal-procedure", aliases:["آیین-دادرسی-کیفری"], priority:6 },
  { id:"family", aliases:["قانون-حمایت-خانواده"], priority:7 },
  { id:"labor", aliases:["قانون-کار"], priority:8 },
  { id:"tax", aliases:["قانون-مالیات-های-مستقیم","قانون-مالیاتهای-مستقیم"], priority:9 },
  { id:"companies", aliases:["قانون-ثبت-شرکتها","قانون-ثبت-شرکت‌ها"], priority:10 }
];
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const out=[];
  for (const ent of fs.readdirSync(dir,{withFileTypes:true})) {
    const p=path.join(dir,ent.name);
    if (ent.isDirectory()) out.push(...walk(p));
    else if (ent.isFile() && p.endsWith(".md")) out.push(p);
  }
  return out;
}
function familyFor(rel) {
  const norm=rel.replaceAll(path.sep,"/");
  return families.find(f=>f.aliases.some(a=>norm.includes("/"+a+"/") || norm.includes("/"+a+".md")));
}
function articleNo(file) {
  const m=path.basename(file).match(/(?:ماده|اصل)-(\d+)\.md$/);
  return m ? Number(m[1]) : null;
}
function readArticle(file) {
  return fs.readFileSync(file,"utf8").replace(/^---[\s\S]*?---\s*/,"").trim().replace(/\r\n/g,"\n");
}
function titleFrom(rel) {
  const parts=rel.replaceAll(path.sep,"/").split("/");
  const idx=parts.indexOf("قوانین");
  return idx>=0 ? (parts[idx+2] || parts[idx+1]) : parts.at(-2);
}
if (!fs.existsSync(ROOT)) {
  fs.mkdirSync(path.dirname(ROOT),{recursive:true});
  execFileSync("git",["clone","https://github.com/lexifina/iran-law.git",ROOT],{stdio:"inherit"});
}
const files=walk(path.join(ROOT,"قوانین"));
const grouped=new Map();
for (const file of files) {
  const rel=path.relative(ROOT,file);
  const family=familyFor(rel);
  if (!family) continue;
  const n=articleNo(file);
  if (n===null) continue;
  const key=family.id+"::"+titleFrom(rel);
  if (!grouped.has(key)) grouped.set(key,{familyId:family.id,priority:family.priority,title:titleFrom(rel),items:[]});
  grouped.get(key).items.push({n,text:readArticle(file),path:rel});
}
const documents=[];
for (const g of grouped.values()) {
  g.items.sort((a,b)=>a.n-b.n);
  const provisions=g.items.map(x=>({
    id:"UP-"+g.familyId+"-"+String(x.n).padStart(4,"0"),
    kind:"article",
    number:String(x.n),
    title:null,
    text:x.text,
    status:"unknown",
    sourceLocator:g.familyId==="constitution" ? "اصل "+x.n : "ماده "+x.n
  }));
  documents.push({
    id:"IR-"+g.familyId.toUpperCase()+"-CURRENT",
    familyId:g.familyId,
    title:g.title.replaceAll("-"," "),
    documentType:g.familyId==="constitution"?"constitution":"law",
    legalStatus:"unknown",
    validity:{status:"needs_verification",validFrom:null,validTo:null,temporalNotes:"وضعیت جاری باید با منبع رسمی تطبیق شود."},
    verification:{level:"partially_verified",verifiedAt:null,verifiedBy:"Hoqooqyar corpus builder",basis:"متن از مخزن عمومی Lexifina/iran-law؛ officially_verified نیست.",sourcesChecked:["https://github.com/lexifina/iran-law"]},
    sources:[
      {sourceId:"SRC-LEXIFINA-IRAN-LAW",name:"Lexifina iran-law",authority:"مخزن عمومی غیردولتی",url:"https://github.com/lexifina/iran-law",sourceType:"secondary",retrievedAt:new Date().toISOString(),reliabilityNote:"برای استخراج و مقایسه؛ تأیید نهایی با منبع رسمی الزامی است."},
      {sourceId:"SRC-QAVANIN-CANDIDATE",name:"سامانه ملی قوانین و مقررات جمهوری اسلامی ایران",authority:"مرجع رسمی",url:"https://qavanin.ir",sourceType:"official_database",retrievedAt:null,reliabilityNote:"منبع هدف برای راستی‌آزمایی رسمی."},
      {sourceId:"SRC-RRK-CANDIDATE",name:"روزنامه رسمی جمهوری اسلامی ایران",authority:"مرجع رسمی",url:"https://rrk.ir",sourceType:"official_gazette",retrievedAt:null,reliabilityNote:"منبع هدف برای تاریخ انتشار و سوابق رسمی."}
    ],
    text:provisions.map(p=>p.sourceLocator+" - "+p.text).join("\n\n"),
    provisions
  });
}
documents.sort((a,b)=>families.find(f=>f.id===a.familyId).priority-families.find(f=>f.id===b.familyId).priority || a.title.localeCompare(b.title,"fa"));
const payload={corpusId:"ir-core-laws-built",schemaVersion:"1.0.0",generatedAt:new Date().toISOString(),status:"secondary_source_ingested_pending_official_verification",upstream:{repository:"lexifina/iran-law",licenseNote:"ساختار و ابزارهای مخزن طبق STRUCTURE.md با CC0 معرفی شده‌اند؛ متن قوانین باید با منبع رسمی تطبیق شود."},documents};
fs.mkdirSync(path.dirname(OUT),{recursive:true});
fs.writeFileSync(OUT,JSON.stringify(payload,null,2)+"\n","utf8");
console.log("Built "+documents.length+" core legal documents from "+files.length+" upstream markdown files -> "+OUT);
