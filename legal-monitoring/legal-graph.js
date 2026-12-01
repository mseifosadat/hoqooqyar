/* Rights-aware document graph. Relationships are displayed as recorded data, never inferred legal conclusions. */
(function(root){
  'use strict';
  const labels={
    amends:'اصلاح می‌کند',amended_by:'اصلاح شده به‌وسیله',repeals:'نسخ می‌کند',repealed_by:'نسخ شده به‌وسیله',
    partially_repeals:'نسخ جزئی',implements:'اجرا/تکمیل می‌کند',implemented_by:'مبنای اجرایی',
    interprets:'تفسیر می‌کند',interpreted_by:'تفسیر شده به‌وسیله',supersedes:'جایگزین می‌کند',
    superseded_by:'جایگزین شده به‌وسیله',cites:'استناد می‌کند',related_to:'مرتبط با',
    conflicts_with:'دارای تعارض ثبت‌شده با',resolves_conflict:'رفع تعارض می‌کند',
    affirmed:'تأیید کرده',followed:'تبعیت کرده',applied:'اعمال کرده',distinguished:'تمایز قائل شده',
    questioned:'مورد تردید قرار داده',overruled:'نقض/عدول کرده',reversed:'برگردانده',
    overruled_in_part:'نقض در بخشی از مبنا',criticized:'نقد کرده'
  };
  function describe(document,documents){
    if(!document||!Array.isArray(documents))return [];
    const byId=new Map(documents.map(d=>[String(d.id),d])),out=[];
    for(const r of document.relations||[]){
      const target=byId.get(String(r.targetDocumentId||r.targetId||''));
      out.push({direction:'outgoing',label:labels[r.relationType]||r.relationType||'رابطه ثبت‌شده',title:target?.title||('شناسه سند: '+(r.targetDocumentId||r.targetId||'نامشخص')),verificationLevel:r.verificationLevel||'unverified',relationType:r.relationType||'related_to',provisionId:r.targetProvisionId||null,legalBasis:r.legalBasis||''});
    }
    for(const source of documents){
      if(String(source.id)===String(document.id))continue;
      for(const r of source.relations||[]){
        if(String(r.targetDocumentId||r.targetId||'')===String(document.id))
          out.push({direction:'incoming',label:labels[r.relationType]||r.relationType||'رابطه ثبت‌شده',title:source.title||source.id,verificationLevel:r.verificationLevel||'unverified',relationType:r.relationType||'related_to',provisionId:r.targetProvisionId||null,legalBasis:r.legalBasis||''});
      }
    }
    return out;
  }
  root.HoqooqyarGraph=Object.freeze({describe,labels:Object.freeze(labels)});
})(typeof window!=='undefined'?window:globalThis);
