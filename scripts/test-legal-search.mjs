import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source=fs.readFileSync("legal-monitoring/search/search-index.js","utf8");
const context={window:{}};
vm.runInNewContext(source,context);
const engine=context.window.HoqooqyarSearch;
assert.equal(typeof engine.build,"function");
const docs=[
  {id:"civil",title:"قانون مدنی",number:"۱۰",text:"قراردادها و معاملات",topics:["مدنی"],sources:[{name:"مرجع رسمی"}],provisions:[{number:"۱۰",text:"قراردادهای خصوصی"}]},
  {id:"labor",title:"قانون کار",number:"۲۰۳",text:"کارگر و کارفرما",topics:["کار"],sources:[{name:"مرجع کار"}],provisions:[{number:"۲۰۳",text:"ماده کار"}]},
  {id:"contract",title:"مقررات قرارداد",number:"۳",text:"قواعد عمومی تعهدات",topics:["حقوق خصوصی"],sources:[{name:"مرجع ثبت"}],provisions:[]},
  {id:"single-digit",title:"قانون نمونه",number:"۱",text:"حکم نمونه",topics:["آزمایشی"],sources:[],provisions:[{number:"۱",text:"ماده نخست"}]}
];
const index=engine.build(docs);
assert.equal(index.size,4);
// A title match must outrank a weaker body-only match.
assert.equal(engine.query(index,"قرارداد")[0].id,"contract");
assert.ok(engine.query(index,"قرارداد").some(x=>x.id==="civil"),"plural body form should match its singular query");
assert.equal(engine.query(index,"ماده ۱۰")[0].id,"civil");
assert.equal(engine.query(index,"ماده ١٠")[0].id,"civil");
assert.equal(engine.query(index,"کار")[0].id,"labor");
assert.equal(engine.query(index,"ماده ۱")[0].id,"single-digit");
assert.equal(engine.query(index,"مدنی قانون")[0].id,"civil");
assert.equal(engine.query(index,"قانون قرارداد")[0].id,"civil");
assert.equal(engine.query(index,"قرارداد کارگر").length,0);
assert.deepEqual(Array.from(engine.query(index,"").map(x=>x.id)),["civil","labor","contract","single-digit"]);
assert.deepEqual(Array.from(engine.query(index,"   ").map(x=>x.id)),["civil","labor","contract","single-digit"]);
console.log("Indexed legal search tests passed");
