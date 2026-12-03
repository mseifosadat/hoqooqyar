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
  {id:"labor",title:"قانون کار",number:"۲۰۳",text:"کارگر و کارفرما",topics:["کار"],sources:[{name:"مرجع کار"}],provisions:[{number:"۲۰۳",text:"ماده کار"}]}
];
const index=engine.build(docs);
assert.equal(index.size,2);
assert.equal(JSON.stringify(engine.query(index,"قرارداد").map(x=>x.id)),JSON.stringify(["civil"]));
assert.equal(engine.query(index,"ماده ۱۰")[0].id,"civil");
assert.equal(engine.query(index,"کار")[0].id,"labor");
assert.equal(JSON.stringify(engine.query(index,"").map(x=>x.id)),JSON.stringify(["civil","labor"]));
console.log("Indexed legal search tests passed");
